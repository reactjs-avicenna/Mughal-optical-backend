import { z } from 'zod';
import { ApiError } from '../lib/api-error';

const imageSchema = z
  .string()
  .max(6_000_000)
  .refine(
    (value) =>
      value === '' ||
      value.startsWith('data:image/webp;base64,') ||
      value.startsWith('data:image/png;base64,') ||
      value.startsWith('data:image/jpeg;base64,') ||
      value.startsWith('https://') ||
      value.startsWith('http://') ||
      value.startsWith('/src/assets/images/'),
    'Use a supported image URL or WebP/PNG/JPEG data URL',
  );

const productFields = {
  code: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  shapeCategory: z.enum(['round', 'square', 'titanium', 'aviator']),
  price: z.number().int().min(1).max(10_000_000),
  images: z.array(imageSchema).max(6),
  tryOnImage: imageSchema,
  material: z.string().max(200),
  shape: z.string().max(100),
  dimensions: z.string().max(100),
  lensWidth: z.number().int().min(1).max(200),
  bridgeWidth: z.number().int().min(1).max(200),
  templeLength: z.number().int().min(1).max(300),
  colorway: z.string().max(120),
  weight: z.string().max(40),
  description: z.string().max(2000),
  features: z.array(z.string().max(120)).max(20),
};

const productImageRefinement = <T extends z.ZodType>(schema: T) =>
  schema.refine((value) => {
    const record = value as { images?: string[]; tryOnImage?: string };
    const total = [...(record.images ?? []), record.tryOnImage ?? ''].reduce(
      (size, image) => size + image.length,
      0,
    );
    return total <= 18_000_000;
  }, 'Combined product images must be smaller than 18 MB');

export const createProductSchema = productImageRefinement(
  z.object(productFields).extend({ id: z.string().trim().min(1).max(80).optional() }),
);
export const updateProductSchema = productImageRefinement(
  z
    .object(productFields)
    .partial()
    .refine((value) => Object.keys(value).length > 0),
);

export const categoryBodySchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(300).default(''),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = categoryBodySchema
  .omit({ id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const branchBodySchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(80),
  address: z.string().trim().min(1).max(300),
  phone1: z.string().trim().min(1).max(40),
  phone2: z.string().max(40).default(''),
  landline: z.string().max(40).default(''),
  email: z.union([z.literal(''), z.email().max(254)]).default(''),
  hours: z.string().trim().min(1).max(150),
  isActive: z.boolean().default(true),
});

export const updateBranchSchema = branchBodySchema
  .omit({ id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export function parseCatalogBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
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

export function parseCatalogQuery(query: unknown) {
  const schema = z.object({
    q: z.string().trim().max(100).default(''),
    category: z.string().trim().max(80).optional(),
    status: z.enum(['all', 'active', 'inactive']).default('all'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  });
  const result = schema.safeParse(query);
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
