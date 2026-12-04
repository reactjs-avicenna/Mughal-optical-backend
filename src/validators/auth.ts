import { z } from 'zod';
import { ApiError } from '../lib/api-error';
import { validationErrorMessage } from '../lib/validation-message';

export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const emailSchema = z.object({ email: z.email().max(254) });

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(256),
  newPassword: z.string().min(12).max(128),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).max(128),
});

export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', validationErrorMessage(result.error.issues));
  }
  return result.data;
}
