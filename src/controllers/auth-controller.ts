import type { Request, Response } from 'express';
import env from '../../config/env.cjs';
import { ApiError } from '../lib/api-error';
import { success } from '../lib/response';
import {
  changePassword,
  getProfile,
  login,
  logout,
  refreshSession,
  requestPasswordReset,
  resetPassword,
  updateProfile,
} from '../services/auth-service';
import {
  changePasswordSchema,
  emailSchema,
  loginSchema,
  parseBody,
  profileSchema,
  resetPasswordSchema,
} from '../validators/auth';

const REFRESH_COOKIE = 'mughal_admin_refresh';
const REFRESH_COOKIE_PATH = '/api/auth';

function refreshTokenFrom(request: Request): string | undefined {
  const cookieHeader = request.header('cookie');
  if (!cookieHeader) return undefined;
  for (const cookie of cookieHeader.split(';')) {
    const [name, ...parts] = cookie.trim().split('=');
    if (name === REFRESH_COOKIE) return parts.join('=');
  }
  return undefined;
}

function setRefreshCookie(response: Response, token: string) {
  response.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(response: Response) {
  response.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: REFRESH_COOKIE_PATH,
  });
}

function requireFrontendOrigin(request: Request) {
  if (request.header('origin') !== env.FRONTEND_ORIGIN) {
    throw new ApiError(403, 'INVALID_ORIGIN', 'Request origin is not allowed');
  }
}

export async function loginController(request: Request, response: Response) {
  const body = parseBody(loginSchema, request.body);
  const result = await login(body.email, body.password);
  setRefreshCookie(response, result.refreshToken);
  success(request, response, {
    accessToken: result.accessToken,
    tokenType: 'Bearer',
    expiresIn: 900,
    user: result.user,
  });
}

export async function refreshController(request: Request, response: Response) {
  requireFrontendOrigin(request);
  const refreshToken = refreshTokenFrom(request);
  if (!refreshToken) throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh session is missing');
  const result = await refreshSession(refreshToken);
  setRefreshCookie(response, result.refreshToken);
  success(request, response, {
    accessToken: result.accessToken,
    tokenType: 'Bearer',
    expiresIn: 900,
    user: result.user,
  });
}

export async function logoutController(request: Request, response: Response) {
  requireFrontendOrigin(request);
  await logout(refreshTokenFrom(request));
  clearRefreshCookie(response);
  success(request, response, { loggedOut: true });
}

export async function forgotPasswordController(request: Request, response: Response) {
  const { email } = parseBody(emailSchema, request.body);
  await requestPasswordReset(email);
  success(
    request,
    response,
    { message: 'If an account exists for this email, password reset instructions will be sent.' },
    202,
  );
}

export async function resetPasswordController(request: Request, response: Response) {
  const body = parseBody(resetPasswordSchema, request.body);
  await resetPassword(body.token, body.newPassword);
  clearRefreshCookie(response);
  success(request, response, { passwordReset: true });
}

export function profileController(request: Request, response: Response) {
  if (!request.adminUser)
    throw new ApiError(401, 'UNAUTHENTICATED', 'Admin account is unavailable');
  success(request, response, getProfile(request.adminUser));
}

export async function updateProfileController(request: Request, response: Response) {
  if (!request.adminUser)
    throw new ApiError(401, 'UNAUTHENTICATED', 'Admin account is unavailable');
  const body = parseBody(profileSchema, request.body);
  success(request, response, await updateProfile(request.adminUser, body.name, body.email));
}

export async function changePasswordController(request: Request, response: Response) {
  if (!request.adminUser)
    throw new ApiError(401, 'UNAUTHENTICATED', 'Admin account is unavailable');
  const body = parseBody(changePasswordSchema, request.body);
  await changePassword(request.adminUser, body.currentPassword, body.newPassword);
  clearRefreshCookie(response);
  success(request, response, { passwordChanged: true });
}
