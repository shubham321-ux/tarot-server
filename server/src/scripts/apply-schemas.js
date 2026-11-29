/**
 * Applies the server-side MongoDB schema validation ($jsonSchema) to every collection.
 *
 *   npm run db:schemas:audit     look for existing documents that would break the rules (changes nothing)
 *   npm run db:schemas:warn      apply rules, but only LOG violations (safe first rollout)
 *   npm run db:schemas           apply rules and REJECT invalid writes (production mode)
 *
 * Extra flags:  --dry-run (print validators)   --moderate (don't re-validate untouched legacy docs on update)
 *
 * Uses MONGO_ADMIN_URI if set (a user with the dbAdmin role), otherwise MONGO_URI.
 * The app itself should keep a least-privilege readWrite user.
 */
import mongoose from 'mongoose';
import { schemaEntries } from '#config/schemaRegistry';

const args = new Set(process.argv.slice(2));
const validationLevel = args.has('--moderate') ? 'moderate' : 'strict';
const validationAction = args.has('--warn') ? 'warn' : 'error';
const uri = process.env.MONGO_ADMIN_URI || process.env.MONGO_URI;

if (args.has('--dry-run')) {
  for (const e of schemaEntries) console.log(`\n=== ${e.collectionName} ===\n${JSON.stringify(e.validator, null, 2)}`);
  process.exit(0);
}

if (!uri) {
  console.error('Set MONGO_URI (or MONGO_ADMIN_URI).');
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
const db = mongoose.connection.db;
let problems = 0;

for (const e of schemaEntries) {
  const name = e.collectionName;
  const exists = (await db.listCollections({ name }, { nameOnly: true }).toArray()).length > 0;

  // ---------- audit only ----------
  if (args.has('--audit')) {
    if (!exists) {
      console.log(`-  ${name}: collection does not exist yet (nothing to audit)`);
      continue;
    }
    const filter = { $nor: [e.validator] };
    const bad = await db.collection(name).countDocuments(filter);
    if (bad === 0) console.log(`✔  ${name}: all documents valid`);
    else {
      problems += bad;
      const sample = await db.collection(name).find(filter, { projection: { _id: 1 } }).limit(5).toArray();
      console.log(`✖  ${name}: ${bad} invalid document(s). e.g. ${sample.map((d) => d._id).join(', ')}`);
    }
    continue;
  }

  // ---------- apply ----------
  const options = { validator: e.validator, validationLevel, validationAction };
  if (exists) await db.command({ collMod: name, ...options });
  else await db.createCollection(name, options);
  if (e.Model) await e.Model.createIndexes(); // keep unique/text/partial indexes in sync too
  console.log(`✔  ${name}: validator applied (level=${validationLevel}, action=${validationAction})`);
}

if (args.has('--audit')) {
  console.log(problems ? `\n${problems} invalid document(s) found. Fix them (or use --moderate) before enforcing.` : '\nAll collections are clean. Safe to enforce.');
  await mongoose.disconnect();
  process.exit(problems ? 1 : 0);
}

console.log(
  validationAction === 'warn'
    ? '\nWARN mode: violations are only written to the MongoDB log. Run `npm run db:schemas` to enforce.'
    : '\nEnforcing: MongoDB will now reject invalid writes, even from other tools.',
);
await mongoose.disconnect();
