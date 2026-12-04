import { z } from 'zod';
import { ApiError } from '../lib/api-error';
import { validationErrorMessage } from '../lib/validation-message';

const shapeCategorySchema = z.enum(['round', 'square', 'titanium', 'aviator']);

export const storefrontQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  category: z.string().trim().max(80).optional(),
  shape: shapeCategorySchema.optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

export const appointmentRequestSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.email().max(254),
  customerPhone: z
    .string()
    .trim()
    .min(7)
    .max(40)
    .regex(/^[+0-9\s().-]+$/),
  branchId: z.string().trim().min(1).max(80),
  service: z.enum([
    'Comprehensive Eye Exam (45 min)',
    'Bespoke Frame Styling (30 min)',
    'Lens Glazing & Fitting (20 min)',
  ]),
  preferredDate: z.iso.date(),
  preferredTime: z.enum(['10:30 AM', '11:30 AM', '01:15 PM', '02:30 PM', '04:00 PM', '05:15 PM']),
  notes: z.string().trim().max(2000).default(''),
});

const orderItemSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  lensType: z.enum(['Standard', 'Blue Light Blocking', 'Polarized']),
  quantity: z.number().int().min(1).max(10),
});

export const orderRequestSchema = z
  .object({
    customerName: z.string().trim().min(1).max(120),
    customerPhone: z
      .string()
      .trim()
      .min(7)
      .max(40)
      .regex(/^[+0-9\s().-]+$/),
    customerEmail: z.union([z.literal(''), z.email().max(254)]).default(''),
    shippingAddress: z.string().trim().min(5).max(500),
    city: z.string().trim().min(1).max(100),
    province: z.string().trim().max(100).default(''),
    paymentMethod: z.literal('COD'),
    notes: z.string().trim().max(2000).default(''),
    items: z.array(orderItemSchema).min(1).max(20),
  })
  .refine(
    (order) => {
      const keys = order.items.map((item) => `${item.productId}\u0000${item.lensType}`);
      return new Set(keys).size === keys.length;
    },
    { path: ['items'], message: 'Each product and lens combination may only appear once' },
  );

export function parseStorefrontQuery(query: unknown) {
  const result = storefrontQuerySchema.safeParse(query);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', validationErrorMessage(result.error.issues));
  }
  return result.data;
}

export function parseStorefrontBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', validationErrorMessage(result.error.issues));
  }
  return result.data;
}
