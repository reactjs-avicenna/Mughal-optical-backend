import type { RequestHandler } from 'express';
import env from '../../config/env.cjs';
import { ApiError } from '../lib/api-error';
import { AdminUser } from '../models/admin-auth';
import { verifyAccessToken } from '../services/access-token';

declare module 'express-serve-static-core' {
  interface Request {
    adminUser?: AdminUser;
  }
}

export const requireAdmin: RequestHandler = async (request, _response, next) => {
  try {
    const authorization = request.header('authorization');
    const match = authorization?.match(/^Bearer ([^\s]+)$/);
    if (!match)
      throw new ApiError(401, 'UNAUTHENTICATED', 'A valid admin access token is required');

    const claims = verifyAccessToken(match[1], env.AUTH_ACCESS_TOKEN_SECRET);
    const user = await AdminUser.findOne({ where: { id: claims.sub, isActive: true } });
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Admin account is unavailable');
    request.adminUser = user;
    next();
  } catch (error) {
    next(error);
  }
};
