/**
 * Shared mock factories and fixtures for external-hooks unit tests.
 *
 * Provides lightweight Express req/res/next fakes, repository stubs,
 * and domain object builders so individual test files stay focused on
 * behaviour rather than boilerplate.
 */
import { vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

export const VALID_TENANT_ID = 'a1b2c3d4-e5f6-1a2b-8c3d-4e5f6a7b8c9d';
export const VALID_PROJECT_ID = 'proj-001';
export const VALID_WORKFLOW_ID = 'wf-100';
export const VALID_EXECUTION_ID = 'exec-200';
export const VALID_ACTOR_ID = 'actor-42';
export const VALID_ACTION_ID = '7c2e41aa-93d0-4b1e-8d25-3b9d5f0a7c2e';
export const VALID_API_KEY = 'test-api-key-value'; // pragma: allowlist secret
export const VALID_INTERNAL_TOKEN = 'internal-bearer-token'; // pragma: allowlist secret

/* ------------------------------------------------------------------ */
/*  Express fakes                                                      */
/* ------------------------------------------------------------------ */

export interface MockResponse extends Partial<Response> {
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
  locals: Record<string, unknown>;
  header: ReturnType<typeof vi.fn>;
  redirect: ReturnType<typeof vi.fn>;
  end: ReturnType<typeof vi.fn>;
}

export function createMockRequest(overrides: Partial<Request> = {}): Request {
  const req: Partial<Request> = {
    body: {},
    query: {},
    params: {},
    headers: {},
    header: vi.fn((name: string) => {
      const lower = name.toLowerCase();
      const headers = (req as Record<string, unknown>).headers as Record<string, string>;
      for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === lower) return v;
      }
      return undefined;
    }) as unknown as Request['header'],
    ...overrides,
  };
  return req as Request;
}

export function createMockResponse(localsOverrides: Record<string, unknown> = {}): MockResponse {
  const res: MockResponse = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    locals: { ...localsOverrides },
    header: vi.fn(),
    redirect: vi.fn(),
    end: vi.fn(),
  };
  return res;
}

export function createMockNext(): NextFunction & ReturnType<typeof vi.fn> {
  return vi.fn() as NextFunction & ReturnType<typeof vi.fn>;
}

/* ------------------------------------------------------------------ */
/*  Caller / User fixtures                                             */
/* ------------------------------------------------------------------ */

export function makeCaller(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    disabled: false,
    role: { slug: 'global:member', displayName: 'Member' },
    ...overrides,
  };
}

export function makeAdminCaller(roleSlug = 'global:owner') {
  return makeCaller({ role: { slug: roleSlug, displayName: 'Owner' } });
}

/* ------------------------------------------------------------------ */
/*  Domain object builders                                             */
/* ------------------------------------------------------------------ */

const BASE_DATE = new Date('2025-06-01T12:00:00.000Z');

export function makeMessageRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'msg-001',
    title: 'Test message',
    body: 'Hello world',
    actorId: VALID_ACTOR_ID,
    actorType: 'user',
    workflowInstanceId: VALID_EXECUTION_ID,
    workflowId: VALID_WORKFLOW_ID,
    projectId: VALID_PROJECT_ID,
    status: 'active',
    metadata: null,
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    ...overrides,
  };
}

export function makeActionRequestRow(overrides: Record<string, unknown> = {}) {
  return {
    id: VALID_ACTION_ID,
    actionType: 'approval',
    actionTitle: null,
    payload: { key: 'value' },
    callbackUrl: 'https://example.com/callback',
    callbackMethod: 'POST',
    callbackPayloadSpec: null,
    actorId: VALID_ACTOR_ID,
    actorType: 'user',
    workflowInstanceId: VALID_EXECUTION_ID,
    workflowId: VALID_WORKFLOW_ID,
    projectId: VALID_PROJECT_ID,
    status: 'pending',
    priority: 'normal',
    dueDate: null,
    checkIn: null,
    metadata: null,
    claimedBy: null,
    claimedAt: null,
    completedBy: null,
    completedAt: null,
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    ...overrides,
  };
}

export const VALID_TRIGGER_ID = 'trigger-001';

export function makeWorkflowTriggerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: VALID_TRIGGER_ID,
    projectId: VALID_PROJECT_ID,
    triggerType: 'button',
    targetKind: 'n8n-node',
    targetWorkflowId: 'wf1',
    targetNodeId: 'node1',
    metadata: { buttonText: 'Run' },
    allowedActorsType: 'user',
    allowedActors: ['actor@example.com'],
    authEnabled: false,
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    createdBy: 'creator@example.com',
    updatedBy: null,
    ...overrides,
  };
}

/* ------------------------------------------------------------------ */
/*  Repository mocks                                                   */
/* ------------------------------------------------------------------ */

export function createMockMessageRepository() {
  return {
    list: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockResolvedValue(makeMessageRow()),
  };
}

export function createMockActionRequestRepository() {
  return {
    list: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue(makeActionRequestRow()),
    updateStatus: vi.fn().mockResolvedValue(makeActionRequestRow()),
    claim: vi.fn().mockResolvedValue(makeActionRequestRow()),
    unclaim: vi.fn().mockResolvedValue(makeActionRequestRow()),
    startAction: vi.fn().mockResolvedValue(makeActionRequestRow()),
    directUpdate: vi.fn().mockResolvedValue(makeActionRequestRow()),
  };
}

export function createMockTenantProjectRelationRepository() {
  return {
    getProjectIdsByTenantId: vi.fn().mockResolvedValue([VALID_PROJECT_ID]),
    getTenantIdByProjectId: vi.fn().mockResolvedValue(null),
    getRowByTenantId: vi
      .fn()
      .mockResolvedValue({ tenantId: VALID_TENANT_ID, projectId: VALID_PROJECT_ID, projectType: null }),
    insert: vi.fn().mockResolvedValue(undefined),
    insertIgnoreConflict: vi.fn().mockResolvedValue(undefined),
    listDistinctTenantIds: vi.fn().mockResolvedValue([VALID_TENANT_ID]),
    deleteByProjectId: vi.fn().mockResolvedValue(undefined),
    upsertByProjectId: vi.fn().mockResolvedValue(undefined),
    listAll: vi.fn().mockResolvedValue(new Map([[VALID_PROJECT_ID, VALID_TENANT_ID]])),
  };
}

export function createMockWorkflowTriggerRepository() {
  return {
    list: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue(makeWorkflowTriggerRow()),
    update: vi.fn().mockResolvedValue(makeWorkflowTriggerRow()),
    deleteById: vi.fn().mockResolvedValue(null),
    listIdsByProjectIds: vi.fn().mockResolvedValue([]),
  };
}

export function createMockProjectRateLimitRepository() {
  return {
    get: vi.fn().mockResolvedValue(null),
    upsert: vi.fn().mockResolvedValue(undefined),
    listByProjectIds: vi.fn().mockResolvedValue(new Map()),
  };
}

export function createMockProjectRateLimitDefaultRepository() {
  return {
    get: vi.fn().mockResolvedValue(null),
    getAll: vi.fn().mockResolvedValue([]),
    upsertBoth: vi.fn().mockResolvedValue(undefined),
  };
}

export function makeProjectRateLimitDefaultRow(overrides: Record<string, unknown> = {}) {
  return {
    projectKind: 'team',
    weeklyRateLimit: null,
    yearlyRateLimit: null,
    updatedBy: null,
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    ...overrides,
  };
}

export function createMockProjectExecutionUsageRepository() {
  return {
    getCounts: vi.fn().mockResolvedValue({ weeklyCount: 0, yearlyCount: 0 }),
    increment: vi.fn().mockResolvedValue(undefined),
    listCountsByProjectIds: vi.fn().mockResolvedValue(new Map()),
  };
}

export function createMockWorkflowExecutionUsageRepository() {
  return {
    increment: vi.fn().mockResolvedValue(undefined),
    listCountsByWorkflowIds: vi.fn().mockResolvedValue(new Map()),
  };
}

export const VALID_TOPUP_ID = 'c2a9e7b4-3d51-4f8a-9b2c-7e6d5f4a3b21';

export function makeProjectTopupRow(overrides: Record<string, unknown> = {}) {
  return {
    id: VALID_TOPUP_ID,
    projectId: VALID_PROJECT_ID,
    periodKey: '2026-W44',
    amount: 2000,
    adminComment: 'Extra runs for the quarterly batch',
    createdBy: 'test@example.com',
    createdAt: BASE_DATE,
    ...overrides,
  };
}

export function createMockProjectTopupRepository() {
  return {
    list: vi.fn().mockResolvedValue({ rows: [], totalItems: 0 }),
    getById: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(async (params: Record<string, unknown>) => makeProjectTopupRow(params)),
    deleteById: vi.fn().mockResolvedValue(true),
    sumByProjectIds: vi.fn().mockResolvedValue(new Map()),
    sumByProjectIdsInWeeklyKeys: vi.fn().mockResolvedValue(new Map()),
  };
}

export function createMockRateLimitNotificationRepository() {
  return {
    /** Default: every claim wins (no prior notification). */
    claim: vi.fn().mockResolvedValue(true),
    pruneOlderThan: vi.fn().mockResolvedValue(0),
  };
}

/* ------------------------------------------------------------------ */
/*  n8n repository mocks                                               */
/* ------------------------------------------------------------------ */

export function createMockN8nRepositories() {
  const defaultProject = {
    id: VALID_PROJECT_ID,
    name: 'Default project',
    type: 'personal',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    icon: null,
    description: null,
    creatorId: 'user-123',
  };
  const metadata = {
    SharedWorkflow: {
      tableName: 'shared_workflow',
      columns: [
        { propertyName: 'workflowId', databaseName: 'workflow_id' },
        { propertyName: 'projectId', databaseName: 'project_id' },
      ],
    },
    Workflow: {
      tableName: 'workflow_entity',
      columns: [
        { propertyName: 'id', databaseName: 'id' },
        { propertyName: 'name', databaseName: 'name' },
      ],
    },
    ProjectRelation: {
      tableName: 'project_relation',
      columns: [
        { propertyName: 'projectId', databaseName: 'project_id' },
        { propertyName: 'userId', databaseName: 'user_id' },
      ],
    },
    User: {
      tableName: 'user',
      columns: [
        { propertyName: 'id', databaseName: 'id' },
        { propertyName: 'email', databaseName: 'email' },
        { propertyName: 'firstName', databaseName: 'firstName' },
        { propertyName: 'lastName', databaseName: 'lastName' },
        { propertyName: 'disabled', databaseName: 'disabled' },
        { propertyName: 'roleSlug', databaseName: 'roleSlug' },
      ],
    },
  } as const;

  const makeManager = () => ({
    query: vi.fn().mockResolvedValue([]),
    transaction: vi.fn(async (callback: (em: any) => Promise<unknown>) => {
      const em = {
        create: vi.fn((_entityName, payload) => payload),
        save: vi.fn(async (value) => value),
      };
      return await callback(em);
    }),
    connection: {
      getMetadata: vi.fn((entityName: keyof typeof metadata) => metadata[entityName]),
    },
  });

  const user = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    metadata: metadata.User,
    manager: makeManager(),
  };

  return {
    user,
    // n8n 3 person-scoped repository. Delegates to the user mock above so
    // existing tests that stub `user.findOne` keep driving findByEmail.
    person: {
      findByEmail: vi.fn(async (email: string) => await user.findOne({ where: { email } })),
      findByEmailWithRole: vi.fn(
        async (email: string) => await user.findOne({ where: { email }, relations: ['role'] }),
      ),
      createPersonWithProject: vi.fn(async (data: any) => ({
        user: { id: 'person-1', email: data.email, role: data.role },
        project: { id: 'project-1' },
      })),
    },
    apiKey: {
      findOne: vi.fn().mockResolvedValue(null),
      metadata: { tableName: 'user_api_keys', columns: [] },
      manager: makeManager(),
    },
    project: {
      findOneBy: vi.fn().mockImplementation(async ({ id }) => (id === VALID_PROJECT_ID ? defaultProject : null)),
      getPersonalProjectForUser: vi.fn().mockResolvedValue(defaultProject),
      getPersonalProjectForUserOrFail: vi.fn().mockResolvedValue(defaultProject),
    },
    projectRelation: (() => {
      const findProjectRoleMock = vi.fn().mockResolvedValue(null);
      return {
        findProjectRole: findProjectRoleMock,
        find: vi.fn().mockImplementation(async () => {
          const role = await findProjectRoleMock();
          return role ? [{ role }] : [];
        }),
        findAllByUser: vi.fn().mockResolvedValue([{ projectId: VALID_PROJECT_ID }]),
        countMembersByProjectIds: vi.fn().mockResolvedValue(new Map()),
        listUserEmailsByProjectIds: vi.fn().mockResolvedValue([]),
        listMemberEmailsByProjectIdsAndRoles: vi.fn().mockResolvedValue(new Map()),
        metadata: metadata.ProjectRelation,
        manager: makeManager(),
      };
    })(),
    workflow: { findOneBy: vi.fn(), metadata: metadata.Workflow },
    credential: { findOneBy: vi.fn() },
    sharedWorkflow: {
      findProjectIds: vi.fn().mockResolvedValue([VALID_PROJECT_ID]),
      countByProjectIds: vi.fn().mockResolvedValue(new Map()),
      findWorkflowRowsByProjectIds: vi.fn().mockResolvedValue([]),
      findRowsByWorkflowId: vi
        .fn()
        .mockResolvedValue([
          { workflowId: VALID_WORKFLOW_ID, workflowName: 'Test workflow', projectId: VALID_PROJECT_ID },
        ]),
      create: vi.fn((_value) => _value),
      save: vi.fn(async (value) => value),
      delete: vi.fn(async () => undefined),
      metadata: metadata.SharedWorkflow,
      manager: makeManager(),
    },
    sharedCredential: {
      create: vi.fn((_value) => _value),
      save: vi.fn(async (value) => value),
      manager: makeManager(),
    },
    withTransaction: vi.fn(async (_manager: any, _context: any, handler: (em: any) => Promise<unknown>) => {
      const em = {
        create: vi.fn((_entityName: string, payload: Record<string, unknown>) => payload),
        save: vi.fn(async (value: unknown) => value),
        delete: vi.fn(async () => undefined),
        query: vi.fn().mockResolvedValue([]),
      };
      return await handler(em);
    }),
    execution: (() => {
      const findSingleExecution = vi.fn().mockResolvedValue({ workflowId: VALID_WORKFLOW_ID });
      return {
        findSingleExecution,
        loadMetadataOrNull: vi.fn().mockImplementation(async (id: string) => {
          try {
            const execution = await findSingleExecution(id, {
              includeData: false,
              unflattenData: false,
            });
            return execution ?? null;
          } catch {
            return null;
          }
        }),
      };
    })(),
  };
}

export function createMockUserRepository() {
  return {
    getUserForApiKey: vi.fn().mockResolvedValue(makeCaller()),
  } as any;
}

/* ------------------------------------------------------------------ */
/*  Repository object mocks                                            */
/* ------------------------------------------------------------------ */

import { UserRepository } from '../../src/db/repository/n8n/user';
import { ProjectRepository } from '../../src/db/repository/n8n/project';
import { ProjectRelationRepository } from '../../src/db/repository/n8n/project-relation';
import { SharedWorkflowRepository } from '../../src/db/repository/n8n/shared-workflow';
import { WorkflowRepository } from '../../src/db/repository/n8n/workflow';
import { CredentialRepository } from '../../src/db/repository/n8n/credential';
import { SharedCredentialRepository } from '../../src/db/repository/n8n/shared-credential';
import { ExecutionRepository } from '../../src/db/repository/n8n/execution';
import type { N8nRepositories } from '../../src/api/bootstrap/n8n-repositories';

export function createMockN8nRepositoryObject(n8nRepos: ReturnType<typeof createMockN8nRepositories>): N8nRepositories {
  return {
    user: new UserRepository(n8nRepos.user as any, n8nRepos.person as any, n8nRepos.apiKey as any),
    project: new ProjectRepository(n8nRepos.project as any),
    projectRelation: new ProjectRelationRepository(n8nRepos.projectRelation as any, n8nRepos.user.metadata),
    workflow: new WorkflowRepository(n8nRepos.workflow as any),
    sharedWorkflow: new SharedWorkflowRepository(n8nRepos.sharedWorkflow as any, n8nRepos.workflow.metadata),
    credential: new CredentialRepository(n8nRepos.credential as any),
    sharedCredential: new SharedCredentialRepository(n8nRepos.sharedCredential as any),
    execution: new ExecutionRepository(n8nRepos.execution as any),
    withTransaction: n8nRepos.withTransaction as any,
    raw: n8nRepos as any,
  };
}

/* ------------------------------------------------------------------ */
/*  Service mocks (using real service classes with mocked repos)       */
/* ------------------------------------------------------------------ */

import { ActionService } from '../../src/api/services/action.service';
import { MessageService } from '../../src/api/services/message.service';

export function createMockActionService(
  actionRequestRepo: ReturnType<typeof createMockActionRequestRepository>,
  n8nRepos: ReturnType<typeof createMockN8nRepositories>,
) {
  return new ActionService(
    { execution: n8nRepos.execution, sharedWorkflow: n8nRepos.sharedWorkflow } as any,
    { actionRequest: actionRequestRepo as any } as any,
  );
}

export function createMockMessageService(
  messageRepo: ReturnType<typeof createMockMessageRepository>,
  n8nRepos: ReturnType<typeof createMockN8nRepositories>,
) {
  return new MessageService(
    { execution: n8nRepos.execution, sharedWorkflow: n8nRepos.sharedWorkflow } as any,
    { message: messageRepo as any } as any,
  );
}

/* ------------------------------------------------------------------ */
/*  Execution / shared-workflow repo factories                         */
/* ------------------------------------------------------------------ */

export function createMockExecutionRepo(overrides: Record<string, unknown> = {}): any {
  const repo: Record<string, unknown> = {
    findSingleExecution: vi.fn().mockResolvedValue({ workflowId: VALID_WORKFLOW_ID }),
    loadMetadataOrNull: vi.fn().mockImplementation(async (id: string) => {
      try {
        const fn = repo.findSingleExecution as (id: string, opts?: unknown) => Promise<unknown>;
        const execution = await fn(id, { includeData: false, unflattenData: false });
        return execution ?? null;
      } catch {
        return null;
      }
    }),
    metadata: { tableName: 'execution_entity', columns: [{ propertyName: 'id', databaseName: 'id' }] },
    manager: { query: vi.fn().mockResolvedValue([]) },
    ...overrides,
  };
  return repo;
}

export function createMockSharedWorkflowRepo(overrides: Record<string, unknown> = {}): any {
  return {
    findProjectIds: vi.fn().mockResolvedValue([VALID_PROJECT_ID]),
    metadata: { tableName: 'shared_workflow', columns: [{ propertyName: 'id', databaseName: 'id' }] },
    manager: { query: vi.fn().mockResolvedValue([]) },
    ...overrides,
  };
}

/* ------------------------------------------------------------------ */
/*  Route context factory                                              */
/* ------------------------------------------------------------------ */

import type { ApiRouteContext } from '../../src/api/types/routes';

export function createMockRouteContext(overrides: Partial<ApiRouteContext> = {}): ApiRouteContext {
  return {
    apiKeyAuthMiddleware: (_req: any, _res: any, next: any) => next(),
    adminAuthMiddleware: (_req: any, _res: any, next: any) => next(),
    internalBearerMiddleware: (_req, _res, next) => next(),
    workflowInteractionTenantMiddleware: (_req: any, _res: any, next: any) => next(),
    n8nRepositories: {} as any,
    customRepositories: {} as any,
    services: {} as any,
    ...overrides,
  };
}
