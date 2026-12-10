import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as config from '@config';
import { mountCustomApi } from '../../../src/api/bootstrap/custom-api';
import { startInternalApi } from '../../../src/api/bootstrap/internal-api';
import { createInternalBearerMiddleware } from '../../../src/api/middlewares';
import type { ApiRouteContext } from '../../../src/api/types/routes';
import { AppError, handleErrorResponse } from '../../../src/api/utils/errors';
import { createMockRouteContext, makeActionRequestRow, VALID_PROJECT_ID } from '../../helpers/mocks';

vi.mock('@config', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../src/config')>();
  return { ...original, ENABLE_SWAGGER_UI: 'true', INTERNAL_AUTH_TOKEN: 'test-internal-token' }; // pragma: allowlist secret
});

const PUBLIC_PATH = '/rest/custom/v1';
const INTERNAL_PATH = `${PUBLIC_PATH}/_internal`;
const DOCS_PATH = '/rest/custom/docs';
const NONCE = 'test-swagger-nonce';
const apiKeyHeader = { 'X-N8N-API-KEY': 'test-api-key' };
const bearerHeader = { Authorization: 'Bearer test-internal-token' };

async function startApis(readOnly: boolean) {
  vi.mocked(config).READONLY_MODE = readOnly;
  const services = {
    action: { list: vi.fn().mockResolvedValue([]), directUpdate: vi.fn().mockResolvedValue(makeActionRequestRow()) },
    message: { list: vi.fn().mockResolvedValue([]) },
    multiWebhookWait: { register: vi.fn(), cleanup: vi.fn() },
    chefsSubmission: { register: vi.fn(), resolveForward: vi.fn().mockResolvedValue({ action: 'ignore' }) },
  };
  const routeContext = createMockRouteContext({
    apiKeyAuthMiddleware: (req, _res, next) => {
      next(req.header('X-N8N-API-KEY') === 'test-api-key' ? undefined : new AppError(401, 'Invalid API key'));
    },
    internalBearerMiddleware: createInternalBearerMiddleware(),
    workflowInteractionTenantMiddleware: (_req, res, next) => {
      res.locals.chwfAllowedProjectIds = [VALID_PROJECT_ID];
      next();
    },
    services: services as unknown as ApiRouteContext['services'],
  });

  const publicApp = express();
  publicApp.use(express.json());
  publicApp.use((_req, res, next) => {
    res.locals.cspNonce = NONCE;
    res.setHeader('Content-Security-Policy', `script-src 'nonce-${NONCE}' 'strict-dynamic'`);
    next();
  });
  const internalRouter = mountCustomApi(publicApp, routeContext);
  publicApp.use(handleErrorResponse);
  const internalServer = await startInternalApi(internalRouter, 0);
  const publicServer = publicApp.listen(0);
  await once(publicServer, 'listening');
  return { publicServer, internalServer, services };
}

function request(server: Server, path: string, options?: RequestInit) {
  const { port } = server.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${path}`, options);
}

function jsonRequest(method: string, body: object, headers: Record<string, string> = {}) {
  return { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

let gold: Awaited<ReturnType<typeof startApis>>;
let goldDr: Awaited<ReturnType<typeof startApis>>;

beforeAll(async () => {
  gold = await startApis(false);
  goldDr = await startApis(true);
});

afterAll(async () => {
  const servers = [gold?.internalServer, gold?.publicServer, goldDr?.internalServer, goldDr?.publicServer];
  await Promise.all(servers.map((server) => server && new Promise<void>((resolve) => server.close(() => resolve()))));
});

describe('custom API documentation', () => {
  it.each(['/', '/index.html', '/%69ndex.html'])('adds the CSP nonce to Swagger HTML at %s', async (path) => {
    const response = await request(gold.publicServer, `${DOCS_PATH}${path}`, { headers: { 'If-None-Match': '*' } });
    const html = await response.text();
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('etag')).toBeNull();
    expect(html).toContain('<title>CHWF External Hooks API</title>');
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.every((tag) => tag.includes(`nonce="${NONCE}"`))).toBe(true);
  });

  it('still serves the initializer and downloadable OpenAPI document', async () => {
    const [initializer, document] = await Promise.all([
      request(gold.publicServer, `${DOCS_PATH}/swagger-ui-init.js`),
      request(gold.publicServer, `${DOCS_PATH}/openapi.json`),
    ]);

    expect(initializer.status).toBe(200);
    expect(initializer.headers.get('content-type')).toContain('javascript');
    expect(await initializer.text()).toContain('"persistAuthorization": true');
    expect(document.status).toBe(200);
    expect(await document.json()).toHaveProperty('openapi');
  });
});

describe('custom API listener separation', () => {
  it.each([
    ['POST', '/messages'],
    ['POST', '/actions'],
    ['GET', '/actors/actor-1/messages'],
    ['GET', '/actors/actor-1/actions'],
    ['GET', '/actions/action-1'],
    ['PATCH', '/actions/action-1'],
    ['POST', '/multi-webhook-wait/register'],
    ['POST', '/multi-webhook-wait/callback/exec-1'],
    ['GET', '/multi-webhook-wait/status/exec-1'],
    ['DELETE', '/multi-webhook-wait/cleanup/exec-1'],
    ['POST', '/chefs/submissions/register'],
  ])('serves %s %s only on the internal listener', async (method, path) => {
    const [legacy, prefixed, internal] = await Promise.all([
      request(gold.publicServer, `${PUBLIC_PATH}${path}`, { method }),
      request(gold.publicServer, `${INTERNAL_PATH}${path}`, { method }),
      request(gold.internalServer, `${INTERNAL_PATH}${path}`, { method }),
    ]);
    expect(legacy.status).toBe(404);
    expect(prefixed.status).toBe(404);
    expect(internal.status).toBe(401);
  });

  it.each(['/messages', '/actions'])('keeps GET %s on the public listener', async (path) => {
    const response = await request(gold.publicServer, `${PUBLIC_PATH}${path}`, { headers: apiKeyHeader });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [], nextCursor: null });
  });

  it.each(['/messages', '/actions'])('requires both credentials on internal POST %s', async (path) => {
    const url = `${INTERNAL_PATH}${path}`;
    const withoutBearer = await request(gold.internalServer, url, jsonRequest('POST', {}, apiKeyHeader));
    const withoutApiKey = await request(gold.internalServer, url, jsonRequest('POST', {}, bearerHeader));
    const withBoth = await request(
      gold.internalServer,
      url,
      jsonRequest('POST', {}, { ...apiKeyHeader, ...bearerHeader }),
    );

    expect(withoutBearer.status).toBe(401);
    expect(withoutApiKey.status).toBe(401);
    expect(withBoth.status).toBe(400); // Reaches the normal body schema validation.
  });

  it('keeps the actor constraint when SDG updates a specific action over the internal port', async () => {
    const path = '/actors/actor-1/actions/action-1';
    const options = jsonRequest('PATCH', { status: 'completed' }, apiKeyHeader);
    const internal = await request(gold.internalServer, `${INTERNAL_PATH}${path}`, options);
    const existing = await request(gold.publicServer, `${PUBLIC_PATH}${path}`, options);

    expect(internal.status).toBe(200);
    expect(existing.status).toBe(200);
    expect(gold.services.action.directUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: 'actor-1', actionId: 'action-1' }),
    );
  });
});

describe('custom API in read-only mode', () => {
  it('blocks both public and internal WIL writes', async () => {
    const publicWrite = await request(goldDr.publicServer, `${PUBLIC_PATH}/admin/associate-workflow`, {
      method: 'POST',
    });
    const internalWrite = await request(goldDr.internalServer, `${INTERNAL_PATH}/actions`, {
      method: 'POST',
      headers: { ...apiKeyHeader, ...bearerHeader },
    });
    expect(publicWrite.status).toBe(503);
    expect(internalWrite.status).toBe(503);
  });

  it('allows workflow wait registration, cleanup and the public CHEFS event callback', async () => {
    const resumeUrl = 'https://n8n.test/webhook-waiting/1';
    const waitBody = { executionId: '1', resumeUrl, expectedCalls: [{ matchKey: 'reviewer=alice' }] };
    const registerWait = await request(
      goldDr.internalServer,
      `${INTERNAL_PATH}/multi-webhook-wait/register`,
      jsonRequest('POST', waitBody, bearerHeader),
    );
    const clearWait = await request(goldDr.internalServer, `${INTERNAL_PATH}/multi-webhook-wait/cleanup/1`, {
      method: 'DELETE',
      headers: bearerHeader,
    });
    const registerChefs = await request(
      goldDr.internalServer,
      `${INTERNAL_PATH}/chefs/submissions/register`,
      jsonRequest('POST', { executionId: '1', resumeUrl, formId: 'form-1', submissionId: 'sub-1' }, bearerHeader),
    );
    const chefsCallback = await request(
      goldDr.publicServer,
      `${PUBLIC_PATH}/chefs/waste-management`,
      jsonRequest('POST', { subscriptionEvent: 'eventPublished', formId: 'form-1', submissionId: 'sub-1' }),
    );

    expect(registerWait.status).toBe(200);
    expect(goldDr.services.multiWebhookWait.register).toHaveBeenCalledWith(waitBody);
    expect(clearWait.status).toBe(200);
    expect(registerChefs.status).toBe(200);
    expect(chefsCallback.status).toBe(200);
  });
});
