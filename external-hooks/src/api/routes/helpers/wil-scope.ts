import type { Request } from 'express';
import type { TenantProjectRelationRepository } from '../../../db/repository/custom/tenant-project-relation';
import type { UiResolvedSession } from '../../helpers/ui-oidc';
import type { TenantService } from '../../services/tenant.service';
import type { ActorMatchers } from '../../types/actor-matchers';
import { resolveWilTenantProjectIds } from './wil-tenant';
import { resolveActorMatchers } from './wil-actor';

export type WilRequestScope = {
  tenantId: string;
  allowedProjectIds: string[];
  actorMatchers: ActorMatchers;
  session: UiResolvedSession;
};

/**
 * Everything a WIL UI route needs to scope a query: the verified `X-TENANT-ID` tenant,
 * its project IDs, the signed-in session and the caller's actor matchers in that tenant.
 * Throws the same 400/401/403 `AppError`s as `resolveWilTenantProjectIds`.
 */
export async function resolveWilRequestScope(
  req: Request,
  tenantProjectRelationRepository: TenantProjectRelationRepository,
  tenantService: Pick<TenantService, 'listTenantsForUser'>,
): Promise<WilRequestScope> {
  const { tenantId, projectIds } = await resolveWilTenantProjectIds(
    req,
    tenantProjectRelationRepository,
    tenantService,
  );
  const session = (req as unknown as { session: UiResolvedSession }).session;
  return { tenantId, allowedProjectIds: projectIds, actorMatchers: resolveActorMatchers(session, tenantId), session };
}
