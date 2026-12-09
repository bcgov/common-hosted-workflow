import { NextFunction, Request, Response } from 'express';
import { z, ZodError, ZodTypeAny } from 'zod';
import { uuidFormatRegex } from '../constants/regex';
import { AppError } from './errors';

export interface ValidatedRequest<T> extends Request {
  parsed: T;
}

/** Returns Express middleware that validates `body`, `query`, and `params` against a Zod schema. */
export const createRequestSchemaValidator =
  <T extends ZodTypeAny>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.issues.map((i) => `${i.path.join('.')} is ${i.message}`).join(', ');
        return next(new AppError(400, message));
      }
      return next(error);
    }
  };

/** Middleware that validates `body`, `query`, `params` and attaches the typed result to `req.parsed`. */
export const createRequestParser =
  <T extends ZodTypeAny>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      (req as ValidatedRequest<z.infer<T>>).parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.issues.map((i) => `${i.path.join('.')} is ${i.message}`).join(', ');
        return next(new AppError(400, message));
      }
      return next(error);
    }
  };

export const parseValidatedRequest = <T extends ZodTypeAny>(schema: T, req: Request): z.infer<T> =>
  schema.parse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

/** Ensures handler output matches a Zod schema before sending (fails fast on contract drift). */
export const parseValidatedResponse = <T extends ZodTypeAny>(schema: T, payload: unknown): z.infer<T> => {
  try {
    return schema.parse(payload);
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues.map((i) => `${i.path.join('.')} is ${i.message}`).join(', ');
      throw new AppError(500, `Response validation failed: ${message}`);
    }
    throw error;
  }
};

/**
 * Throws `AppError(404, notFoundMessage)` when `id` is not UUID-shaped.
 *
 * Use before comparing a caller-supplied ID with a PostgreSQL `uuid` column: a malformed value can
 * never match a row, and passing it through would fail the cast and surface as a 500. Answering
 * "not found" keeps it indistinguishable from a missing or out-of-scope record.
 */
export function assertUuidOrNotFound(id: string, notFoundMessage: string): void {
  if (!uuidFormatRegex.test(id)) {
    throw new AppError(404, notFoundMessage);
  }
}
