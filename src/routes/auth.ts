import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  changePasswordController,
  forgotPasswordController,
  loginController,
  logoutController,
  profileController,
  refreshController,
  resetPasswordController,
  updateProfileController,
} from '../controllers/auth-controller';
import { requireAdmin } from '../middleware/require-admin';

const limitedAuthRequests = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts' },
  },
});

export const authRoutes = Router();

authRoutes.post('/login', limitedAuthRequests, loginController);
authRoutes.post('/refresh', limitedAuthRequests, refreshController);
authRoutes.post('/logout', logoutController);
authRoutes.post('/forgot-password', limitedAuthRequests, forgotPasswordController);
authRoutes.post('/reset-password', limitedAuthRequests, resetPasswordController);

authRoutes.use(requireAdmin);
authRoutes.get('/profile', profileController);
authRoutes.patch('/profile', updateProfileController);
authRoutes.patch('/profile/password', changePasswordController);
