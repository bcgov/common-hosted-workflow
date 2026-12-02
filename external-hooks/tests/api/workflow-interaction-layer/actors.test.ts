/**
 * Unit tests for the actor-prefixed route handlers in
 * `src/api/routes/actors.ts`.
 */
import { describe, expect, it } from 'vitest';
import { Router } from 'express';
import { registerActorRoutes } from '../../../src/api/routes/actors';
import {
  createMockRequest,
  createMockResponse,
  createMockActionRequestRepository,
  createMockMessageRepository,
  createMockN8nRepositories,
  createMockActionService,
  createMockMessageService,
  createMockRouteContext,
  makeActionRequestRow,
  makeMessageRow,
  VALID_PROJECT_ID,
  VALID_EXECUTION_ID,
  VALID_ACTOR_ID,
  VALID_ACTION_ID,
} from '../../helpers/mocks';
import { getRouteHandlers, runHandlerChain } from '../../helpers/test-utils';

/* ------------------------------------------------------------------ */
/*  Setup                                                              */
/* ------------------------------------------------------------------ */

function createTestRouter() {
  const messageRepo = createMockMessageRepository();
  const actionRequestRepo = createMockActionRequestRepository();
  const n8nRepos = createMockN8nRepositories();
  const routeContext = createMockRouteContext({
    n8nRepositories: { raw: n8nRepos } as any,
    customRepositories: {
      tenantProjectRelation: {} as any,
      message: messageRepo as any,
      actionRequest: actionRequestRepo as any,
    } as any,
    services: {
      uiApi: {} as any,
      action: createMockActionService(actionRequestRepo, n8nRepos),
      message: createMockMessageService(messageRepo, n8nRepos),
      accessRequest: {} as any,
      chefs: {} as any,
      cstar: {} as any,
      featureFlag: {} as any,
      tenant: {} as any,
      tenantProjectSync: {} as any,
      projectTenant: {} as any,
      claim: {} as any,
      trigger: {} as any,
      multiWebhookWait: {} as any,
      triggerTarget: {} as any,
      workflowRunner: {} as any,
    },
  });

  const router = Router();
  registerActorRoutes(Router(), router, routeContext);

  return { router, messageRepo, actionRequestRepo, n8nRepos };
}

/* ================================================================== */
/*  GET /actors/:actorId/messages                                      */
/* ================================================================== */

describe('GET /actors/:actorId/messages', () => {
  it('returns 200 with messages for a valid request', async () => {
    const { router, messageRepo } = createTestRouter();
    messageRepo.list.mockResolvedValue([makeMessageRow(), makeMessageRow({ id: 'msg-002' })]);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/messages');
    expect(handlers).not.toBeNull();

    const req = createMockRequest({ params: { actorId: VALID_ACTOR_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeNull();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalled();
    expect(res.json.mock.calls[0][0]).toHaveLength(2);
  });

  it('passes workflowInstanceId filter to repository', async () => {
    const { router, messageRepo, n8nRepos } = createTestRouter();
    messageRepo.list.mockResolvedValue([]);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/messages');
    const req = createMockRequest({
      params: { actorId: VALID_ACTOR_ID },
      query: { workflowInstanceId: VALID_EXECUTION_ID },
    });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    await runHandlerChain(handlers!, req, res);

    expect(n8nRepos.execution.loadMetadataOrNull).toHaveBeenCalled();
    expect(messageRepo.list).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }));
    const callArg = messageRepo.list.mock.calls[0][0];
    expect(callArg.where).toBeInstanceOf(Array);
    expect(callArg.where.length).toBeGreaterThanOrEqual(3);
  });

  it('uses default limit of 50 when not specified', async () => {
    const { router, messageRepo } = createTestRouter();
    messageRepo.list.mockResolvedValue([]);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/messages');
    const req = createMockRequest({ params: { actorId: VALID_ACTOR_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    await runHandlerChain(handlers!, req, res);

    expect(messageRepo.list).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }));
  });

  it('returns validation error for empty actorId', async () => {
    const { router } = createTestRouter();
    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/messages');
    const req = createMockRequest({ params: { actorId: '' }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeDefined();
    expect((error as any).statusCode).toBe(400);
  });
});

/* ================================================================== */
/*  GET /actors/:actorId/actions/:actionId                             */
/* ================================================================== */

describe('GET /actors/:actorId/actions/:actionId', () => {
  it('returns 200 scoped to actor', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.getById.mockResolvedValue(makeActionRequestRow());

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/actions/:actionId');
    const req = createMockRequest({ params: { actorId: VALID_ACTOR_ID, actionId: VALID_ACTION_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeNull();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(actionRequestRepo.getById).toHaveBeenCalledWith(expect.objectContaining({ actionId: VALID_ACTION_ID }));
    const callArg = actionRequestRepo.getById.mock.calls[0][0];
    expect(callArg.where).toBeInstanceOf(Array);
    expect(callArg.where.length).toBeGreaterThanOrEqual(2);
  });

  it('throws 404 when not found for that actor', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.getById.mockResolvedValue(null);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/actions/:actionId');
    const req = createMockRequest({ params: { actorId: 'other-actor', actionId: VALID_ACTION_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeDefined();
    expect((error as any).statusCode).toBe(404);
  });
});

/* ================================================================== */
/*  GET /actors/:actorId/actions                                       */
/* ================================================================== */

describe('GET /actors/:actorId/actions', () => {
  it('returns 200 with paginated list scoped to actor', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.list.mockResolvedValue([makeActionRequestRow()]);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/actions');
    const req = createMockRequest({ params: { actorId: VALID_ACTOR_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeNull();
    expect(res.status).toHaveBeenCalledWith(200);
    const payload = res.json.mock.calls[0][0];
    expect(payload).toHaveProperty('items');
    expect(payload).toHaveProperty('nextCursor');
  });

  it('passes actorId from params to repository', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.list.mockResolvedValue([]);

    const handlers = getRouteHandlers(router, 'get', '/actors/:actorId/actions');
    const req = createMockRequest({ params: { actorId: VALID_ACTOR_ID }, query: {} });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    await runHandlerChain(handlers!, req, res);

    expect(actionRequestRepo.list).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }));
    const callArg = actionRequestRepo.list.mock.calls[0][0];
    expect(callArg.where).toBeInstanceOf(Array);
    expect(callArg.where.length).toBeGreaterThanOrEqual(2);
  });
});

/* ================================================================== */
/*  PATCH /actors/:actorId/actions/:actionId                           */
/* ================================================================== */

describe('PATCH /actors/:actorId/actions/:actionId', () => {
  it('returns 200 scoped to actor', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.directUpdate.mockResolvedValue(makeActionRequestRow({ status: 'completed' }));

    const handlers = getRouteHandlers(router, 'patch', '/actors/:actorId/actions/:actionId');
    const req = createMockRequest({
      params: { actorId: VALID_ACTOR_ID, actionId: VALID_ACTION_ID },
      query: {},
      body: { status: 'completed' },
    });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeNull();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(actionRequestRepo.directUpdate).toHaveBeenCalledWith(expect.objectContaining({ actionId: VALID_ACTION_ID }));
    const callArg = actionRequestRepo.directUpdate.mock.calls[0][0];
    expect(callArg.setValues.status).toBe('completed');
    expect(callArg.where).toBeInstanceOf(Array);
    expect(callArg.where.length).toBeGreaterThanOrEqual(2);
  });

  it('throws 404 when not found for that actor', async () => {
    const { router, actionRequestRepo } = createTestRouter();
    actionRequestRepo.directUpdate.mockResolvedValue(null);

    const handlers = getRouteHandlers(router, 'patch', '/actors/:actorId/actions/:actionId');
    const req = createMockRequest({
      params: { actorId: 'other-actor', actionId: VALID_ACTION_ID },
      query: {},
      body: { status: 'completed' },
    });
    const res = createMockResponse({ chwfAllowedProjectIds: [VALID_PROJECT_ID] });

    const error = await runHandlerChain(handlers!, req, res);

    expect(error).toBeDefined();
    expect((error as any).statusCode).toBe(404);
  });
});
