import { Router, type Express } from 'express';
import { registerActionRoutes } from '../routes/actions';
import { registerActorRoutes } from '../routes/actors';
import { buildAdminRouter } from '../routes/admin';
import { buildChefsSubmissionRegistrationRouter, buildChefsSubmissionRouter } from '../routes/chefs-submission';
import { buildGrafanaProjectsRouter } from '../routes/grafana-projects';
import { registerMessageRoutes } from '../routes/messages';
import { buildMultiWebhookWaitRouter } from '../routes/multi-webhook-wait';
import { buildTemplatesRouter } from '../routes/templates';
import { createReadOnlyMiddleware } from '../middlewares';
import { mountSwaggerUi } from '../swagger-ui';
import type { ApiRouteContext } from '../types/routes';

/** Mount the public API and return the router for the separate internal listener. */
export function mountCustomApi(app: Express, routeContext: ApiRouteContext): Router {
  const publicRouter = Router();
  const internalRouter = Router();

  publicRouter.use(createReadOnlyMiddleware());
  internalRouter.use(createReadOnlyMiddleware());

  registerActorRoutes(publicRouter, internalRouter, routeContext);
  registerMessageRoutes(publicRouter, internalRouter, routeContext);
  registerActionRoutes(publicRouter, internalRouter, routeContext);

  internalRouter.use('/chefs', buildChefsSubmissionRegistrationRouter(routeContext));
  internalRouter.use('/multi-webhook-wait', buildMultiWebhookWaitRouter(routeContext));

  publicRouter.use('/admin', buildAdminRouter(routeContext));
  publicRouter.use('/chefs', buildChefsSubmissionRouter(routeContext));
  publicRouter.use('/obs/projects', buildGrafanaProjectsRouter(routeContext));

  // Custom workflow template library (N8N_TEMPLATES_HOST points here). Serves
  // /templates/*, /workflows/templates/:id and /health from static JSON.
  publicRouter.use(buildTemplatesRouter());

  mountSwaggerUi(app);
  app.use('/rest/custom/v1', publicRouter);
  return internalRouter;
}
