# Bazari — Georgian multi-vendor marketplace

Bazari (ბაზარი) is a Georgian-first online marketplace where independent sellers list products and buyers order, pay and track purchases **entirely on the platform**. The marketplace is the intermediary: sellers own their stock, pricing and fulfilment; Bazari provides accounts, catalogue, cart, checkout, orders, notifications and administration.

> This version replaces the earlier directory/referral model. There are no external seller websites, WhatsApp/Facebook/phone/email contact buttons, tracked outbound redirects or public seller storefronts. Buyer↔seller communication happens through order notes, statuses and notifications inside Bazari.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Actions) |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS 3.4 with green/orange design tokens |
| Validation | Zod |
| Database | Embedded SQLite via Node's built-in `node:sqlite` |
| Auth | Email + password (scrypt), httpOnly session cookies, remember-me |
| Images | Uploaded to SQLite BLOBs, served through `/api/images/[id]` |
| i18n | Georgian (default), English, Russian under `/{locale}` |

**Note on the database.** The original brief suggested Supabase/Postgres. This repository runs without any external service using SQLite, so it can be started with `npm install && npm run dev`. The data layer is isolated in `lib/db.ts` and `lib/data/*`; swapping in Postgres later is a contained migration rather than a rewrite. Deploy on a Node host with a persistent disk (not a serverless/edge runtime) while SQLite is in use.

## Quick start

```bash
npm install
cp .env.example .env.local      # set APP_SALT and NEXT_PUBLIC_SITE_URL
npm run db:reset                # create schema + demo data
npm run dev                     # http://localhost:3000
```

Open `http://localhost:3000` — Georgian is the default. Use the header language switcher for English/Russian and the sun/moon button for light/dark theme (stored in `localStorage`, applied before paint to avoid flicker).

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@bazari.ge` | `Admin1234!` |
| Buyer | `customer@bazari.ge` | `Demo1234!` |
| Seller (Mobile Plus) | `mobile-plus@bazari.ge` | `Demo1234!` |
| Seller (Furniture House) | `furniture-house@bazari.ge` | `Demo1234!` |
| Seller (Batumi Tech) | `batumi-tech@bazari.ge` | `Demo1234!` |

Every demo seller has an account at `<seller-slug>@bazari.ge` with the same password. All seeded listings and orders are flagged `is_demo` and labelled **Demo** in the UI; no money moves.

## What buyers can do

- Register as a buyer (seller activation comes later, from the account).
- Sign in with optional remember-me, and reset a forgotten password.
- Browse the homepage, hierarchical categories and search with filters: category, region, price, brand, availability, condition, in-stock, sort.
- Open a product page with gallery, stock, genuine discount, specifications, delivery info and related products.
- Add to cart as a guest or signed-in buyer; guest carts merge into the account on login/register.
- Keep one unified cart across multiple sellers, grouped by seller.
- Check out with saved or new Georgian addresses, delivery/pickup, per-seller shipping, an order note and a payment method.
- View orders and per-seller shipments, payment state, timeline, delivery address and totals; cancel while every shipment is still pending/confirmed; reorder; save favourites; manage addresses, notifications and settings.

## What sellers can do

- Activate a seller account from `/account/seller`; new applications are **pending** until an administrator approves them.
- Open the private dashboard (no public storefront) with revenue, order count, units sold, low-stock/out-of-stock warnings and product performance.
- Create/edit/delete products with category, price, compare-at price, stock quantity, SKU, condition, brand, location, specifications, up to 8 images and en/ru translations.
- Receive seller-specific order groups, accept, reject with a reason, start preparing, mark shipped and delivered.
- Read buyer delivery details and notes in the dashboard; contact is kept inside the platform.
- Edit business profile, location and opening hours; notifications inbox and statistics.

Products remain hidden while the seller is pending/rejected or suspended. Stock is decremented transactionally at checkout; cancellation restocks the affected shipment.

## What administrators can do

- Overview of gross revenue, orders, users, sellers, products, pending seller approvals, pending orders and listing moderation.
- Orders list/detail across all sellers, with every shipment, buyer, address, timeline and payment.
- Payments/transactions ledger with “mark paid” and “mark refunded”.
- Approve, reject or reset seller applications; suspend/reactivate sellers and users.
- Moderate listings, manage categories, banners, ads, reports, site settings and the audit log.

## Commerce rules

- **Order lifecycle:** `pending → confirmed → processing → shipped → delivered`; cancellation allowed from pending/confirmed (and processing by the seller); buyer cancellation only while all shipments are pending/confirmed. Refunds are recorded on the payment.
- **Shipping:** ₾8 per seller shipment; free at a ₾150 seller subtotal. Pickup is free.
- **Stock:** checkout runs inside `BEGIN IMMEDIATE`, validates current price/stock and uses `UPDATE listings SET stock_quantity = stock_quantity - ? WHERE stock_quantity >= ?`. If any line fails, the whole order rolls back — no overselling.
- **Payments:** cash on delivery, bank transfer (only when `BANK_TRANSFER_IBAN` is set) and a sandbox “test card”. The platform stores no card numbers. See `lib/payments.ts` for the provider interface and HMAC webhook helper; a live PSP adapter still needs merchant credentials and testing.
- **Notifications:** order placed (buyer + each seller), status changes, payment updates and seller approval decisions.

## Database

Migrations live in `db/migrations`:

- `0001_init.sql` — users, sessions, categories, seller profiles, listings, images, favourites, reports, settings, audit log.
- `0002_commerce.sql` — carts, cart items, addresses, orders, seller order groups, order items, order events, payments, notifications.

`lib/db.ts` applies migrations in filename order and adds the commerce columns to the base tables (`stock_quantity`, `compare_at_price`, `sku`, `seller_profiles.approval_status`). The seed script applies both migrations and the same additive columns.

```bash
npm run db:seed     # only if the database is empty
npm run db:reset    # wipe + reseed demo data
npm run admin:create
```

## Project map

```
app/[locale]/                 ka/en/ru storefront, account, dashboard, admin
app/actions/                  server actions (auth, cart, checkout, orders, seller, admin)
components/                   header/footer, product cards, purchase, checkout, forms
lib/data/                     catalog, commerce, sellers, analytics, settings
lib/commerce.ts               order statuses, transitions, shipping rules
lib/payments.ts               payment options, bank details, webhook verification
lib/i18n/shop.ts              all commerce copy in ka/en/ru
db/migrations/                schema
scripts/seed.ts               demo catalogue + sellers + demo orders
```

Key customer routes: `/ka`, `/ka/search`, `/ka/c/:slug`, `/ka/listing/:slug`, `/ka/cart`, `/ka/checkout`, `/ka/account`, `/ka/account/orders/:id`, `/ka/account/seller`.
Seller routes: `/ka/dashboard`, `/dashboard/orders`, `/dashboard/orders/:id`, `/dashboard/listings`, `/dashboard/listings/new`, `/dashboard/listings/:id`, `/dashboard/analytics`, `/dashboard/notifications`, `/dashboard/profile`.
Admin routes: `/ka/admin`, `/admin/orders`, `/admin/orders/:id`, `/admin/payments`, `/admin/sellers`, `/admin/moderation`, `/admin/listings`, `/admin/users`, `/admin/categories`, `/admin/banners`, `/admin/ads`, `/admin/reports`, `/admin/settings`, `/admin/audit`.

## Security

- scrypt password hashing; sessions stored as SHA-256 token hashes with expiry and optional 30-day remember-me.
- Every dashboard/action re-checks the session and role on the server; buyers and sellers can only read their own orders, and sellers only their own products and shipments.
- Zod validation on all forms; parameterized SQL throughout; upload MIME/size limits; same-site httpOnly cookies; rate limiting on auth and contact flows.
- Public catalogue requires an active, approved seller and published product.
- Payment webhook verification helper (`verifyWebhookSignature`) is present but **no live provider is connected** — do not advertise card payments until an adapter is implemented and tested.
- Environment values live in `.env.local` and are never sent to the browser.

## Design & localization

Green `#16834A` / `#0F6339` and orange `#F28C28` / `#FFAA45` are centralized as Tailwind/CSS variables with full light and dark token sets. The theme script in `app/layout.tsx` restores the saved preference before paint. Georgian is the default locale; every commerce string is translated in `lib/i18n/shop.ts`, with the older chrome dictionary in `lib/i18n`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript check |
| `npm run db:seed` / `db:reset` | Seed empty database / wipe + reseed |
| `npm run admin:create` | Create an administrator interactively |

## Deployment notes

1. Build with `npm run build`, run with `npm start` on Node 22+.
2. Mount a persistent volume for `DATABASE_DIR` and back it up (SQLite + WAL).
3. Set `APP_SALT`, `NEXT_PUBLIC_SITE_URL` and any payment/bank variables in the host's environment.
4. Put the app behind HTTPS (cookies become `secure` in production) and a reverse proxy.
5. For horizontal scaling or serverless hosting, migrate the data layer to a managed Postgres/Supabase instance first.

## Known limitations / next steps

- No live payment provider, shipment carrier integration or automated payouts yet; seller totals are recorded only.
- No public seller storefronts by design; seller information is limited to product/order context.
- Password-reset emails print a development link instead of sending mail until SMTP is configured.
- Reviews and internal chat are not enabled in this first version; orders carry buyer/seller notes.
- Commission, subscriptions, promoted listings, delivery rate tables and advanced analytics are deliberately left for later phases.
