/**
 * Offline test (no MongoDB needed): checks that
 *   1) documents built by our Mongoose models satisfy the server-side JSON schemas, and
 *   2) every field of every Mongoose model is declared in its JSON schema (catches "added a field, forgot the schema"), and
 *   3) bad documents (extra fields, plaintext password, float money, bad enums...) are rejected.
 */
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Ajv from 'ajv';
import { schemaEntries } from '#config/schemaRegistry';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';
import Category from '#features/category/category.model';
import Product from '#features/product/product.model';
import Cart from '#features/cart/cart.model';
import Wishlist from '#features/wishlist/wishlist.model';
import Address from '#features/address/address.model';
import Coupon from '#features/coupon/coupon.model';
import Order from '#features/order/order.model';
import Review from '#features/review/review.model';
import Media from '#features/upload/upload.model';

const { ObjectId } = mongoose.Types;
const id = () => new ObjectId();

// ---- ajv with a `bsonType` keyword that understands real BSON-ish JS values ----
const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof ObjectId);
const checks = {
  objectId: (v) => v instanceof ObjectId, string: (v) => typeof v === 'string', number: (v) => typeof v === 'number' && Number.isFinite(v),
  bool: (v) => typeof v === 'boolean', date: (v) => v instanceof Date, object: isPlain, array: Array.isArray, null: (v) => v === null,
};
const ajv = new Ajv({ strict: false, allErrors: true });
ajv.addKeyword({ keyword: 'bsonType', schemaType: ['string', 'array'], validate: (s, d) => [].concat(s).some((t) => checks[t](d)) });

const entry = (Model) => schemaEntries.find((e) => e.Model === Model);
const validators = new Map(schemaEntries.map((e) => [e.collectionName, ajv.compile(e.jsonSchema)]));
const now = new Date();
const asDoc = async (Model, data) => {
  const d = new Model(data);
  await d.validate();
  return { ...d.toObject({ depopulate: true }), createdAt: now, updatedAt: now };
};
const valid = (Model, obj) => validators.get(Model.collection.name)(obj);
const errs = (Model, obj) => { valid(Model, obj); return JSON.stringify(validators.get(Model.collection.name).errors?.slice(0, 3)); };

// ---- realistic documents (same shapes the services write) ----
const samples = {
  User: [User, { name: 'Asha Verma', email: 'asha@example.com', phone: '9876543210', password: '$argon2id$v=19$m=65536,t=3,p=1$abc$def', role: id(), isActive: true, mustChangePassword: true, lastLoginAt: now, createdBy: id() }],
  Role: [Role, { name: 'Inventory Manager', slug: 'inventory_manager', permissions: ['product:read', 'product:update'], isStaff: true, isSystem: false, createdBy: id() }],
  Category: [Category, { name: 'Raw Crystals', slug: 'raw-crystals', description: 'x', image: { url: 'https://x/y.webp', key: 'k' }, parent: null, sortOrder: 1 }],
  Product: [Product, { name: 'Rose Quartz Heart', slug: 'rose-quartz-heart', category: id(), price: 49900, compareAtPrice: 59900, sku: 'RQ-1', stock: 10, images: [{ url: 'https://x/a.webp', key: 'a', alt: 'rose' }], chakras: ['heart'], zodiacSigns: ['taurus'], element: 'earth', benefits: ['Love'], tags: ['love'], weightGrams: 120, ratingAverage: 4.5, ratingCount: 2, createdBy: id() }],
  Cart: [Cart, { user: id(), items: [{ product: id(), quantity: 2 }] }],
  Wishlist: [Wishlist, { user: id(), products: [id(), id()] }],
  Address: [Address, { user: id(), fullName: 'Asha Verma', phone: '9876543210', line1: '12 Model Town', city: 'Moga', state: 'Punjab', postalCode: '142001' }],
  Coupon: [Coupon, { code: 'WELCOME10', type: 'percent', value: 10, minOrder: 50000, maxDiscount: 20000, usageLimit: 100, startsAt: now, expiresAt: now, createdBy: id() }],
  Order: [Order, {
    orderNumber: 'TC-20261122-K7M2QX', user: id(), idempotencyKey: 'abcdef123456',
    items: [{ product: id(), name: 'Rose Quartz Heart', slug: 'rose-quartz-heart', unitPrice: 49900, quantity: 2, lineTotal: 99800 }],
    shippingAddress: { fullName: 'Asha', phone: '9876543210', line1: '12', city: 'Moga', state: 'Punjab', postalCode: '142001', country: 'IN' },
    pricing: { subtotal: 99800, discount: 0, shipping: 6000, tax: 0, total: 105800, currency: 'INR' },
    coupon: { code: 'WELCOME10', discount: 0 },
    payment: { method: 'razorpay', status: 'paid', provider: 'razorpay', providerOrderId: 'order_x', providerPaymentId: 'pay_x', paidAt: now },
    status: 'placed', statusHistory: [{ status: 'placed', note: 'Payment received', by: null, at: now }], expiresAt: now, customerNote: 'gift',
  }],
  Review: [Review, { product: id(), user: id(), order: id(), rating: 5, title: 'Great', comment: 'Lovely stone' }],
  Media: [Media, { key: 'products/2026/11/abc.webp', url: 'https://x/y.webp', provider: 's3', folder: 'products', mimeType: 'image/webp', size: 1234, width: 800, height: 600, uploadedBy: id() }],
};

let n = 0;
const ok = (m) => console.log('✔', m, `(${++n})`);

// 1 + 3a: good docs pass, an unknown field is rejected
for (const [name, [Model, data]] of Object.entries(samples)) {
  const good = await asDoc(Model, data);
  assert.ok(valid(Model, good), `${name} should be valid: ${errs(Model, good)}`);
  assert.ok(!valid(Model, { ...good, hackedField: 1 }), `${name} must reject unknown fields`);
  assert.ok(!valid(Model, { ...good, _id: undefined, ...Object.fromEntries(entry(Model).jsonSchema.required.map((k) => [k, undefined])) }), `${name} must require its mandatory fields`);
}
ok('every model produces schema-valid documents, rejects unknown/missing fields');

// 2: drift check - every Mongoose path must exist in the JSON schema
const walk = (mSchema, js, trail = '') => {
  for (const [p, type] of Object.entries(mSchema.paths)) {
    let node = js;
    for (const seg of p.split('.')) {
      if (node.bsonType === 'array' || [].concat(node.bsonType).includes('array')) node = node.items;
      node = node.properties?.[seg];
      assert.ok(node, `Mongoose field "${trail}${p}" is missing from the JSON schema`);
    }
    if (type.schema) walk(type.schema, node.items ?? node, `${trail}${p}.`);
  }
};
for (const e of schemaEntries.filter((x) => x.Model)) walk(e.Model.schema, e.jsonSchema);
ok('no Mongoose field is missing from its server-side schema');

// 3b: attacks / mistakes the database must refuse
const mut = async (key, fn, why) => { const [M, d] = samples[key]; const o = fn(await asDoc(M, d)); assert.ok(!valid(M, o), `should reject: ${why}`); };
await mut('User', (o) => ({ ...o, password: 'PlainText123' }), 'plaintext password');
await mut('User', (o) => ({ ...o, email: 'Asha@Example.com' }), 'uppercase email');
await mut('Role', (o) => ({ ...o, permissions: ['hack:all'] }), 'unknown permission');
await mut('Role', (o) => ({ ...o, permissions: ['*', '*'] }), 'duplicate permissions');
await mut('Product', (o) => ({ ...o, price: 499.5 }), 'fractional money');
await mut('Product', (o) => ({ ...o, price: -1 }), 'negative price');
await mut('Product', (o) => ({ ...o, stock: -3 }), 'negative stock');
await mut('Product', (o) => ({ ...o, chakras: ['purple'] }), 'bad enum');
await mut('Product', (o) => ({ ...o, images: Array(9).fill({ url: 'https://x' }) }), 'too many images');
await mut('Product', (o) => ({ ...o, slug: 'Bad Slug' }), 'bad slug');
await mut('Cart', (o) => ({ ...o, items: [{ product: id(), quantity: 0 }] }), 'quantity 0');
await mut('Cart', (o) => ({ ...o, items: [{ product: 'abc', quantity: 1 }] }), 'string instead of ObjectId');
await mut('Address', (o) => ({ ...o, postalCode: '0123' }), 'bad PIN');
await mut('Coupon', (o) => ({ ...o, value: 150 }), 'percent over 100');
await mut('Review', (o) => ({ ...o, rating: 6 }), 'rating 6');
await mut('Review', (o) => ({ ...o, rating: 4.5 }), 'fractional rating');
await mut('Order', (o) => ({ ...o, status: 'teleported' }), 'bad order status');
await mut('Order', (o) => ({ ...o, orderNumber: 'ORDER-1' }), 'bad order number');
await mut('Order', (o) => ({ ...o, items: [] }), 'empty order');
await mut('Order', (o) => ({ ...o, pricing: { ...o.pricing, total: 1.5 } }), 'fractional total');
await mut('Order', (o) => ({ ...o, payment: { ...o.payment, status: 'free' } }), 'bad payment status');
await mut('Media', (o) => ({ ...o, mimeType: 'image/svg+xml' }), 'SVG upload');
await mut('Media', (o) => ({ ...o, folder: '../etc' }), 'path traversal folder');
ok('database would refuse 23 kinds of bad data (plaintext password, float money, bad enums, SVG, ...)');

// rate-limit collection
const rl = validators.get('ratelimits');
assert.ok(rl({ _id: 'login:1.2.3.4', hits: 3, expiresAt: now }) && !rl({ _id: 'x', hits: 'many', expiresAt: now }));
ok('ratelimits collection schema');
console.log(`\nAll ${n} schema checks passed for ${schemaEntries.length} collections.`);
