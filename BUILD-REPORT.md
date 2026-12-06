# Build Report — Low Stock Counter (Shopify App #7)

Built 2026-12-01 as an MVP, following the exact structure of the sibling app
recently-viewed-products (App #6): Shopify Remix template, Prisma session
storage, theme app extension, Polaris admin.

Main commit: `0d145ad` — "feat: Low Stock Counter MVP (App #7)".

## Idea (research summary)

Deep research on 2026-12-01 checked 14 storefront-widget categories
(sticky add-to-cart, product badges, estimated delivery date, wishlist,
free shipping bar, FAQ, gift wrap, product comparison, product Q&A, order
tracking, minimum order, age verification, pincode checker, COD, quick
view, buy-it-again, before/after slider, shop-the-look, gift registry,
donations, fitment, price-drop alerts, gift-card balance, order edit,
deposit, request-a-quote, store locator) — every one has a strong free
incumbent and was REJECTED. The gap found was the **low-stock / scarcity
counter**: "Only X left in stock" customer-facing urgency. Demand: Vitals
guide "How to Show Only X Left in Stock on Shopify" (30 Oct 2026) and
merchant guides claim 5–15% conversion lift when done well; Shopify
requires real inventory (fake stock info is not allowed). Supply: the
stock-alerts category has 321 apps, but the dedicated counter niche is
fragmented — Hurrify 1,009 reviews (4.5) is paid-first, Scarcity+Urgency
87 reviews (4.7) has NO free plan for live stores, CI Low Stock Counter
is the only genuinely free counter-only app; other dedicated counters have
9–14 reviews. Free plans are heavily capped (Sold Count free = 3 products,
Stock Sheep free = 1 product). Dawn/Horizon themes have a built-in
inventory block but only plain "N left" text — no stock bar, no styling,
no sold-count. Our edge: FREE + UNLIMITED products, real inventory only.
Full research + reject list in `~/workspace/goals/shopify-apps-publish-grow/hidden_files/IDEAS-LOG.md`.

## What was built

- **Theme app extension** `extensions/low-stock/`
  - `blocks/low-stock.liquid` — "Low Stock Counter" app block for product
    templates. Schema settings: threshold 1–50 (default 5), low / in-stock /
    out-of-stock messages (`{count}` = real units left), show stock bar
    toggle, show "In stock" toggle, accent color. Design-mode hint.
  - `assets/low-stock.js` — fetches the product's public
    `/products/<handle>.js` feed once, finds the selected variant (URL
    `?variant=` or the product form's variant input), renders the real
    `inventory_quantity`: low-stock message + bar (remaining / threshold)
    at 1–threshold, out-of-stock message at 0/unavailable, "In stock"
    only if enabled above the threshold, hidden for untracked inventory.
    Re-renders on variant change and on `shopify:section:load`. No
    cookies, no tracking, no call to the app server, no invented numbers.
  - `assets/low-stock.css` — message + stock bar using `--lsc-accent`.
  - `locales/en.default.json`, `shopify.extension.toml`
    (block_templates = ["product"]).
- **Admin** `app/routes/app.low-stock.tsx` — Polaris page: per-shop
  defaults (threshold 1–50, messages 1–120 chars with `{count}` required
  in the low message, hex accent color validated) upserted into Prisma
  `LowStockSettings`, plus numbered usage instructions. Linked in the app
  NavMenu (`app/routes/app.tsx`).
- **Admin home** `app/routes/app._index.tsx` — replaced the template demo
  with a Low Stock Counter quick-start page (shows whether settings have
  been saved).
- **Prisma** — `LowStockSettings` model (one row per shop, `@unique`
  shop) + migration `20261201000001_add_low_stock_settings`. Template
  `Session` model unchanged.
- **Config** — `shopify.app.toml`: name "Low Stock Counter",
  scopes = `read_products`, **client_id intentionally EMPTY** (Partner app
  not created yet — do not invent one), no app_proxy. Webhooks
  `app/uninstalled` + `app/scopes_update` active; the three GDPR compliance
  subscriptions are present WITH handlers (`customers/data_request`,
  `customers/redact`, `shop/redact` — shop/redact deletes the shop's
  sessions + settings; the other two document that no customer personal
  data is stored, since the widget reads only public product data).
- **Docs** — new `README.md` (features, how the widget works, setup,
  pre-submission checklist), `CHANGELOG.md` entry, `.env.example`.
- Verified zero leftover references to the sibling app in the tree
  (grep for recently/RVP/maxItems/showPrice: no matches except the
  intentional "Built from the Recently Viewed Products (App #6) pattern"
  line in CHANGELOG.md).

## Checks run

| Check | Result |
|---|---|
| `npm install --ignore-scripts` (Prisma postinstall ECONNRESET workaround) | ✅ PASS — 1138 packages |
| Prisma engines: copied `libquery_engine-debian-openssl-3.0.x.so.node` + `schema-engine-debian-openssl-3.0.x` from the sibling's node_modules (same @prisma/engines 6.19.3) | ✅ PASS |
| `prisma generate` (with PRISMA_QUERY_ENGINE_LIBRARY / PRISMA_SCHEMA_ENGINE_BINARY env) | ✅ PASS, exit 0 (Prisma Client v6.19.3, `lowStockSettings` present) |
| `prisma validate` | ✅ PASS — "The schema is valid" |
| `npm run build` | ✅ PASS, exit 0 (only warning: pre-existing Polaris CSS `@media print` esbuild warning, same as siblings) |
| Liquid schema JSON parse + all 7 settings referenced in the block | ✅ PASS |
| Extension TOML + app TOML parse (python tomllib) | ✅ PASS; name, handle, block_templates product only, empty client_id, scopes=read_products |
| `locales/en.default.json` JSON parse | ✅ PASS |
| `node --check` on `low-stock.js` | ✅ PASS |
| Git | ✅ init on `main`, author "Ali Haider <61613551+Alihaider0315@users.noreply.github.com>", clean tree, commit 0d145ad. **Not pushed** — no GitHub repo exists yet (parent handles repo creation; token cannot create repos). |

## Honest limits

- **Not store-tested**: the widget's product-JSON flow and variant-change
  re-render have not yet run against a real theme/dev store. Dawn-style
  product pages are the design target.
- **Not pushed**: no GitHub repo exists yet for
  `Alihaider0315/low-stock-counter` — Partner app creation + repo + push
  pending (parent's steps).
- The count only works for variants with inventory tracking switched on;
  untracked products show nothing (by design — no fake numbers).
- Before App Store submission: create the Partner app + set client_id,
  run full QA on the dev store (ali-apps-test), test multiple themes and
  mobile, verify variant switching on Dawn/Craft/Sense.
