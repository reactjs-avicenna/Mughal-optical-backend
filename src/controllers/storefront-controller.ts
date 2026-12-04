import type { Request, Response } from 'express';
import { ApiError } from '../lib/api-error';
import { success } from '../lib/response';
import {
  createStorefrontAppointment,
  createStorefrontOrder,
  getStorefrontProduct,
  listStorefrontBranches,
  listStorefrontCategories,
  listStorefrontProducts,
} from '../services/storefront-service';
import {
  appointmentRequestSchema,
  orderRequestSchema,
  parseStorefrontBody,
  parseStorefrontQuery,
} from '../validators/storefront';

function idParam(request: Request) {
  const id = request.params.id;
  if (typeof id !== 'string' || !id) {
    throw new ApiError(400, 'INVALID_ID', 'A resource ID is required');
  }
  return id;
}

export async function listStorefrontProductsController(request: Request, response: Response) {
  success(request, response, await listStorefrontProducts(parseStorefrontQuery(request.query)));
}

export async function getStorefrontProductController(request: Request, response: Response) {
  success(request, response, await getStorefrontProduct(idParam(request)));
}

export async function listStorefrontCategoriesController(request: Request, response: Response) {
  success(request, response, await listStorefrontCategories());
}

export async function listStorefrontBranchesController(request: Request, response: Response) {
  success(request, response, await listStorefrontBranches());
}

export async function createStorefrontOrderController(request: Request, response: Response) {
  const input = parseStorefrontBody(orderRequestSchema, request.body);
  success(request, response, await createStorefrontOrder(input), 201);
}

export async function createStorefrontAppointmentController(request: Request, response: Response) {
  const input = parseStorefrontBody(appointmentRequestSchema, request.body);
  success(request, response, await createStorefrontAppointment(input), 201);
}
