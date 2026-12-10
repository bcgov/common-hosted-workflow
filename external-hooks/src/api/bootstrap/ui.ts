import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Router, type Express, type RequestHandler, static as serveStatic } from 'express';
import { mountIndexRoute, sendHtmlWithCspNonce } from '../helpers/csp-html';
import { buildUiApiRouter } from '../routes/ui-api';
import type { ApiRouteContext } from '../types/routes';

export function mountUi(
  app: Express,
  routeContext: ApiRouteContext,
  uiPath: string | undefined,
  externalUiEnabled: boolean,
) {
  if (!uiPath || !externalUiEnabled) {
    return;
  }

  const indexPath = path.resolve(uiPath, 'index.html');

  const serveIndex: RequestHandler = async (_req, res) => {
    let html: string;
    try {
      html = await readFile(indexPath, 'utf8');
    } catch {
      res.status(404).send('UI asset not found');
      return;
    }

    sendHtmlWithCspNonce(res, html);
  };

  // Match only the bare path and preserve the query used by OIDC redirects.
  app.get(/^\/ui$/, (req, res) => {
    const queryStart = req.originalUrl.indexOf('?');
    const query = queryStart === -1 ? '' : req.originalUrl.slice(queryStart);
    res.redirect(301, `/ui/${query}`);
  });

  const uiRouter = Router();
  mountIndexRoute(uiRouter, serveIndex);
  uiRouter.use(serveStatic(uiPath, { index: false }));
  uiRouter.get(/.*/, serveIndex);
  app.use('/ui', uiRouter);
  app.use('/ui-api', buildUiApiRouter(routeContext));
}
