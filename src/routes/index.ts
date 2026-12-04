import { Router } from 'express';
import { authRoutes } from './auth';
import { adminCatalogRoutes } from './admin-catalog';
import { storefrontRoutes } from './storefront';

export const routes = Router();
routes.use('/auth', authRoutes);
routes.use('/store', storefrontRoutes);
routes.use('/admin', adminCatalogRoutes);
