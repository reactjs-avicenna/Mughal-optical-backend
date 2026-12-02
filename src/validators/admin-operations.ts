import { z } from 'zod';
import { ApiError } from '../lib/api-error';

const pageQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  status: z
    .enum(['all', 'Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Completed', 'Cancelled'])
    .default('all'),
  branch: z.string().trim().max(120).optional(),
});

export function parseOperationsQuery(query: unknown) {
  const result = pageQuerySchema.safeParse(query);
  if (!result.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Query validation failed',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

export const orderStatusSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled']),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Completed', 'Cancelled']),
});

export function parseOperationsBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Request validation failed',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}
