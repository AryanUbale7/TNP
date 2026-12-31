import type { NextFunction, Request, Response } from 'express';
import { z, type ZodTypeAny } from 'zod';
import { AppError } from '../lib/errors.js';

const uuidSchema = z.string().uuid();

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Invalid request payload.',
          parsed.error.flatten().fieldErrors
        )
      );
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateUuidParams(...paramNames: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    for (const name of paramNames) {
      const value = req.params[name];
      if (!value || !uuidSchema.safeParse(value).success) {
        next(new AppError(400, 'INVALID_ID', `Invalid UUID parameter: ${name}`));
        return;
      }
    }
    next();
  };
}
