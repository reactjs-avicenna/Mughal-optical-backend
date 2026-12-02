import env from '../config/env.cjs';
import { database } from '../src/config/database';
import { AdminUser } from '../src/models/admin-auth';
import { hashPassword } from '../src/services/password';

async function createAdmin() {
  const email = env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error(
      'Set BOOTSTRAP_ADMIN_PASSWORD in backend/.env to a unique password between 12 and 128 characters.',
    );
  }

  await database.authenticate();
  const existing = await AdminUser.findOne({ where: { email } });
  if (existing) {
    console.info(`Admin account ${email} already exists; no changes made.`);
    return;
  }

  await AdminUser.create({
    name: 'Mughal Optical Admin',
    email,
    passwordHash: await hashPassword(password),
    role: 'admin',
    isActive: true,
    lastLoginAt: null,
  });
  console.info(`Created admin account ${email}. Password was not printed.`);
}

createAdmin()
  .catch((error: unknown) => {
    if (error instanceof Error && error.message.startsWith('Set BOOTSTRAP_ADMIN_PASSWORD')) {
      console.error(error.message);
    } else {
      console.error('Admin bootstrap failed; check the configured database and environment.');
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await database.close();
  });
