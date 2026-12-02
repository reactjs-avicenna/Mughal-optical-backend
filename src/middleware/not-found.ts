import type { RequestHandler } from 'express';

export const notFound: RequestHandler = (_request, response) => {
  const requestId = response.getHeader('x-request-id');
  response.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' },
    meta: { requestId: typeof requestId === 'string' ? requestId : 'unavailable' },
  });
};
