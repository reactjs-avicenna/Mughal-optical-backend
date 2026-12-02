import type { Request, Response } from 'express';
import { ApiError } from '../lib/api-error';
import { success } from '../lib/response';
import {
  createBranch,
  createCategory,
  createProduct,
  deleteBranch,
  deleteCategory,
  deleteProduct,
  getBranch,
  getCategory,
  getProduct,
  listBranches,
  listCategories,
  listProducts,
  updateBranch,
  updateCategory,
  updateProduct,
} from '../services/admin-catalog-service';
import {
  branchBodySchema,
  categoryBodySchema,
  createProductSchema,
  parseCatalogBody,
  parseCatalogQuery,
  updateBranchSchema,
  updateCategorySchema,
  updateProductSchema,
} from '../validators/admin-catalog';

function idParam(request: Request) {
  const id = request.params.id;
  if (typeof id !== 'string' || !id) {
    throw new ApiError(400, 'INVALID_ID', 'A resource ID is required');
  }
  return id;
}

export async function listProductsController(request: Request, response: Response) {
  success(request, response, await listProducts(parseCatalogQuery(request.query)));
}

export async function getProductController(request: Request, response: Response) {
  success(request, response, await getProduct(idParam(request)));
}

export async function createProductController(request: Request, response: Response) {
  const input = parseCatalogBody(createProductSchema, request.body);
  success(request, response, await createProduct(input), 201);
}

export async function updateProductController(request: Request, response: Response) {
  const input = parseCatalogBody(updateProductSchema, request.body);
  success(request, response, await updateProduct(idParam(request), input));
}

export async function deleteProductController(request: Request, response: Response) {
  success(request, response, await deleteProduct(idParam(request)));
}

export async function listCategoriesController(request: Request, response: Response) {
  success(request, response, await listCategories(parseCatalogQuery(request.query)));
}

export async function getCategoryController(request: Request, response: Response) {
  success(request, response, await getCategory(idParam(request)));
}

export async function createCategoryController(request: Request, response: Response) {
  const input = parseCatalogBody(categoryBodySchema, request.body);
  success(request, response, await createCategory(input), 201);
}

export async function updateCategoryController(request: Request, response: Response) {
  const input = parseCatalogBody(updateCategorySchema, request.body);
  success(request, response, await updateCategory(idParam(request), input));
}

export async function deleteCategoryController(request: Request, response: Response) {
  success(request, response, await deleteCategory(idParam(request)));
}

export async function listBranchesController(request: Request, response: Response) {
  success(request, response, await listBranches(parseCatalogQuery(request.query)));
}

export async function getBranchController(request: Request, response: Response) {
  success(request, response, await getBranch(idParam(request)));
}

export async function createBranchController(request: Request, response: Response) {
  const input = parseCatalogBody(branchBodySchema, request.body);
  success(request, response, await createBranch(input), 201);
}

export async function updateBranchController(request: Request, response: Response) {
  const input = parseCatalogBody(updateBranchSchema, request.body);
  success(request, response, await updateBranch(idParam(request), input));
}

export async function deleteBranchController(request: Request, response: Response) {
  success(request, response, await deleteBranch(idParam(request)));
}
