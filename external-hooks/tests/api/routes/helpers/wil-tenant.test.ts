/**
 * Unit tests for `src/api/routes/helpers/wil-tenant.ts`.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import {
  buildListTenantsForUserParams,
  resolveWilTenantProjectIds,
} from '../../../../src/api/routes/helpers/wil-tenant';
import { createMockRequest } from '../../../helpers/mocks';
import { AppError } from '../../../../src/api/utils/errors';
import type { UiResolvedSession } from '../../../../src/api/helpers/ui-oidc';
import type { TenantListItem, TenantService } from '../../../../src/api/services/tenant.service';

const VALID_UUID = 'a1b2c3d4-e5f6-1a2b-8c3d-4e5f6a7b8c9d';
const OTHER_UUID = 'b1b2c3d4-e5f6-1a2b-8c3d-4e5f6a7b8c9d';
const PERSONAL_UUID = 'c1b2c3d4-e5f6-1a2b-8c3d-4e5f6a7b8c9d';

function makeTenantRepo(projectIds: string[] = ['proj-1']) {
  return {
    getProjectIdsByTenantId: vi.fn().mockResolvedValue(projectIds),
  };
}

function makeTenantService(tenants: TenantListItem[]): Pick<TenantService, 'listTenantsForUser'> {
  return {
    listTenantsForUser: vi.fn().mockResolvedValue(tenants),
  };
}

function makeSession(claims: Record<string, unknown> = { idir_user_guid: 'guid-1' }): UiResolvedSession {
  return {
    subject: 'sub-1',
    email: 'u@example.com',
    claims,
    n8nUser: { id: 'n8n-1', email: 'u@example.com', disabled: false, role: null },
    upstreamAccessToken: 'tok', // pragma: allowlist secret
  } as unknown as UiResolvedSession;
}

function makeRequest(tenantId?: string): Request {
  const req = createMockRequest({
    headers: tenantId ? { 'x-tenant-id': tenantId } : {},
  });
  (req as any).session = makeSession();
  return req;
}

describe('resolveWilTenantProjectIds', () => {
  it('resolves a CSTAR tenant membership and passes session identity to the tenant service', async () => {
    const repo = makeTenantRepo(['proj-a', 'proj-b']);
    const tenantService = makeTenantService([{ id: VALID_UUID, name: 'CSTAR tenant', source: 'cstar' }]);
    const req = makeRequest(VALID_UUID);

    const result = await resolveWilTenantProjectIds(req, repo as any, tenantService);

    expect(result).toEqual({ tenantId: VALID_UUID, projectIds: ['proj-a', 'proj-b'] });
    expect(tenantService.listTenantsForUser).toHaveBeenCalledWith({
      ssoUserId: 'guid-1',
      accessToken: 'tok',
      n8nUserId: 'n8n-1',
      email: 'u@example.com',
    });
    expect(repo.getProjectIdsByTenantId).toHaveBeenCalledWith(VALID_UUID);
  });

  it('returns 403 for a non-member before checking project mappings', async () => {
    const repo = makeTenantRepo(['proj-1']);
    const tenantService = makeTenantService([{ id: OTHER_UUID, name: 'Other tenant', source: 'cstar' }]);
    const req = makeRequest(VALID_UUID);

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(403);
      expect((err as AppError).message).toBe('You do not have access to this tenant');
    }
    expect(repo.getProjectIdsByTenantId).not.toHaveBeenCalled();
  });

  it('resolves the personal-project tenant', async () => {
    const repo = makeTenantRepo(['personal-proj']);
    const tenantService = makeTenantService([
      { id: PERSONAL_UUID, name: 'My Personal Project', source: 'personal', projectId: 'personal-proj' },
    ]);
    const req = makeRequest(PERSONAL_UUID);

    const result = await resolveWilTenantProjectIds(req, repo as any, tenantService);

    expect(result).toEqual({ tenantId: PERSONAL_UUID, projectIds: ['personal-proj'] });
  });

  it('denies CSTAR tenants but allows the personal tenant when CSTAR is unavailable', async () => {
    const cstarRepo = makeTenantRepo(['proj-1']);
    const personalRepo = makeTenantRepo(['personal-proj']);
    const tenantService = makeTenantService([
      { id: PERSONAL_UUID, name: 'My Personal Project', source: 'personal', projectId: 'personal-proj' },
    ]);

    await expect(resolveWilTenantProjectIds(makeRequest(VALID_UUID), cstarRepo as any, tenantService)).rejects.toThrow(
      'You do not have access to this tenant',
    );
    expect(cstarRepo.getProjectIdsByTenantId).not.toHaveBeenCalled();

    const result = await resolveWilTenantProjectIds(makeRequest(PERSONAL_UUID), personalRepo as any, tenantService);
    expect(result).toEqual({ tenantId: PERSONAL_UUID, projectIds: ['personal-proj'] });
  });

  it('compares tenant IDs case-insensitively', async () => {
    const repo = makeTenantRepo(['proj-1']);
    const tenantService = makeTenantService([{ id: VALID_UUID.toLowerCase(), name: 'CSTAR tenant', source: 'cstar' }]);
    const req = makeRequest(VALID_UUID.toUpperCase());

    const result = await resolveWilTenantProjectIds(req, repo as any, tenantService);

    expect(result).toEqual({ tenantId: VALID_UUID.toUpperCase(), projectIds: ['proj-1'] });
  });

  it('returns 401 when the request has no session', async () => {
    const repo = makeTenantRepo();
    const tenantService = makeTenantService([{ id: VALID_UUID, name: 'CSTAR tenant', source: 'cstar' }]);
    const req = createMockRequest({ headers: { 'x-tenant-id': VALID_UUID } });

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(401);
      expect((err as AppError).message).toBe('Unauthorized');
    }
    expect(tenantService.listTenantsForUser).not.toHaveBeenCalled();
    expect(repo.getProjectIdsByTenantId).not.toHaveBeenCalled();
  });

  it('throws 400 when x-tenant-id header is missing', async () => {
    const repo = makeTenantRepo();
    const tenantService = makeTenantService([]);
    const req = createMockRequest({ headers: {} });
    (req as any).session = makeSession();

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(400);
      expect((err as AppError).message).toContain('Missing');
    }
  });

  it('throws 400 when x-tenant-id is empty string', async () => {
    const repo = makeTenantRepo();
    const tenantService = makeTenantService([]);
    const req = makeRequest('   ');

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(400);
    }
  });

  it('throws 400 when x-tenant-id is not a valid UUID', async () => {
    const repo = makeTenantRepo();
    const tenantService = makeTenantService([]);
    const req = makeRequest('not-a-uuid');

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(400);
      expect((err as AppError).message).toContain('Invalid');
    }
  });

  it('throws 403 when no projects are linked to the tenant', async () => {
    const repo = makeTenantRepo([]);
    const tenantService = makeTenantService([{ id: VALID_UUID, name: 'CSTAR tenant', source: 'cstar' }]);
    const req = makeRequest(VALID_UUID);

    await expect(resolveWilTenantProjectIds(req, repo as any, tenantService)).rejects.toThrow(AppError);
    try {
      await resolveWilTenantProjectIds(req, repo as any, tenantService);
    } catch (err) {
      expect((err as AppError).statusCode).toBe(403);
      expect((err as AppError).message).toContain('No projects');
    }
  });

  it('trims whitespace from the tenant id header', async () => {
    const repo = makeTenantRepo(['proj-1']);
    const tenantService = makeTenantService([{ id: VALID_UUID, name: 'CSTAR tenant', source: 'cstar' }]);
    const req = makeRequest(`  ${VALID_UUID}  `);

    const result = await resolveWilTenantProjectIds(req, repo as any, tenantService);

    expect(result).toEqual({ tenantId: VALID_UUID, projectIds: ['proj-1'] });
    expect(repo.getProjectIdsByTenantId).toHaveBeenCalledWith(VALID_UUID);
  });
});

describe('buildListTenantsForUserParams', () => {
  it('falls back to bceid_user_guid then subject', () => {
    expect(buildListTenantsForUserParams(makeSession({ bceid_user_guid: 'bceid-guid-1' }))).toMatchObject({
      ssoUserId: 'bceid-guid-1',
    });
    expect(buildListTenantsForUserParams(makeSession({}))).toMatchObject({
      ssoUserId: 'sub-1',
    });
  });
});
