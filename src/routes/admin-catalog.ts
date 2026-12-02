import { Router } from 'express';
import {
  createBranchController,
  createCategoryController,
  createProductController,
  deleteBranchController,
  deleteCategoryController,
  deleteProductController,
  getBranchController,
  getCategoryController,
  getProductController,
  listBranchesController,
  listCategoriesController,
  listProductsController,
  updateBranchController,
  updateCategoryController,
  updateProductController,
} from '../controllers/admin-catalog-controller';
import {
  dashboardSummaryController,
  getAppointmentController,
  getCustomerController,
  getOrderController,
  listAppointmentsController,
  listCustomersController,
  listOrdersController,
  updateAppointmentStatusController,
  updateOrderStatusController,
} from '../controllers/admin-operations-controller';
import { requireAdmin } from '../middleware/require-admin';

export const adminCatalogRoutes = Router();

adminCatalogRoutes.use(requireAdmin);

adminCatalogRoutes.get('/products', listProductsController);
adminCatalogRoutes.post('/products', createProductController);
adminCatalogRoutes.get('/products/:id', getProductController);
adminCatalogRoutes.patch('/products/:id', updateProductController);
adminCatalogRoutes.delete('/products/:id', deleteProductController);

adminCatalogRoutes.get('/categories', listCategoriesController);
adminCatalogRoutes.post('/categories', createCategoryController);
adminCatalogRoutes.get('/categories/:id', getCategoryController);
adminCatalogRoutes.patch('/categories/:id', updateCategoryController);
adminCatalogRoutes.delete('/categories/:id', deleteCategoryController);

adminCatalogRoutes.get('/branches', listBranchesController);
adminCatalogRoutes.post('/branches', createBranchController);
adminCatalogRoutes.get('/branches/:id', getBranchController);
adminCatalogRoutes.patch('/branches/:id', updateBranchController);
adminCatalogRoutes.delete('/branches/:id', deleteBranchController);

adminCatalogRoutes.get('/dashboard/summary', dashboardSummaryController);
adminCatalogRoutes.get('/orders', listOrdersController);
adminCatalogRoutes.get('/orders/:id', getOrderController);
adminCatalogRoutes.patch('/orders/:id/status', updateOrderStatusController);
adminCatalogRoutes.get('/appointments', listAppointmentsController);
adminCatalogRoutes.get('/appointments/:id', getAppointmentController);
adminCatalogRoutes.patch('/appointments/:id/status', updateAppointmentStatusController);
adminCatalogRoutes.get('/customers', listCustomersController);
adminCatalogRoutes.get('/customers/:id', getCustomerController);
