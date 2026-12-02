import type { Request, Response } from 'express';

export function success<T>(_request: Request, response: Response, data: T, status = 200) {
  const requestId = response.getHeader('x-request-id');
  response.status(status).json({
    success: true,
    data,
    meta: { requestId: typeof requestId === 'string' ? requestId : 'unavailable' },
  });
}
