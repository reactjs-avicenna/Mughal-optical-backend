import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import env from '../config/env.cjs';
import { logger } from './config/logger';
import { routes } from './routes';
import { notFound } from './middleware/not-found';
import { errorHandler } from './middleware/error-handler';
import { randomUUID } from 'node:crypto';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use((request, response, next) => {
    const suppliedId = request.header('x-request-id');
    const requestId =
      suppliedId && /^[a-zA-Z0-9._-]{1,100}$/.test(suppliedId) ? suppliedId : randomUUID();
    response.setHeader('x-request-id', requestId);
    next();
  });
  app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: {
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Too many requests' },
      },
    }),
  );
  app.use('/api/admin/products', express.json({ limit: '20mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
