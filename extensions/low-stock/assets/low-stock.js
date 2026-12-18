/**
 * Low Stock Counter — storefront widget.
 *
 * Shows the REAL inventory left for the variant the shopper picked
 * ("Only X left in stock") with a stock bar. The count comes from the
 * product's public /products/<handle>.js feed — it is never invented:
 *  - variant.inventory_management set + inventory_quantity 1..threshold
 *    -> low-stock message + bar (remaining / threshold).
 *  - inventory_quantity 0 / unavailable -> out-of-stock message.
 *  - above the threshold -> "In stock" only if the merchant enabled it.
 *  - inventory not tracked -> the block stays hidden (nothing honest to show).
 * Re-renders when the shopper picks another variant — change events on the
 * product form, clicks on button/swatch-style option controls (which fire
 * no `change` event), history rewrites of the ?variant= URL param, and
 * popstate — plus on shopify:section:load (theme editor). No cookies,
 * no tracking, no call to the app server.
 */
(function () {
  "use strict";

  function parseIntSafe(value, fallback) {
    var n = parseInt(value, 10);
    return isNaN(n) ? fallback : n;
  }

  function fillMessage(template, count) {
    return String(template || "").replace("{count}", String(count));
  }

  function selectedVariantId(root) {
    // 1. The ?variant= URL param (updated by most themes on variant change).
    try {
      var fromUrl = new URLSearchParams(window.location.search).get("variant");
      if (fromUrl) return fromUrl;
    } catch (e) {
      /* ignore */
    }
    // 2. The product form's variant input (Dawn-style themes).
    var form = root.closest("form[action*='/cart/add']") || document.querySelector("form[action*='/cart/add']");
    if (form) {
      var input = form.querySelector('[name="id"]');
      if (input && input.value) return input.value;
    }
    // 3. The id rendered into the block at page load.
    return root.dataset.variantId || "";
  }

  function findVariant(product, variantId) {
    if (!product || !product.variants) return null;
    var id = String(variantId || "");
    for (var i = 0; i < product.variants.length; i++) {
      if (String(product.variants[i].id) === id) return product.variants[i];
    }
    return product.variants[0] || null;
  }

  function render(root, variant, opts) {
    var message = root.querySelector("[data-lsc-message]");
    var bar = root.querySelector("[data-lsc-bar]");
    var fill = root.querySelector("[data-lsc-fill]");
    var badge = root.querySelector("[data-lsc-badge]");
    if (!message) return;

    // Untracked inventory: nothing honest to show — hide the block.
    if (!variant || !variant.inventory_management) {
      root.style.display = "none";
      return;
    }
    root.style.display = "";

    var qty = typeof variant.inventory_quantity === "number" ? variant.inventory_quantity : null;
    if (qty === null) {
      root.style.display = "none";
      return;
    }

    if (qty <= 0 || !variant.available) {
      message.textContent = opts.outOfStockMessage;
      message.hidden = false;
      message.classList.add("lsc__message--out");
      message.classList.remove("lsc__message--low");
      if (bar) bar.hidden = true;
      if (badge) badge.hidden = true;
      return;
    }

    if (qty <= opts.threshold) {
      message.textContent = fillMessage(opts.lowMessage, opts.showExactCount ? qty : "a few");
      message.hidden = false;
      message.classList.add("lsc__message--low");
      message.classList.remove("lsc__message--out");
      if (badge) {
        badge.textContent = opts.sellingFastLabel;
        badge.hidden = !opts.showBadge;
      }
      if (bar && opts.showBar && opts.showExactCount) {
        bar.hidden = false;
        if (fill) fill.style.width = Math.max(4, Math.round((qty / opts.threshold) * 100)) + "%";
      } else if (bar) {
        bar.hidden = true;
      }
      return;
    }

    // Above the threshold: show "In stock" only if the merchant enabled it.
    if (opts.showInStock) {
      message.textContent = opts.inStockMessage;
      message.hidden = false;
      message.classList.remove("lsc__message--low", "lsc__message--out");
      if (bar) bar.hidden = true;
    } else {
      message.hidden = true;
      if (bar) bar.hidden = true;
    }
    if (badge) badge.hidden = true;
  }

  function initBlock(root) {
    if (root.dataset.lscInit) return;
    root.dataset.lscInit = "1";

    var handle = root.dataset.handle || "";
    if (!handle) return;

    var opts = {
      threshold: parseIntSafe(root.dataset.threshold, 5),
      lowMessage: root.dataset.lowMessage || "Only {count} left in stock — order soon",
      inStockMessage: root.dataset.inStockMessage || "In stock",
      outOfStockMessage: root.dataset.outOfStockMessage || "Currently out of stock",
      showBar: root.dataset.showBar !== "false",
      showInStock: root.dataset.showInStock === "true",
      showBadge: root.dataset.showBadge !== "false",
      showExactCount: root.dataset.showExactCount !== "false",
      sellingFastLabel: root.dataset.sellingFastLabel || "Selling fast",
    };

    var productData = null;
    var refresh = function () {
      if (!productData) return;
      render(root, findVariant(productData, selectedVariantId(root)), opts);
    };

    fetch("/products/" + encodeURIComponent(handle) + ".js")
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (product) {
        if (!product) return;
        productData = product;
        refresh();
      })
      .catch(function () { /* product feed unavailable — stay hidden */ });

    // Variant changes: Dawn-style themes update the form input / URL.
    document.addEventListener("change", function (event) {
      if (!event.target) return;
      var form = event.target.closest ? event.target.closest("form[action*='/cart/add']") : null;
      if (form) refresh();
    });
    window.addEventListener("popstate", refresh);

    // Re-render shortly after the shopper picks a variant, whatever the
    // theme does: the 120ms delay lets the theme update the hidden variant
    // input / URL first (refresh only re-reads the cached product feed, so
    // this costs no extra network call). Registered once per page so every
    // block on the page follows the same variant pick.
    var refreshTimer = null;
    var scheduleRefresh = function () {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refresh, 120);
    };
    registerVariantWatcher(scheduleRefresh);
  }

  // Page-level variant watchers (registered once, shared by all blocks):
  // - Button/swatch-style option controls fire no `change` event — a click
  //   inside the product form is a variant pick on those themes.
  // - history.replaceState/pushState fire no event, and most themes rewrite
  //   ?variant= through them — wrap once (guarded) so the counter follows.
  var variantWatchers = [];
  var variantWatchersInstalled = false;
  function registerVariantWatcher(fn) {
    variantWatchers.push(fn);
    if (variantWatchersInstalled) return;
    variantWatchersInstalled = true;
    var notifyAll = function () {
      variantWatchers.forEach(function (fn2) { fn2(); });
    };
    document.addEventListener("click", function (event) {
      if (!event.target || !event.target.closest) return;
      var form = event.target.closest("form[action*='/cart/add']");
      if (form) notifyAll();
    });
    ["pushState", "replaceState"].forEach(function (method) {
      var original = window.history[method];
      if (!original || original.__lscWrapped) return;
      var wrapped = function () {
        var result = original.apply(this, arguments);
        notifyAll();
        return result;
      };
      wrapped.__lscWrapped = true;
      window.history[method] = wrapped;
    });
  }

  function initAll() {
    document.querySelectorAll("[data-low-stock]").forEach(initBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
  document.addEventListener("shopify:section:load", initAll);
})();
