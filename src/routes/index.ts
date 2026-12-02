import { Router } from 'express';
import { authRoutes } from './auth';
import { adminCatalogRoutes } from './admin-catalog';

export const routes = Router();
routes.use('/auth', authRoutes);
routes.use('/admin', adminCatalogRoutes);
