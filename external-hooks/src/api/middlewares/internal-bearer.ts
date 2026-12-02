import { AUTHORIZATION_HEADER } from '../constants/headers';
import { extractBearerToken } from '../helpers/bearer';
import type { AuthRequest, AuthResponse, ExpressNext } from '../types/auth';
import { AppError } from '../utils/errors';
import { createLogger } from '../utils/logger';
import { INTERNAL_AUTH_TOKEN } from '@config';

const log = createLogger('CustomAPIs');

/**
 * Validates `Authorization: Bearer <INTERNAL_AUTH_TOKEN>` for calls from the n8n runtime.
 * Routes that need an API key or tenant scoping also apply those middleware separately.
 */
export function createInternalBearerMiddleware() {
  return async (req: AuthRequest, _res: AuthResponse, next: ExpressNext) => {
    if (!INTERNAL_AUTH_TOKEN) {
      log.warn('INTERNAL_AUTH_TOKEN not configured', { handler: 'internalBearer', statusCode: 500 });
      return next(new AppError(500, 'INTERNAL_AUTH_TOKEN not configured'));
    }

    const bearerToken = extractBearerToken(req.header(AUTHORIZATION_HEADER));
    if (!bearerToken || bearerToken !== INTERNAL_AUTH_TOKEN) {
      log.warn('Internal bearer auth failed', { handler: 'internalBearer', statusCode: 401 });
      return next(new AppError(401, 'Unauthorized'));
    }

    next();
  };
}
