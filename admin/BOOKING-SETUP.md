# Session booking: setup guide

Customers pick a session and a free time, pay the fee (Razorpay), and get a confirmation by email (with a calendar file).
**You and the customer both get reminders 24 hours and 1 hour before.** Emails are sent with **Resend**.

## What this update adds
| Backend (new folders in `src/features`) | Admin panel (new menu group "Sessions") |
|---|---|
| `sessiontype/`  what can be booked (price, length, online / in-person / phone) | Session types |
| `availability/` weekly hours, time zone, holidays + the slot engine | Availability |
| `booking/`      booking, payment, cancel, reschedule, refund, reminders | Bookings (calendar list, detail, reschedule, cancel, refund, notes, meeting link) |
| `notification/` email outbox + Resend + calendar file | Email log (+ "send test email") |

It also fixes one bug in the shop: if Razorpay's webhook and the browser callback arrived at the same instant, a paid **order** could be refunded by mistake. The installer patches `order.service.js`.

---------------------------------------------------------------------------
## Part 1: Backend (folder `server/`)

**1. Add the files**: unzip `booking-backend-update.zip` into the `server/` folder (it only adds new files).
```bash
cd ~/Desktop/server
unzip -o ~/Downloads/booking-backend-update.zip
```

**2. Let the installer edit the 7 existing files** (safe to run twice):
```bash
node scripts/install-booking.mjs
```
It patches: `src/config/env.js`, `src/common/constants/permissions.js`, `src/routes.js`, `src/worker.js`,
`src/features/payment/payment.service.js`, `src/features/order/order.service.js`, `src/config/schemaRegistry.js`
and appends the new variables to `.env` and `.env.example`.
If a line says `✖ ... anchor not found` you changed that file; see "Manual edits" at the bottom.

**3. Resend (email)**: open `.env` and fill:
```
RESEND_API_KEY=re_xxxxxxxx                       # resend.com -> API Keys
MAIL_FROM=Tarot & Crystal <bookings@yourdomain.com>
ADMIN_NOTIFY_EMAILS=you@gmail.com                # who gets new-booking + reminder emails (comma separated)
CLIENT_URL=https://yourshop.com                  # link inside customer emails
```
* In Resend, **verify your domain** (Domains -> Add). `MAIL_FROM` must use that domain.
* Quick test without a domain: `MAIL_FROM=Tarot & Crystal <onboarding@resend.dev>`. Resend then only delivers to the email you signed up with.
* Without a key nothing breaks: emails are kept in the Email log with status `skipped`; add the key and press **Retry**.

**4. Database schemas** (only if you use the MongoDB server-side schema update). This adds the new collections and allows the new permissions in roles:
```bash
npm run db:schemas:warn     # first time: only logs problems
npm run db:schemas          # then enforce
```

**5. Restart** the API (`npm run dev`). The background worker now also: releases unpaid slot holds, queues reminders and sends emails (every ~30 s).

**6. Postman (optional)**: import `Tarot-Crystal-Bookings.postman_collection.json` (36 requests).

---------------------------------------------------------------------------
## Part 2: Admin panel (folder `admin/`)
```bash
cd ~/Desktop/admin
unzip -o ~/Downloads/booking-admin-update.zip
node scripts/install-booking.mjs      # adds the menu group + routes to Layout.jsx and App.jsx
npm run dev
```

## First-time setup (5 minutes, in the admin panel)
1. **Sessions -> Availability**: check the time zone, set your weekly hours, add holidays.
2. **Sessions -> Session types**: create e.g. "Tarot Reading · 60 min", ₹999, online.
3. **Sessions -> Email log -> Send test**: confirm Resend works.
4. Sub-admins: the new permissions (`booking:*`, `sessiontype:*`, `availability:*`) appear in **Roles & permissions** (e.g. a "Reception" role with `booking:read` + `booking:update`).

---------------------------------------------------------------------------
## How it works

**Booking and payment**
1. Customer opens a session -> calendar days with free slots -> times for a day.
2. `POST /bookings` holds the slot for 15 minutes (`BOOKING_PAYMENT_WINDOW_MINUTES`) and returns Razorpay checkout parameters. Free sessions (fee 0) are confirmed immediately.
3. After payment the booking becomes **confirmed** (browser callback *or* webhook, whichever arrives first; the other is ignored). The same Razorpay webhook URL handles shop orders and bookings.
4. Unpaid after 15 minutes: the hold is released automatically. If the money arrives late and the slot is still free, the booking is revived; if someone else took it, the payment is refunded automatically.

**No double booking**: every booking owns time "cells" (30-minute steps). MongoDB has a unique index over active cells, so two people can never get the same time, even if they click in the same millisecond.

**Emails (to customer and to you)**: confirmation (+ calendar file) · reminder 24 h before · reminder 1 h before · cancelled · rescheduled · meeting link changed.
* Booked less than 24 h ahead? The 24 h reminder is skipped (not sent late).
* Moved or cancelled bookings never send stale reminders.
* Every email goes through an outbox: if Resend is down it retries (1 min, 5 min, 15 min, 1 h, 3 h) and the same email is never sent twice.
* Customer emails show the time in **their** time zone (and yours); admin emails in your time zone.

**Online sessions** get a private video room (Jitsi, free, no account). Replace it per booking in the admin panel, or set a fixed link on the session type.

**Cancel / reschedule rules** (change in `.env`)
| Setting | Default | Meaning |
|---|---|---|
| `BOOKING_CANCEL_HOURS` | 24 | customer cancels this early: full refund; later: no refund |
| `BOOKING_CHANGE_HOURS` | 24 | customers can reschedule at least this early |
| `BOOKING_MAX_RESCHEDULES` | 2 | per booking |
| `SLOT_STEP_MINUTES` | 30 | slot grid (5/10/15/20/30/60) |
| `BUSINESS_TIMEZONE` | Asia/Kolkata | default; editable in Availability |
You (admin) can always cancel with or without refund, and move a session to any time (even outside opening hours).

---------------------------------------------------------------------------
## Customer side (your storefront)
All endpoints are in the Postman collection. Sequence:
```
GET  /session-types                                  list what can be booked
GET  /bookings/availability?sessionTypeId&month=2026-12   days that have free slots
GET  /bookings/slots?sessionTypeId&date=2026-12-03        ISO UTC times -> show with new Date(iso).toLocaleTimeString()
POST /bookings   {sessionTypeId, startAt, note?, timezone}    header Idempotency-Key: <uuid>
     -> { booking, payment }   payment = null when free (already confirmed)
Razorpay Checkout with payment.{keyId, razorpayOrderId, amount}
POST /bookings/mine/:id/payment/verify   {razorpay_order_id, razorpay_payment_id, razorpay_signature}
GET  /bookings/mine  ·  POST /bookings/mine/:id/cancel  ·  POST /bookings/mine/:id/reschedule
```
Send `timezone: Intl.DateTimeFormat().resolvedOptions().timeZone` with the booking so emails show the customer's local time.

---------------------------------------------------------------------------
## Troubleshooting
* **Email log shows `skipped`**: `RESEND_API_KEY` / `MAIL_FROM` missing. Fill them, restart, press Retry.
* **Email log shows `failed` (422/403)**: the sender domain is not verified in Resend, or `MAIL_FROM` is malformed. Fix, then Retry.
* **Slots look an hour/day off**: check the business time zone in Availability; customers see their own zone.
* **"Unknown permission" when saving a role**: run `npm run db:schemas` (the roles schema lists allowed permissions).
* **No slots appear**: weekly hours are empty for that day, the time is past the minimum notice, or it falls in time off.
* **Reminders not arriving**: the API process must be running; the worker checks every ~30 seconds.

## Manual edits (only if the installer reported an anchor error)
* `src/config/env.js`: add the variables listed under "Bookings & email" in `.env`, plus `adminEmails` in the exported `env` object (split `ADMIN_NOTIFY_EMAILS`, fall back to `SEED_SUPER_ADMIN_EMAIL`).
* `permissions.js`: `booking: ['read','update','delete','refund']`, `sessiontype: ['create','read','update','delete']`, `availability: ['read','update']`.
* `routes.js`: mount `/session-types`, `/bookings`, `/booking-settings`, `/notifications` (the four new `*.routes.js` files).
* `worker.js`: call `expireUnpaidBookings()`, `queueDueReminders()`, `processOutbox()` every ~30 s.
* `payment.service.js`: in the webhook, try `bookingService.markBookingPaid(...)` first and fall back to `orderService.markOrderPaid(...)` when it returns `null`; also call `bookingService.recordPaymentFailure` / `recordRefundProcessed`.
