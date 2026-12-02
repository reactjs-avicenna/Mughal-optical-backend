import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger';

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
      ? error.status
      : 500;

  if (status >= 500) logger.error({ err: error }, 'Request failed');
  const invalidJson =
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed';
  const apiError =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error
      : undefined;
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
      ? error.message
      : undefined;
  response.status(status).json({
    success: false,
    error: {
      code:
        apiError?.code ??
        (status >= 500 ? 'INTERNAL_ERROR' : invalidJson ? 'INVALID_JSON' : 'INVALID_REQUEST'),
      message:
        status >= 500
          ? 'Internal server error'
          : invalidJson
            ? 'Invalid JSON'
            : (message ?? 'Invalid request'),
      ...(apiError && 'details' in apiError ? { details: apiError.details } : {}),
    },
    meta: { requestId: requestId(response) },
  });
};

function requestId(response: Parameters<ErrorRequestHandler>[2]): string {
  const id = response.getHeader('x-request-id');
  return typeof id === 'string' ? id : 'unavailable';
}
