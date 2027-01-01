import type { NextFunction, Request, Response } from 'express';

interface HttpError extends Error {
  statusCode?: number;
  status?: number;
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist`,
  });
}

export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.statusCode || err.status || 500;
  console.error('[Error]', err.message);
  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.name || 'Error',
    message: err.message || 'Something went wrong',
  });
}
