import type { Request } from 'express';
import type { TenantProjectRelationRepository } from '../../../db/repository/custom/tenant-project-relation';
import type { UiResolvedSession } from '../../helpers/ui-oidc';
import type { ListTenantsForUserParams, TenantService } from '../../services/tenant.service';
import { X_TENANT_ID_HEADER } from '../../constants/headers';
import { tenantUuidRegex } from '../../constants/regex';
import { AppError } from '../../utils/errors';

/**
 * Extracts and validates the tenant ID from the request header.
 * Returns the raw tenant ID string (UUID).
 */
export function extractTenantId(req: Request): string {
  const tenantId = req.header(X_TENANT_ID_HEADER)?.trim();
  if (!tenantId) {
    throw new AppError(400, `Missing ${X_TENANT_ID_HEADER} header`);
  }
  if (!tenantUuidRegex.test(tenantId)) {
    throw new AppError(400, `Invalid ${X_TENANT_ID_HEADER} (expected UUID)`);
  }
  return tenantId;
}

export type WilTenantScope = {
  tenantId: string;
  projectIds: string[];
};

export function buildListTenantsForUserParams(session: UiResolvedSession): ListTenantsForUserParams {
  // CSTAR expects the IDP user GUID (e.g. idir_user_guid), not the Keycloak sub
  const ssoUserId =
    (session.claims.idir_user_guid as string) || (session.claims.bceid_user_guid as string) || session.subject;

  return {
    ssoUserId,
    accessToken: session.upstreamAccessToken,
    n8nUserId: session.n8nUser?.id,
    email: session.email,
  };
}

/**
 * Resolves the requested tenant only after confirming the signed-in user is a member.
 * Tenant IDs are compared case-insensitively. During a CSTAR outage the tenant list
 * contains only the personal-project tenant, so CSTAR-backed tenants are denied by default.
 */
export async function resolveWilTenantProjectIds(
  req: Request,
  tenantProjectRelationRepository: TenantProjectRelationRepository,
  tenantService: Pick<TenantService, 'listTenantsForUser'>,
): Promise<WilTenantScope> {
  const tenantId = extractTenantId(req);
  const session = (req as unknown as { session?: UiResolvedSession }).session;
  if (!session) {
    throw new AppError(401, 'Unauthorized');
  }

  const tenants = await tenantService.listTenantsForUser(buildListTenantsForUserParams(session));
  const normalized = tenantId.toLowerCase();
  if (!tenants.some((tenant) => tenant.id.toLowerCase() === normalized)) {
    throw new AppError(403, 'You do not have access to this tenant');
  }

  const projectIds = await tenantProjectRelationRepository.getProjectIdsByTenantId(tenantId);
  if (projectIds.length === 0) {
    throw new AppError(403, 'No projects linked to this tenant. Please contact your tenant admin');
  }

  return { tenantId, projectIds };
}
