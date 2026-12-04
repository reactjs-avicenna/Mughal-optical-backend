import { randomUUID } from 'node:crypto';
import { ForeignKeyConstraintError, Op, UniqueConstraintError } from 'sequelize';
import { ApiError } from '../lib/api-error';
import { CatalogBranch, CatalogCategory, CatalogProduct } from '../models/admin-catalog';
import type {
  branchBodySchema,
  categoryBodySchema,
  createProductSchema,
  updateBranchSchema,
  updateCategorySchema,
  updateProductSchema,
} from '../validators/admin-catalog';
import type { z } from 'zod';

type CatalogQuery = {
  q: string;
  category?: string;
  status: 'all' | 'active' | 'inactive';
  page: number;
  limit: number;
};

function pageResult<T>(items: T[], total: number, page: number, limit: number) {
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export function mapProduct(product: CatalogProduct) {
  const images = product.images ?? [];
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    category: product.categoryId,
    shapeCategory: product.shapeCategory,
    price: product.price,
    image: images[0] ?? '',
    images,
    createdAt: product.createdAt.toISOString(),
    tryOnImage: product.tryOnImage ?? undefined,
    material: product.material,
    shape: product.shape,
    dimensions: product.dimensions,
    lensWidth: product.lensWidth,
    bridgeWidth: product.bridgeWidth,
    templeLength: product.templeLength,
    colorway: product.colorway,
    weight: product.weight,
    description: product.description,
    features: product.features ?? [],
  };
}

function mapUniqueError(error: unknown, resource: string): never {
  if (error instanceof UniqueConstraintError) {
    throw new ApiError(
      409,
      `${resource.toUpperCase()}_ALREADY_EXISTS`,
      `A ${resource} with the same unique value already exists`,
    );
  }
  throw error;
}

async function findCategory(id: string) {
  const category = await CatalogCategory.findByPk(id);
  if (!category) throw new ApiError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  return category;
}

async function findProduct(id: string) {
  const product = await CatalogProduct.findByPk(id);
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return product;
}

async function findBranch(id: string) {
  const branch = await CatalogBranch.findByPk(id);
  if (!branch) throw new ApiError(404, 'BRANCH_NOT_FOUND', 'Branch not found');
  return branch;
}

export async function listProducts(query: CatalogQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.category) where.categoryId = query.category;
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { name: { [Op.like]: search } },
      { code: { [Op.like]: search } },
      { material: { [Op.like]: search } },
      { colorway: { [Op.like]: search } },
    ];
  }
  const { rows, count } = await CatalogProduct.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  return pageResult(rows.map(mapProduct), count, query.page, query.limit);
}

export async function getProduct(id: string) {
  return mapProduct(await findProduct(id));
}

type ProductInput = z.infer<typeof createProductSchema>;
type ProductPatch = z.infer<typeof updateProductSchema>;

export async function createProduct(input: ProductInput) {
  const category = await CatalogCategory.findByPk(input.category);
  if (!category) throw new ApiError(400, 'INVALID_CATEGORY', 'Selected category does not exist');
  try {
    const product = await CatalogProduct.create({
      id: input.id ?? `frame-${randomUUID()}`,
      code: input.code,
      name: input.name,
      categoryId: input.category,
      shapeCategory: input.shapeCategory,
      price: input.price,
      images: input.images,
      tryOnImage: input.tryOnImage || null,
      material: input.material,
      shape: input.shape,
      dimensions: input.dimensions,
      lensWidth: input.lensWidth,
      bridgeWidth: input.bridgeWidth,
      templeLength: input.templeLength,
      colorway: input.colorway,
      weight: input.weight,
      description: input.description,
      features: input.features,
    });
    return mapProduct(product);
  } catch (error) {
    mapUniqueError(error, 'product');
  }
}

export async function updateProduct(id: string, input: ProductPatch) {
  const product = await findProduct(id);
  const { category, ...rest } = input;
  if (category && !(await CatalogCategory.findByPk(category))) {
    throw new ApiError(400, 'INVALID_CATEGORY', 'Selected category does not exist');
  }
  try {
    await product.update({ ...rest, ...(category ? { categoryId: category } : {}) });
    return mapProduct(product);
  } catch (error) {
    mapUniqueError(error, 'product');
  }
}

export async function deleteProduct(id: string) {
  const product = await findProduct(id);
  await product.destroy();
  return { id, deleted: true };
}

export async function listCategories(query: CatalogQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.status !== 'all') where.isActive = query.status === 'active';
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { name: { [Op.like]: search } },
      { slug: { [Op.like]: search } },
      { description: { [Op.like]: search } },
    ];
  }
  const { rows, count } = await CatalogCategory.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  const items = await Promise.all(
    rows.map(async (category) => ({
      ...category.toJSON(),
      productCount: await CatalogProduct.count({ where: { categoryId: category.id } }),
    })),
  );
  return pageResult(items, count, query.page, query.limit);
}

export async function getCategory(id: string) {
  const category = await findCategory(id);
  return {
    ...category.toJSON(),
    productCount: await CatalogProduct.count({ where: { categoryId: id } }),
  };
}

type CategoryInput = z.infer<typeof categoryBodySchema>;
type CategoryPatch = z.infer<typeof updateCategorySchema>;

export async function createCategory(input: CategoryInput) {
  try {
    return await CatalogCategory.create({
      id: input.id ?? `cat-${randomUUID()}`,
      name: input.name,
      slug: input.slug,
      description: input.description,
      isActive: input.isActive,
    });
  } catch (error) {
    mapUniqueError(error, 'category');
  }
}

export async function updateCategory(id: string, input: CategoryPatch) {
  const category = await findCategory(id);
  try {
    await category.update(input);
    return category;
  } catch (error) {
    mapUniqueError(error, 'category');
  }
}

export async function deleteCategory(id: string) {
  const category = await findCategory(id);
  if (await CatalogProduct.count({ where: { categoryId: id } })) {
    throw new ApiError(
      409,
      'CATEGORY_IN_USE',
      'Move or delete this category’s products before deleting the category',
    );
  }
  try {
    await category.destroy();
  } catch (error) {
    if (error instanceof ForeignKeyConstraintError) {
      throw new ApiError(
        409,
        'CATEGORY_IN_USE',
        'Move or delete this category’s products before deleting the category',
      );
    }
    throw error;
  }
  return { id, deleted: true };
}

export async function listBranches(query: CatalogQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.status !== 'all') where.isActive = query.status === 'active';
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { name: { [Op.like]: search } },
      { city: { [Op.like]: search } },
      { address: { [Op.like]: search } },
      { phone1: { [Op.like]: search } },
    ];
  }
  const { rows, count } = await CatalogBranch.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  return pageResult(rows, count, query.page, query.limit);
}

export async function getBranch(id: string) {
  return findBranch(id);
}

type BranchInput = z.infer<typeof branchBodySchema>;
type BranchPatch = z.infer<typeof updateBranchSchema>;

export async function createBranch(input: BranchInput) {
  try {
    return await CatalogBranch.create({
      ...input,
      id: input.id ?? `branch-${randomUUID()}`,
    });
  } catch (error) {
    mapUniqueError(error, 'branch');
  }
}

export async function updateBranch(id: string, input: BranchPatch) {
  const branch = await findBranch(id);
  try {
    await branch.update(input);
    return branch;
  } catch (error) {
    mapUniqueError(error, 'branch');
  }
}

export async function deleteBranch(id: string) {
  const branch = await findBranch(id);
  await branch.destroy();
  return { id, deleted: true };
}
