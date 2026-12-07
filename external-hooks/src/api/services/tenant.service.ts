import type { CustomRepositories } from '../bootstrap/custom-repositories';
import type { N8nRepositories } from '../bootstrap/n8n-repositories';
import type { CstarService } from './cstar.service';
import type { TenantRole, TenantGroup, CachedCstarTenant } from '../helpers/ui-oidc-store';
import { invalidateTenantRoles } from '../helpers/tenant-roles';
import { invalidateTenantGroups } from '../helpers/tenant-groups';
import {
  setUiTenantRoles,
  setUiTenantGroups,
  getUiTenantRoles,
  getUiTenantGroups,
  getUiOidcAccessTokenByEmail,
  getUiOidcAccessTokenRecord,
  getUiCstarTenants,
  setUiCstarTenants,
} from '../helpers/ui-oidc-store';
import { shouldRefreshAccessToken } from '../helpers/ui-auth-token';
import { AppError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const log = createLogger('TenantService');

export type TenantSource = 'cstar' | 'personal';

export type TenantListItem = {
  id: string;
  name: string;
  source: TenantSource;
  projectId?: string;
};

export type ListTenantsForUserParams = {
  ssoUserId: string;
  accessToken?: string;
  n8nUserId?: string;
  email?: string;
};

export class TenantService {
  constructor(
    private readonly customRepositories: CustomRepositories,
    private readonly n8nRepositories: N8nRepositories,
    private readonly cstarService: CstarService,
  ) {}

  /**
   * Returns combined tenant list for the user:
   * 1. CSTAR tenants (from external API, using user's OIDC token)
   * 2. Personal project (from n8n, represented as a pseudo-tenant)
   *
   * CSTAR tenant lookups are cached for 5 minutes to avoid calling CSTAR on every request.
   * Failures are not cached — if CSTAR is unreachable, only the personal project is returned.
   */
  async listTenantsForUser(params: ListTenantsForUserParams): Promise<TenantListItem[]> {
    const { ssoUserId, accessToken, n8nUserId, email } = params;
    const tenants: TenantListItem[] = [];

    if (accessToken && this.cstarService.isConfigured()) {
      const cstarTenants = await this.getCstarTenantsCached({ email, ssoUserId, accessToken });

      for (const ct of cstarTenants) {
        tenants.push({
          id: ct.id,
          name: ct.name,
          source: 'cstar',
        });
      }
    }

    // Add personal project as a pseudo-tenant
    if (n8nUserId) {
      const personalProject = await this.n8nRepositories.project.getPersonalProjectForUser(n8nUserId);
      if (personalProject) {
        const tenantId = await this.customRepositories.tenantProjectRelation.getTenantIdByProjectId(personalProject.id);
        if (tenantId) {
          tenants.push({
            id: tenantId,
            name: 'My Personal Project',
            source: 'personal',
            projectId: personalProject.id,
          });
        }
      }
    }

    return tenants;
  }

  /**
   * Legacy method — returns tenants from DB only.
   * @deprecated Use listTenantsForUser instead.
   */
  async listTenants(): Promise<TenantListItem[]> {
    const tenantIds = await this.customRepositories.tenantProjectRelation.listDistinctTenantIds();
    const source: TenantSource = 'cstar';

    return tenantIds.map((id, index) => ({
      id,
      name: `Tenant ${index + 1}`,
      source,
    }));
  }

  /**
   * Combined tenant roles+groups operation (single cache-aside, single CSTAR batch).
   * On cache hit for both, zero CSTAR calls. On either miss, one fetchAndCache call
   * populates both caches. This avoids duplicated orchestration when ui-api previously
   * called getTenantRolesForSession + getTenantGroupsForSession sequentially (2 Redis
   * GETs each + conditional extra CSTAR if second still missed).
   * Callers that need only one slice can still use the convenience wrappers below,
   * which delegate to this combined operation.
   */
  async getTenantRolesAndGroupsForSession(params: {
    email: string;
    ssoUserId: string;
    accessToken?: string;
    refreshAccessToken?: () => Promise<{ accessToken: string; refreshedToken?: string } | null>;
  }): Promise<{ roles: TenantRole[]; groups: TenantGroup[]; refreshedToken?: string }> {
    if (!this.cstarService.isConfigured()) {
      return { roles: [], groups: [] };
    }

    const [cachedRoles, cachedGroups] = await Promise.all([
      getUiTenantRoles(params.email),
      getUiTenantGroups(params.email),
    ]);
    if (cachedRoles && cachedGroups) {
      return { roles: cachedRoles, groups: cachedGroups };
    }

    const { roles, groups, refreshedToken } = await this.fetchAndCacheRolesAndGroups(params);
    return { roles, groups, refreshedToken };
  }

  /**
   * Resolves tenant roles for a user session (cache-aside pattern).
   * Returns cached value from Redis if available, otherwise fetches from CSTAR.
   * On cache miss, fetches both roles and groups in a single CSTAR call and populates both caches.
   * Preserves single-cache read for single-slice callers; combined callers should use
   * getTenantRolesAndGroupsForSession to avoid sequential GETs.
   */
  async getTenantRolesForSession(params: {
    email: string;
    ssoUserId: string;
    accessToken?: string;
    refreshAccessToken?: () => Promise<{ accessToken: string; refreshedToken?: string } | null>;
  }): Promise<{ roles: TenantRole[]; refreshedToken?: string }> {
    if (!this.cstarService.isConfigured()) {
      return { roles: [] };
    }

    const cached = await getUiTenantRoles(params.email);
    if (cached) {
      return { roles: cached };
    }

    const { roles, refreshedToken } = await this.fetchAndCacheRolesAndGroups(params);
    return { roles, refreshedToken };
  }

  /**
   * Resolves tenant groups for a user session (cache-aside pattern).
   * Returns cached value from Redis if available, otherwise fetches from CSTAR.
   * On cache miss, fetches both roles and groups in a single CSTAR call and populates both caches.
   * Preserves single-cache read for single-slice callers; combined callers should use
   * getTenantRolesAndGroupsForSession to avoid sequential GETs.
   */
  async getTenantGroupsForSession(params: {
    email: string;
    ssoUserId: string;
    accessToken?: string;
    refreshAccessToken?: () => Promise<{ accessToken: string; refreshedToken?: string } | null>;
  }): Promise<{ groups: TenantGroup[]; refreshedToken?: string }> {
    if (!this.cstarService.isConfigured()) {
      return { groups: [] };
    }

    const cached = await getUiTenantGroups(params.email);
    if (cached) {
      return { groups: cached };
    }

    const { groups, refreshedToken } = await this.fetchAndCacheRolesAndGroups(params);
    return { groups, refreshedToken };
  }

  /**
   * Fetches roles and groups from CSTAR in a single pass and stores both in Redis.
   * Called on cache miss from either getTenantRolesForSession or getTenantGroupsForSession.
   */
  private async fetchAndCacheRolesAndGroups(params: {
    email: string;
    ssoUserId: string;
    accessToken?: string;
    refreshAccessToken?: () => Promise<{ accessToken: string; refreshedToken?: string } | null>;
  }): Promise<{ roles: TenantRole[]; groups: TenantGroup[]; refreshedToken?: string }> {
    let token = params.accessToken ?? (await getUiOidcAccessTokenByEmail(params.email));
    if (!token) {
      log.debug('No access token available for tenant roles/groups fetch', { email: params.email });
      return { roles: [], groups: [] };
    }

    let refreshedToken: string | undefined;

    const tokenRecord = await getUiOidcAccessTokenRecord(token);
    if (tokenRecord?.expiresAt && shouldRefreshAccessToken(tokenRecord.expiresAt) && params.refreshAccessToken) {
      const refreshResult = await params.refreshAccessToken();
      if (refreshResult) {
        token = refreshResult.accessToken;
        refreshedToken = refreshResult.refreshedToken;
      } else {
        throw new AppError(401, 'Session expired');
      }
    }

    const { roles, groups } = await this.fetchTenantRolesAndGroupsFromCstar(params.ssoUserId, token);

    // Populate both caches (even if empty, to avoid repeated upstream calls)
    await Promise.all([setUiTenantRoles(params.email, roles), setUiTenantGroups(params.email, groups)]);

    return { roles, groups, refreshedToken };
  }

  /**
   * Pre-warms both tenant roles and tenant groups cache at login time.
   * Uses a single CSTAR call (getUserGroupsWithRoles) per tenant to derive both.
   * Throws on failure — caller is responsible for error handling.
   * Accepts optional pre-fetched tenants to avoid a duplicate CSTAR tenants call
   * when the caller already holds the tenant list (e.g., post-login work reuses
   * the same tenants for sync and pre-warm).
   */
  async prewarmTenantRolesAndGroups(params: {
    email: string;
    ssoUserId: string;
    accessToken: string;
    tenants?: import('../types/cstar').CstarTenant[];
  }): Promise<{ refreshedToken?: string }> {
    if (!this.cstarService.isConfigured()) {
      return {};
    }

    const { roles, groups } = await this.fetchTenantRolesAndGroupsFromCstar(
      params.ssoUserId,
      params.accessToken,
      params.tenants,
    );
    await Promise.all([setUiTenantRoles(params.email, roles), setUiTenantGroups(params.email, groups)]);
    return {};
  }

  /**
   * @deprecated Use prewarmTenantRolesAndGroups instead.
   */
  async prewarmTenantRoles(params: { email: string; ssoUserId: string; accessToken: string }): Promise<void> {
    await this.prewarmTenantRolesAndGroups(params);
  }

  /**
   * Invalidates the cached tenant roles and groups for a user (e.g. on token refresh).
   */
  async invalidateTenantRolesAndGroups(email: string): Promise<void> {
    await Promise.all([invalidateTenantRoles(email), invalidateTenantGroups(email)]);
  }

  /**
   * @deprecated Use invalidateTenantRolesAndGroups instead.
   */
  async invalidateTenantRoles(email: string): Promise<void> {
    return this.invalidateTenantRolesAndGroups(email);
  }

  /**
   * Fetches groups with roles from CSTAR for all tenants and returns both
   * TenantRole[] and TenantGroup[] derived from a single getUserGroupsWithRoles call per tenant.
   */
  private async fetchTenantRolesAndGroupsFromCstar(
    ssoUserId: string,
    accessToken: string,
    preFetchedTenants?: import('../types/cstar').CstarTenant[],
  ): Promise<{ roles: TenantRole[]; groups: TenantGroup[] }> {
    const tenants = preFetchedTenants ?? (await this.cstarService.getUserTenants({ ssoUserId, accessToken }));
    if (tenants.length === 0) {
      return { roles: [], groups: [] };
    }

    const results = await Promise.allSettled(
      tenants.map(async (tenant) => {
        const userGroups = await this.cstarService.getUserGroupsWithRoles({
          tenantId: tenant.id,
          ssoUserId,
          accessToken,
        });

        // Extract unique role names from all groups' sharedServiceRoles
        const roleNameSet = new Set<string>();
        for (const group of userGroups) {
          for (const role of group.sharedServiceRoles) {
            roleNameSet.add(role.name);
          }
        }

        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          roleNames: [...roleNameSet],
          groupNames: userGroups.map((g) => g.name),
        };
      }),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    const rejected = results.filter((r) => r.status === 'rejected');

    if (rejected.length > 0) {
      log.warn('Some tenant roles/groups fetches failed', {
        ssoUserId,
        failedCount: rejected.length,
        totalCount: tenants.length,
      });
    }

    const roles: TenantRole[] = fulfilled.map((f) => ({
      tenantId: f.tenantId,
      tenantName: f.tenantName,
      roles: f.roleNames,
    }));

    const groups: TenantGroup[] = fulfilled.map((f) => ({
      tenantId: f.tenantId,
      tenantName: f.tenantName,
      groups: f.groupNames,
    }));

    return { roles, groups };
  }

  private async fetchTenantRolesFromCstar(ssoUserId: string, accessToken: string): Promise<TenantRole[]> {
    const { roles } = await this.fetchTenantRolesAndGroupsFromCstar(ssoUserId, accessToken);
    return roles;
  }

  private async fetchTenantGroupsFromCstar(ssoUserId: string, accessToken: string): Promise<TenantGroup[]> {
    const { groups } = await this.fetchTenantRolesAndGroupsFromCstar(ssoUserId, accessToken);
    return groups;
  }

  private async getCstarTenantsCached(params: {
    email?: string;
    ssoUserId: string;
    accessToken: string;
  }): Promise<CachedCstarTenant[]> {
    const { email, ssoUserId, accessToken } = params;

    // Cache is best-effort: a Redis read failure falls through to CSTAR rather than failing the request
    if (email) {
      const cached = await getUiCstarTenants(email).catch((err: unknown) => {
        log.warn('Failed to read cached CSTAR tenants; falling back to CSTAR', { ssoUserId, error: String(err) });
        return null;
      });
      if (cached) return cached;
    }

    let mapped: CachedCstarTenant[];
    try {
      const tenants = await this.cstarService.getUserTenantsStrict({ ssoUserId, accessToken });
      mapped = tenants.map((t) => ({ id: t.id, name: t.name }));
    } catch (err) {
      log.warn('CSTAR tenant lookup failed; continuing without CSTAR tenants', { ssoUserId, error: String(err) });
      return [];
    }

    // Never let a cache write turn a successful lookup into a denial
    if (email) {
      await setUiCstarTenants(email, mapped).catch((err: unknown) => {
        log.warn('Failed to cache CSTAR tenants', { ssoUserId, error: String(err) });
      });
    }
    return mapped;
  }
}
