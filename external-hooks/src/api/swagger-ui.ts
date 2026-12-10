import { Router, type Application, type RequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import { ENABLE_SWAGGER_UI, IS_PRODUCTION } from '@config';
import { mountIndexRoute, sendHtmlWithCspNonce } from './helpers/csp-html';
import * as swaggerDocument from './openapi.json';
import { createLogger } from './utils/logger';

const log = createLogger('CustomAPIs');

/** Base path for Swagger UI and the downloadable OpenAPI document. */
export const SWAGGER_UI_MOUNT_PATH = '/rest/custom/docs';

const spec = swaggerDocument as unknown as Record<string, unknown>;

/**
 * - Production: enabled only when `ENABLE_SWAGGER_UI=true`.
 * - Non-production: enabled unless `ENABLE_SWAGGER_UI=false`.
 */
export function isSwaggerUiEnabled(): boolean {
  if (ENABLE_SWAGGER_UI === 'false') return false;
  if (ENABLE_SWAGGER_UI === 'true') return true;
  return !IS_PRODUCTION;
}

export function mountSwaggerUi(app: Application): void {
  if (!isSwaggerUiEnabled()) {
    log.info(
      'Swagger UI not mounted: n8n usually runs with NODE_ENV=production; set ENABLE_SWAGGER_UI=true to enable (or ENABLE_SWAGGER_UI=false to keep off).',
    );
    return;
  }

  const jsonPath = `${SWAGGER_UI_MOUNT_PATH}/openapi.json`;
  app.get(jsonPath, (_req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(spec);
  });

  const options = {
    customSiteTitle: 'CHWF External Hooks API',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    },
  };
  const html = swaggerUi.generateHTML(spec, options);
  const serveIndex: RequestHandler = (_req, res) => sendHtmlWithCspNonce(res, html);

  const swaggerRouter = Router();
  mountIndexRoute(swaggerRouter, serveIndex);
  swaggerRouter.use(swaggerUi.serveFiles(spec, options));
  swaggerRouter.use(serveIndex);
  app.use(SWAGGER_UI_MOUNT_PATH, swaggerRouter);

  log.info('Swagger UI mounted', { path: SWAGGER_UI_MOUNT_PATH, openapi: jsonPath });
}
