import env from '#config/env';
import logger from '#config/logger';
import { connectDB, disconnectDB } from '#config/db';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';
import { ensureSystemRoles } from '#features/role/role.helpers';
import { hashPassword } from '#features/auth/auth.helpers';
import { passwordSchema } from '#common/validators/common';
import { SYSTEM_ROLES } from '#common/constants/roles';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { execFileSync } from 'node:child_process';

// ---------- interactive prompt helper ----------
async function askYesNo(question) {
  const rl = readline.createInterface({ input, output });
  try {
    const answer = (await rl.question(`${question} (y/N): `)).trim().toLowerCase();
    return answer === 'y' || answer === 'yes';
  } finally {
    rl.close();
  }
}

await connectDB();
await ensureSystemRoles();
logger.info('system roles ensured (super_admin, customer)');

const {
  SEED_SUPER_ADMIN_EMAIL: email,
  SEED_SUPER_ADMIN_PASSWORD: password,
  SEED_SUPER_ADMIN_NAME: name,
} = env;

if (email && password) {
  const strong = passwordSchema.safeParse(password);
  if (!strong.success) {
    logger.error(strong.error.issues.map((i) => i.message), 'SEED_SUPER_ADMIN_PASSWORD is too weak');
    process.exitCode = 1;
  } else if (await User.exists({ email: email.toLowerCase() })) {
    logger.info('super admin already exists, skipping');
  } else {
    const role = await Role.findOne({ slug: SYSTEM_ROLES.SUPER_ADMIN });
    await User.create({
      name: name || 'Owner',
      email,
      password: await hashPassword(password),
      role: role._id,
      isEmailVerified: true,
      mustChangePassword: true,
    });
    logger.info({ email }, 'super admin created (must change password at first login)');
  }
} else {
  logger.warn('SEED_SUPER_ADMIN_EMAIL / SEED_SUPER_ADMIN_PASSWORD not set, no super admin created dddddd');
}

// ---------- schema setup prompt ----------
const wantSchemas = await askYesNo(
  '\nDo you want to apply server-side MongoDB schema validation ($jsonSchema) to all collections?',
);

if (wantSchemas) {
  logger.info('running schema audit before applying (dry-run check)...');

  // 1) Run the offline test first (no DB changes, catches drift/bugs early)
  try {
    logger.info('running offline schema test (test-schemas.js)...');
    execFileSync(process.execPath, ['./src/scripts/test-schemas.js'], {
      stdio: 'inherit',
      env: process.env,
    });
    logger.info('offline schema test passed');
  } catch {
    
    logger.error('offline schema test FAILED — refusing to apply validators. Fix the issues above.');
    await disconnectDB();
    process.exit(1);
  }

  // 2) Run audit against the live DB (safe, read-only)
  try {
    logger.info('running schema audit against current database (read-only)...');
    execFileSync(process.execPath, ['./src/scripts/apply-schemas.js', '--audit'], {
      stdio: 'inherit',
      env: process.env,
    });
    logger.info('schema audit passed — no invalid documents found');
  } catch {
    logger.error(
      'schema audit found invalid documents. Fix them first, or run with --moderate, or apply in warn mode:',
    );
    logger.error('   npm run db:schemas:audit      # see what is broken');
    logger.error('   npm run db:schemas:warn       # log-only first');
    await disconnectDB();
    process.exit(1);
  }

  // 3) Apply validators (strict + error)
  try {
    logger.info('applying server-side schema validators (strict/error)...');
    execFileSync(process.execPath, ['./src/scripts/apply-schemas.js'], {
      stdio: 'inherit',
      env: process.env,
    });
    logger.info('✔ server-side schema validation applied to all collections');
  } catch (err) {
    logger.error({ err }, 'failed to apply schema validators');
    process.exitCode = 1;
  }
} else {
  logger.info('skipping server-side schema validation (you can run `npm run db:schemas` later)');
}

await disconnectDB();