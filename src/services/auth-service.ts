import { createHash, randomBytes } from 'node:crypto';
import { Op, UniqueConstraintError } from 'sequelize';
import env from '../../config/env.cjs';
import { database } from '../config/database';
import { ApiError } from '../lib/api-error';
import { AdminPasswordResetToken, AdminRefreshSession, AdminUser } from '../models/admin-auth';
import { assertEmailConfigured, sendPasswordResetEmail } from './mailer';
import { hashPassword, verifyPassword } from './password';
import { createAccessToken } from './access-token';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

const publicAdmin = (user: AdminUser) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

function hashOpaqueToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function createRefreshToken() {
  return randomBytes(48).toString('base64url');
}

async function createSession(user: AdminUser) {
  const refreshToken = createRefreshToken();
  await AdminRefreshSession.create({
    adminUserId: user.id,
    tokenHash: hashOpaqueToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    revokedAt: null,
  });
  return {
    refreshToken,
    accessToken: createAccessToken(user.id, env.AUTH_ACCESS_TOKEN_SECRET),
    user: publicAdmin(user),
  };
}

export async function login(email: string, password: string) {
  const user = await AdminUser.findOne({ where: { email: email.toLowerCase() } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !user.isActive || !valid) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  await user.update({ lastLoginAt: new Date() });
  return createSession(user);
}

export async function refreshSession(refreshToken: string) {
  const transaction = await database.transaction();
  try {
    const current = await AdminRefreshSession.findOne({
      where: {
        tokenHash: hashOpaqueToken(refreshToken),
        revokedAt: null,
        expiresAt: { [Op.gt]: new Date() },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!current)
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh session is invalid or expired');
    const user = await AdminUser.findOne({
      where: { id: current.adminUserId, isActive: true },
      transaction,
    });
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Admin account is unavailable');

    await current.update({ revokedAt: new Date() }, { transaction });
    const nextToken = createRefreshToken();
    await AdminRefreshSession.create(
      {
        adminUserId: user.id,
        tokenHash: hashOpaqueToken(nextToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        revokedAt: null,
      },
      { transaction },
    );
    await transaction.commit();
    return {
      refreshToken: nextToken,
      accessToken: createAccessToken(user.id, env.AUTH_ACCESS_TOKEN_SECRET),
      user: publicAdmin(user),
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function logout(refreshToken?: string) {
  if (refreshToken) {
    await AdminRefreshSession.update(
      { revokedAt: new Date() },
      { where: { tokenHash: hashOpaqueToken(refreshToken), revokedAt: null } },
    );
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  assertEmailConfigured();
  const user = await AdminUser.findOne({
    where: { email: email.toLowerCase(), isActive: true },
  });
  if (!user) return;

  const token = randomBytes(32).toString('base64url');
  const record = await AdminPasswordResetToken.create({
    adminUserId: user.id,
    tokenHash: hashOpaqueToken(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
    consumedAt: null,
  });
  try {
    await sendPasswordResetEmail(user.email, token);
  } catch (error) {
    await record.destroy();
    throw error;
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const transaction = await database.transaction();
  try {
    const record = await AdminPasswordResetToken.findOne({
      where: {
        tokenHash: hashOpaqueToken(token),
        consumedAt: null,
        expiresAt: { [Op.gt]: new Date() },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!record)
      throw new ApiError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or expired');
    const passwordHash = await hashPassword(newPassword);
    await AdminUser.update(
      { passwordHash },
      { where: { id: record.adminUserId, isActive: true }, transaction },
    );
    await record.update({ consumedAt: new Date() }, { transaction });
    await AdminRefreshSession.update(
      { revokedAt: new Date() },
      { where: { adminUserId: record.adminUserId, revokedAt: null }, transaction },
    );
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export function getProfile(user: AdminUser) {
  return publicAdmin(user);
}

export async function updateProfile(user: AdminUser, name: string, email: string) {
  try {
    await user.update({ name: name.trim(), email: email.trim().toLowerCase() });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new ApiError(409, 'EMAIL_ALREADY_IN_USE', 'That email address is already in use');
    }
    throw error;
  }
  return publicAdmin(user);
}

export async function changePassword(
  user: AdminUser,
  currentPassword: string,
  newPassword: string,
) {
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'CURRENT_PASSWORD_INCORRECT', 'Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      'PASSWORD_UNCHANGED',
      'Choose a password different from the current password',
    );
  }
  await user.update({ passwordHash: await hashPassword(newPassword) });
  await AdminRefreshSession.update(
    { revokedAt: new Date() },
    { where: { adminUserId: user.id, revokedAt: null } },
  );
}
