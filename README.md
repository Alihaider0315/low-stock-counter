# Low Stock Counter — Shopify App (MVP)

Show shoppers the real stock left for the variant they picked — **"Only X
left in stock"** with a stock bar — and nudge them to buy now instead of
leaving to "think about it". Merchants add one app block in the theme
editor on the product template. Free, with no limit on products, and the
number is always real: it comes from the variant's actual inventory, never
a made-up count (Shopify does not allow fake stock information).

Built by Ali Haider (Digitrix) from Shopify's official Remix app template.
App #7 in the Digitrix Shopify portfolio.

- Optional privacy mode: hide the exact number left ("a few" + no stock bar) so competitors cannot read your inventory.

## Features (MVP)

- **Theme app extension** — `extensions/low-stock/`: a "Low Stock
  Counter" app block for product templates. Block settings: low-stock
  threshold (1–50, default 5), low-stock / in-stock / out-of-stock
  messages (`{count}` is replaced with the real number left), show stock
  bar toggle, show "In stock" toggle, accent color.
- **Real inventory only** — the widget fetches the product's public
  `/products/<handle>.js` feed and reads the selected variant's
  `inventory_quantity`. It shows the counter only when stock is at or
  below the threshold, an out-of-stock message at zero, and stays hidden
  for products whose inventory is not tracked. It re-renders live when
  the shopper picks another size or color (form change / `?variant=` URL).
- **Admin settings page** — `/app/low-stock` (Polaris): per-shop default
  threshold, messages, display toggles and accent color, stored in
  Prisma/SQLite (`LowStockSettings` model, one row per shop). Includes
  step-by-step usage instructions. The theme-editor block settings always
  win on the storefront; these are the merchant's saved defaults.
- **Scopes** — `read_products` only (see `shopify.app.toml`). The storefront
  widget needs no API access at all; it works on public storefront data.

## How the storefront widget works

1. On a product page, the block fetches `/products/<handle>.js` once and
   finds the variant the shopper has selected (URL `?variant=` param, or
   the product form's variant input).
2. If the variant tracks inventory and has 1–threshold units left, it
   shows e.g. "Only 3 left in stock — order soon" with a stock bar filled
   to remaining / threshold.
3. At zero stock (or unavailable) it shows the out-of-stock message; above
   the threshold it shows "In stock" only if the merchant enabled it.
4. The widget re-initialises on Shopify's `shopify:section:load` event, so
   it survives theme-editor re-renders.

> MVP limits: the count only works for variants with inventory tracking
> switched on; products with "Continue selling when out of stock" and zero
> stock show the out-of-stock message. Dawn-style product pages are the
> design target.

## Setup (local development)

You need a **free Shopify Partner account** (partners.shopify.com) and a
development store.

```bash
npm install
# Link to the Partner app once it exists (client_id in shopify.app.toml is
# intentionally empty until then):
npx shopify app config link
npx shopify app dev
```

`shopify app dev` will prompt to create/link the app, set the app URL, and
install it on your dev store. Then:

1. Open the app in the store admin — review **Low stock settings**.
2. Go to **Online Store → Themes → Customize**, open a **Product**
   template, add the **Low Stock Counter** block near the buy button, and
   save.
3. Open a product with low tracked stock on the storefront — the counter
   and stock bar appear; pick another variant and it updates.

## Project layout

- `app/routes/app.low-stock.tsx` — admin settings page (Polaris + Prisma).
- `app/routes/app._index.tsx` — admin home / quick start.
- `prisma/schema.prisma` — `Session` (template) + `LowStockSettings` models.
- `extensions/low-stock/` — theme app extension (Liquid block + JS/CSS).
- `shopify.app.toml` — app config: name, `read_products` scope, webhooks
  (`app/uninstalled`, `app/scopes_update`) + the three GDPR compliance
  webhooks with handlers (`customers/data_request`, `customers/redact`,
  `shop/redact`).

## Before App Store submission

- Create the Partner app and fill in `client_id` (or `shopify app config link`).
- Test against several themes (Dawn, Craft, Sense…) and on mobile.
- Verify the block on product templates with tracked/untracked stock and
  with variant switching.

---

## Built by Ali Haider

Senior Full Stack Developer & WordPress expert from Karachi — founder of [Digitrix](https://digitrix.net) and [ToolsVato](https://toolsvato.com). 48+ live projects (24 WordPress/Shopify + 24 JavaScript/MERN), 7 free Shopify apps.

Hire me / see the full portfolio: [hirealihaider.com](https://hirealihaider.com/?utm_source=github&utm_medium=referral)
