import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../src/api/helpers/ui-oidc-store', () => ({
  getUiCstarTenants: vi.fn(),
  setUiCstarTenants: vi.fn(),
  getUiTenantRoles: vi.fn(),
  setUiTenantRoles: vi.fn(),
  getUiTenantGroups: vi.fn(),
  setUiTenantGroups: vi.fn(),
  getUiOidcAccessTokenByEmail: vi.fn(),
  getUiOidcAccessTokenRecord: vi.fn(),
}));

import { TenantService } from '../../../src/api/services/tenant.service';
import * as store from '../../../src/api/helpers/ui-oidc-store';

describe('TenantService.listTenantsForUser – CSTAR tenant caching', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(store.getUiCstarTenants).mockReset();
    vi.mocked(store.setUiCstarTenants).mockReset();
  });

  it('cache hit returns cached CSTAR tenants plus personal project without calling CSTAR', async () => {
    const cachedTenants = [
      { id: 't1', name: 'Cached Tenant 1' },
      { id: 't2', name: 'Cached Tenant 2' },
    ];
    vi.mocked(store.getUiCstarTenants).mockResolvedValue(cachedTenants);

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn(),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue({ id: 'proj-123' }),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {
        getTenantIdByProjectId: vi.fn().mockResolvedValue('tenant-personal'),
      },
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
      n8nUserId: 'n8n-user-1',
      email: 'user@example.com',
    });

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ id: 't1', name: 'Cached Tenant 1', source: 'cstar' });
    expect(result[1]).toEqual({ id: 't2', name: 'Cached Tenant 2', source: 'cstar' });
    expect(result[2]).toEqual({
      id: 'tenant-personal',
      name: 'My Personal Project',
      source: 'personal',
      projectId: 'proj-123',
    });
    expect(mockCstar.getUserTenantsStrict).not.toHaveBeenCalled();
    expect(store.getUiCstarTenants).toHaveBeenCalledWith('user@example.com');
    expect(store.setUiCstarTenants).not.toHaveBeenCalled();
  });

  it('cache miss calls getUserTenantsStrict and caches result', async () => {
    const cstarTenants = [
      { id: 't1', name: 'Tenant 1' },
      { id: 't2', name: 'Tenant 2' },
    ];
    vi.mocked(store.getUiCstarTenants).mockResolvedValue(null);
    vi.mocked(store.setUiCstarTenants).mockResolvedValue(undefined);

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn().mockResolvedValue(cstarTenants),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue(null),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {},
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
      email: 'user@example.com',
    });

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ id: 't1', name: 'Tenant 1', source: 'cstar' });
    expect(result[1]).toEqual({ id: 't2', name: 'Tenant 2', source: 'cstar' });
    expect(mockCstar.getUserTenantsStrict).toHaveBeenCalledWith({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
    });
    expect(store.getUiCstarTenants).toHaveBeenCalledWith('user@example.com');
    expect(store.setUiCstarTenants).toHaveBeenCalledWith('user@example.com', [
      { id: 't1', name: 'Tenant 1' },
      { id: 't2', name: 'Tenant 2' },
    ]);
  });

  it('cache read failure falls back to CSTAR and still caches result', async () => {
    const cstarTenants = [{ id: 't1', name: 'Tenant 1' }];
    vi.mocked(store.getUiCstarTenants).mockRejectedValue(new Error('redis down'));
    vi.mocked(store.setUiCstarTenants).mockResolvedValue(undefined);

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn().mockResolvedValue(cstarTenants),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue(null),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {},
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
      email: 'user@example.com',
    });

    expect(result).toEqual([{ id: 't1', name: 'Tenant 1', source: 'cstar' }]);
    expect(mockCstar.getUserTenantsStrict).toHaveBeenCalledWith({ ssoUserId: 'sso-1', accessToken: 'token-1' });
    expect(store.setUiCstarTenants).toHaveBeenCalledWith('user@example.com', [{ id: 't1', name: 'Tenant 1' }]);
  });

  it('cache write failure still returns CSTAR tenants', async () => {
    const cstarTenants = [{ id: 't1', name: 'Tenant 1' }];
    vi.mocked(store.getUiCstarTenants).mockResolvedValue(null);
    vi.mocked(store.setUiCstarTenants).mockRejectedValue(new Error('redis down'));

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn().mockResolvedValue(cstarTenants),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue(null),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {},
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
      email: 'user@example.com',
    });

    expect(result).toEqual([{ id: 't1', name: 'Tenant 1', source: 'cstar' }]);
    expect(store.setUiCstarTenants).toHaveBeenCalledTimes(1);
  });

  it('CSTAR failure returns only personal project and does not cache', async () => {
    vi.mocked(store.getUiCstarTenants).mockResolvedValue(null);
    vi.mocked(store.setUiCstarTenants).mockResolvedValue(undefined);

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn().mockRejectedValue(new Error('CSTAR unavailable')),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue({ id: 'proj-123' }),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {
        getTenantIdByProjectId: vi.fn().mockResolvedValue('tenant-personal'),
      },
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
      n8nUserId: 'n8n-user-1',
      email: 'user@example.com',
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'tenant-personal',
      name: 'My Personal Project',
      source: 'personal',
      projectId: 'proj-123',
    });
    expect(mockCstar.getUserTenantsStrict).toHaveBeenCalled();
    expect(store.setUiCstarTenants).not.toHaveBeenCalled();
  });

  it('no email skips cache read and write but still calls CSTAR', async () => {
    const cstarTenants = [{ id: 't1', name: 'Tenant 1' }];

    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn().mockResolvedValue(cstarTenants),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue(null),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {},
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      accessToken: 'token-1',
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ id: 't1', name: 'Tenant 1', source: 'cstar' });
    expect(mockCstar.getUserTenantsStrict).toHaveBeenCalled();
    expect(store.getUiCstarTenants).not.toHaveBeenCalled();
    expect(store.setUiCstarTenants).not.toHaveBeenCalled();
  });

  it('no accessToken skips CSTAR and returns only personal project', async () => {
    const mockCstar: any = {
      isConfigured: () => true,
      getUserTenantsStrict: vi.fn(),
    };
    const mockN8nRepos: any = {
      project: {
        getPersonalProjectForUser: vi.fn().mockResolvedValue({ id: 'proj-123' }),
      },
    };
    const mockCustomRepos: any = {
      tenantProjectRelation: {
        getTenantIdByProjectId: vi.fn().mockResolvedValue('tenant-personal'),
      },
    };

    const tenantService = new TenantService(mockCustomRepos, mockN8nRepos, mockCstar);

    const result = await tenantService.listTenantsForUser({
      ssoUserId: 'sso-1',
      n8nUserId: 'n8n-user-1',
      email: 'user@example.com',
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'tenant-personal',
      name: 'My Personal Project',
      source: 'personal',
      projectId: 'proj-123',
    });
    expect(mockCstar.getUserTenantsStrict).not.toHaveBeenCalled();
    expect(store.getUiCstarTenants).not.toHaveBeenCalled();
    expect(store.setUiCstarTenants).not.toHaveBeenCalled();
  });
});
