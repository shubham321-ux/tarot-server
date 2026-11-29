# Tarot & Crystal API

Secure, multi-core Express + MongoDB backend. Feature-based folders, server-side sessions, RBAC with sub-admins, S3/Cloudinary uploads.

## Run
```bash
cp .env.example .env      # fill MONGO_URI, SESSION_SECRETS, storage keys
npm install
npm run seed              # creates roles + first super admin (from SEED_* vars)
npm run dev               # 1 process, auto-reload
NODE_ENV=production npm start   # one worker per CPU core
```

## Structure
```
src/
  config/        env (zod-validated), db, logger, session
  common/        constants, middleware, utils, validators   -> import with #common/...
  features/
    auth/        routes, controller, service, validation, helpers
    user/        model, routes, controller, service, validation   (customers admin)
    role/        model, ... + helpers (system roles)
    subadmin/    routes, controller, service, validation, helpers
    upload/      model, ... + providers/{cloudinary,s3,index}
    category/ product/ cart/ wishlist/ address/ coupon/ order/ payment/ review/   (crystal shop)
  routes.js  app.js  worker.js  server.js (cluster primary)
  scripts/seed.js
```
Aliases live in `package.json` -> `"imports"`: `#config/*`, `#common/*`, `#features/*`, `#src/*`.
Example: `import User from '#features/user/user.model'`.

New feature = new folder in `src/features/<name>` + one line in `src/routes.js` + permissions in `common/constants/permissions.js`.

## Frontend contract
1. `GET /api/v1/auth/csrf` -> `{ csrfToken }`
2. Send `X-CSRF-Token: <token>` on every POST/PUT/PATCH/DELETE, and `credentials: 'include'` (axios: `withCredentials: true`).
3. `POST /auth/login` returns a **new** `csrfToken`; use that one afterwards.
4. Errors: `{ success:false, error:{ code, message, details?, requestId } }`.

## Endpoints (`/api/v1`)
| Area | Endpoints |
|---|---|
| auth | `GET csrf` · `POST register` · `POST login` · `POST logout` · `POST logout-all` · `GET me` · `POST change-password` · `GET sessions` · `DELETE sessions/:id` |
| roles (`role:*`) | `GET /` · `GET /permissions` · `GET/PATCH/DELETE /:id` · `POST /` |
| sub-admins (`subadmin:*`) | `POST /` · `GET /` · `GET/PATCH/DELETE /:id` · `POST /:id/reset-password` |
| users (`user:*`) | `GET /` · `GET /:id` · `PATCH /:id/status` (customers) |
| uploads (`upload:*`) | `POST /` (multipart `file`, `folder`) · `GET /` · `DELETE /:id` |

## Sub-admins & permissions
* Permissions are `resource:action` strings (`blog:publish`, `order:update`...).
* A **role** is a named bundle of permissions. Create roles like "Content Manager" or "Order Manager" (`POST /roles`).
* A **sub-admin** is a staff user with one of those roles (`POST /subadmins`). Created with a temporary password and `mustChangePassword: true`.
* `super_admin` has wildcard `*`, can't be edited, deleted or assigned via the API.
* **No privilege escalation**: you can only create/assign/edit roles whose permissions you hold yourself; you can't manage users above you, or yourself.
* Permissions are read from the DB on every request, so changes apply instantly. Deactivating/deleting/resetting kills the user's sessions.
* Protect a route: `router.post('/', authenticate(), requirePermission(PERMISSIONS.BLOG.CREATE), ...)`.

## Security summary
helmet (strict CSP, HSTS, COOP/CORP, no-referrer) + Permissions-Policy + no-store · CORS allowlist · CSRF token + Origin check · cookie: `httpOnly`, `Secure`, `SameSite`, `__Host-` prefix, HMAC-signed session id with secret rotation (`SESSION_SECRETS=new,old`) · session regenerated on login/password change · argon2id · lockout after 5 failures + rate limits shared across all workers (Mongo store) · timing-safe login · Zod `.strict()` bodies · NoSQL-operator + prototype-pollution stripping + `sanitizeFilter` · hpp · 10 kb JSON limit · uploads authenticated first, magic-byte verified, re-encoded to WebP (EXIF stripped), random keys · request IDs, redacted logs · graceful shutdown, crash-loop guard.

## Storage
`STORAGE_PROVIDER=cloudinary|s3`. Each Media record remembers its provider, so switching later never breaks deletes. For S3 prefer an IAM role (leave keys empty), keep the bucket private, and serve through CloudFront (`S3_PUBLIC_BASE_URL`).

## Before going live
Run behind HTTPS reverse proxy (set `TRUST_PROXY`), use MongoDB Atlas with IP allowlist, set strong `SESSION_SECRETS`, change the seeded password, `npm run audit:prod`.

---

# Crystal shop

All money is **integer paise** (₹499 = `49900`). Send/receive paise everywhere; format in the frontend.

## Features
| Feature | What you get |
|---|---|
| **Categories** | One level of nesting, image, sort order, public list with product counts, admin CRUD (blocked while in use) |
| **Products** | Crystal fields (chakras, zodiac, element, benefits, origin, weight, care), up to 8 images (from your own uploads), SKU, compare-at price + auto discount %, stock + low-stock alert, featured, SEO fields, soft delete |
| **Catalog search** | Text search with relevance ranking, filters (category, price range, chakra, zodiac, element, tag, in-stock, featured), sorting (newest, price, popular, rating, relevance), filter-sidebar endpoint, related products, CDN-friendly cache headers |
| **Cart** | Server-side, prices always read live from DB, stock-aware, max qty per item, guest-cart merge after login, coupon preview |
| **Wishlist** | Idempotent add/remove, hides products that were removed |
| **Address book** | Up to 10 addresses, default address, Indian PIN validation |
| **Coupons** | Percent/flat, min order, max discount, total + per-user limits, start/expiry, race-safe usage counting |
| **Checkout & orders** | Razorpay or COD, price/stock/address snapshots, atomic stock reservation, shipping + optional GST, idempotency key, order numbers (`TC-20261122-K7M2QX`), status history |
| **Order lifecycle** | `pending_payment → placed → confirmed → processing → shipped → delivered → returned`, plus `cancelled` / `expired`; invalid jumps are rejected |
| **Payments** | Razorpay order creation, signature verification, webhook (raw-body HMAC), late-payment auto-refund, admin refund, COD marked paid on delivery |
| **Unpaid order sweeper** | Stock held by abandoned online checkouts is released after `ORDER_PAYMENT_WINDOW_MINUTES` |
| **Reviews** | Verified purchase only (delivered order), 1 per product, rating summary, moderation (hide/show), anonymised names |
| **Admin dashboard data** | `GET /orders/stats?days=30`: revenue, orders by status, daily series, top products, low-stock count |

## Endpoints (`/api/v1`)
```
GET  /categories                       public           GET /categories/slug/:slug
POST/PATCH/DELETE /categories[/:id]    category:*       GET /categories/admin/all
GET  /products?q=&category=&minPrice=&maxPrice=&chakra=&zodiac=&element=&tag=&inStock=&featured=&sort=&page=&limit=
GET  /products/filters | /:slug | /:slug/related
GET  /products/admin/list|/admin/:id   product:read     POST/PATCH/DELETE /products[/:id]   PATCH /products/:id/stock {set|delta}
GET/POST /cart ...                     GET /cart?coupon=CODE   POST /cart/items {productId,quantity}
PATCH/DELETE /cart/items/:productId    POST /cart/merge   DELETE /cart
GET /wishlist   PUT|DELETE /wishlist/:productId
CRUD /addresses
POST /coupons/validate {code}          admin: CRUD /coupons (coupon:*)
POST /orders {addressId,paymentMethod:'razorpay'|'cod',couponCode?,note?}   header: Idempotency-Key
GET  /orders/mine | /mine/:id | /mine/:id/payment      POST /orders/mine/:id/cancel
POST /payments/razorpay/verify         POST /payments/webhook  (Razorpay only)
GET  /orders | /orders/:id | /orders/stats             PATCH /orders/:id/status   POST /orders/:id/refund
GET /reviews/product/:productId        POST /reviews/product/:productId   PATCH|DELETE /reviews/:id
GET /reviews  PATCH /reviews/:id/visibility            (review:read / review:update)
```

## Checkout flow (frontend)
1. Customer fills cart (`/cart`), picks an address, optional coupon (`/cart?coupon=X` shows totals).
2. `POST /orders` with an `Idempotency-Key: <uuid>` header (generate once per checkout attempt).
3. **COD** → order is `placed`, done.  **Razorpay** → response has `payment.{keyId, razorpayOrderId, amount}`; open Razorpay Checkout with those.
4. In the Razorpay `handler`, call `POST /payments/razorpay/verify` with `{orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature}`.
5. Even if the browser closes, the webhook marks the order paid. If the customer returns later: `GET /orders/mine/:id/payment` gives the same checkout params while the order is still open.

## Razorpay setup
Dashboard -> Webhooks -> URL `https://YOUR_API/api/v1/payments/webhook`, secret = `RAZORPAY_WEBHOOK_SECRET`, events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.
Use `rzp_test_` keys until you've placed a test order end-to-end.

## Why it's safe
* Client never sends prices/totals (strict schemas reject them); everything is recomputed from the DB.
* Stock: conditional atomic decrement (`stock >= qty`), rolled back on any failure: no overselling, no negative stock.
* Coupon usage reserved atomically; released on cancel/expiry.
* Every order/address/cart/wishlist query is scoped to the logged-in user (no IDOR).
* Payments: HMAC verified with timing-safe compare, amount checked, idempotent (webhook + callback can both arrive), late payments on closed orders are refunded.
* Order status changes use compare-and-set, so two admins can't double-apply a transition.
* Product images can only be files uploaded through our own `/uploads` (no arbitrary URLs).

## Sub-admin examples
"Inventory Manager": `product:read, product:update, category:read, upload:create, upload:read`
"Order Manager": `order:read, order:update`
"Finance": `order:read, order:refund`
"Marketing": `coupon:*, blog:*, announcement:*`

## Not included yet (next steps)
Order/shipping emails & WhatsApp (needs an email/WhatsApp provider), invoice PDFs, shipping-carrier API (Shiprocket/Delhivery), partial refunds, product variants (size/weight options), GST invoice numbering.
# tarot-crystal
