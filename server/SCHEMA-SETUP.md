# MongoDB server-side schema validation: setup

Mongoose validates in the app. This update makes **MongoDB itself** refuse bad data (`$jsonSchema` validators),
so even a bug, a script, Compass, or a leaked app credential cannot write invalid documents.

## What the database now enforces
* only known fields (`additionalProperties: false`), required fields, correct types
* `users.password` must be an **argon2id hash**: plaintext can never be stored
* money is whole paise (no decimals, no negatives), stock never negative
* enums (order status, payment status, chakras, permissions, folders...), slugs, PIN codes, order numbers
* products: `compareAtPrice` must be greater than `price`
* coupons: percent <= 100, `usedCount` never above `usageLimit`
* orders: `total = subtotal - discount + shipping + tax` and `subtotal = sum of line totals` (price tampering is rejected)
* uploads: only webp/jpeg/png and known folders (no SVG, no path tricks)

## 1. Add the files (same paths as in this zip)
Unzip into your project root (`server/`). Nothing existing is overwritten.

## 2. Edit package.json (2 small changes)
Add to `"scripts"`:
```json
"db:schemas": "node --env-file=.env src/scripts/apply-schemas.js",
"db:schemas:warn": "node --env-file=.env src/scripts/apply-schemas.js --warn",
"db:schemas:audit": "node --env-file=.env src/scripts/apply-schemas.js --audit",
"db:schemas:print": "node src/scripts/apply-schemas.js --dry-run",
"db:schemas:test": "node src/scripts/test-schemas.js"
```
Install the test dependency: `npm i -D ajv`

## 3. (Recommended) add to .env
```
# User with the "dbAdmin" role, used ONLY to run db:schemas. Keep the app's MONGO_URI user as readWrite.
MONGO_ADMIN_URI=mongodb+srv://admin_user:PASSWORD@cluster.mongodb.net/tarot_crystal
```
If you skip it, `MONGO_URI` is used (that user needs the `collMod` privilege).

## 4. Run, in this order
```bash
npm run db:schemas:test     # offline: Mongoose models vs server schemas (no DB needed)
npm run db:schemas:audit    # read-only: reports existing documents that break a rule
npm run db:schemas:warn     # apply, but only LOG violations (safe first rollout)
npm run db:schemas          # apply and REJECT invalid writes
```
Fresh/empty database: just run `npm run seed` then `npm run db:schemas`.

## Keeping it in sync
When you add or change a field in a Mongoose model:
1. update the matching `src/features/<name>/<name>.schema.js`
2. run `npm run db:schemas:test` (it fails if a field is missing: otherwise MongoDB would reject writes to it)
3. run `npm run db:schemas` on every environment, as part of each deploy

## Notes
* `sessions` (connect-mongo) is intentionally not validated: the library owns that format.
* `--moderate`: don't re-check untouched legacy documents when they are updated.
* Roll back one collection in the mongo shell: `db.runCommand({ collMod: "products", validator: {}, validationLevel: "off" })`
* Needs MongoDB 4.4+ (Atlas is fine). If your Atlas tier rejects `collMod`, send me the error.
