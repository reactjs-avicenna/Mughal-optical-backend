import { Router } from 'express';
import {
  createStorefrontAppointmentController,
  createStorefrontOrderController,
  getStorefrontProductController,
  listStorefrontBranchesController,
  listStorefrontCategoriesController,
  listStorefrontProductsController,
} from '../controllers/storefront-controller';

export const storefrontRoutes = Router();

storefrontRoutes.get('/products', listStorefrontProductsController);
storefrontRoutes.get('/products/:id', getStorefrontProductController);
storefrontRoutes.get('/categories', listStorefrontCategoriesController);
storefrontRoutes.get('/branches', listStorefrontBranchesController);
storefrontRoutes.post('/orders', createStorefrontOrderController);
storefrontRoutes.post('/appointments', createStorefrontAppointmentController);
