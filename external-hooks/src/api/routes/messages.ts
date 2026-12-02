import type { Router, Request, Response } from 'express';
import { nextCursorFromPagedItems, paginateOverfetchedRows } from '../helpers/list-query';
import { OkResponse, CreatedResponse } from './responses';
import { getTenantScopedProjectIds } from './helpers/tenant-scope';
import {
  createMessageSchema,
  createMessageResponseSchema,
  listMessagesResponseSchema,
  listMessagesSchema,
  mapMessageRowToResponse,
} from '../schemas/message';
import type { ApiRouteContext } from '../types/routes';
import { createRequestSchemaValidator, parseValidatedRequest } from '../utils/validation';

export function registerMessageRoutes(
  publicRouter: Router,
  internalRouter: Router,
  { apiKeyAuthMiddleware, internalBearerMiddleware, workflowInteractionTenantMiddleware, services }: ApiRouteContext,
) {
  publicRouter.get(
    '/messages/',
    apiKeyAuthMiddleware,
    workflowInteractionTenantMiddleware,
    createRequestSchemaValidator(listMessagesSchema),
    async (req: Request, res: Response) => {
      const parsed = parseValidatedRequest(listMessagesSchema, req);
      const allowedProjectIds = getTenantScopedProjectIds(res, 'GET /v1/messages/', 'messages');
      const { workflowInstanceId } = parsed.query;
      const pageLimit = parsed.query.limit ?? 50;

      const rawRows = await services.message.list({
        allowedProjectIds,
        actorId: parsed.query.actorId,
        workflowInstanceId,
        limit: pageLimit,
        since: parsed.query.since,
      });
      const { rows, hasMore } = paginateOverfetchedRows(rawRows, pageLimit);
      const items = rows.map(mapMessageRowToResponse);

      const nextCursor = nextCursorFromPagedItems(items, hasMore);
      OkResponse(res, { items, nextCursor }, listMessagesResponseSchema);
    },
  );

  internalRouter.post(
    '/messages/',
    apiKeyAuthMiddleware,
    internalBearerMiddleware,
    workflowInteractionTenantMiddleware,
    createRequestSchemaValidator(createMessageSchema),
    async (req: Request, res: Response) => {
      const parsed = parseValidatedRequest(createMessageSchema, req);
      const { title, body, actorId, actorType, workflowInstanceId, workflowId, metadata, status } = parsed.body;
      const allowedProjectIds = getTenantScopedProjectIds(res, 'POST /v1/messages/', 'messages');

      const created = await services.message.create({
        allowedProjectIds,
        title,
        body,
        actorId,
        actorType,
        workflowInstanceId,
        workflowId,
        metadata,
        status,
      });
      CreatedResponse(res, mapMessageRowToResponse(created), createMessageResponseSchema);
    },
  );
}
