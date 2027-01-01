import type { NextFunction, Request, Response } from 'express';
import { ValidationError, UniqueConstraintError } from 'sequelize';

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
  if (err instanceof UniqueConstraintError) {
    res.status(409).json({
      error: err.errors[0]?.message || 'A record with this value already exists.',
    });
    return;
  }

  if (err instanceof ValidationError) {
    res.status(400).json({
      error: err.errors[0]?.message || 'Invalid input provided.',
    });
    return;
  }

  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.message || 'Request failed',
  });
}
