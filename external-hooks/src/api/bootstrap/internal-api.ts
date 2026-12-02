import { once } from 'node:events';
import { createServer } from 'node:http';
import express, { type Router } from 'express';
import { N8N_PAYLOAD_SIZE_MAX } from '@config';
import { AppError, handleErrorResponse } from '../utils/errors';

export async function startInternalApi(router: Router, port: number) {
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'extended');

  const parseJson = express.json({ limit: `${N8N_PAYLOAD_SIZE_MAX}mb` });
  app.use(
    '/rest/custom/v1/_internal',
    (req, res, next) => {
      parseJson(req, res, (error?: { status?: number; type?: string }) => {
        if (error?.type === 'entity.parse.failed') {
          return next(new AppError(422, 'Failed to parse request body'));
        }
        if (error) return next(new AppError(error.status ?? 400, 'Could not read request body'));
        req.body ??= {};
        next();
      });
    },
    router,
  );
  app.use(handleErrorResponse);

  const server = createServer(app);
  await once(server.listen(port), 'listening');
  return server;
}
