import { X_TENANT_ID_HEADER } from '../constants/headers';
import { tenantUuidRegex } from '../constants/regex';
import { listProjectIdsAccessibleToUser } from '../services/project-access';
import type { ProjectRepository } from '../../db/repository/n8n/project';
import type { ProjectRelationRepository } from '../../db/repository/n8n/project-relation';
import type { AuthRequest, AuthResponse, ExpressNext } from '../types/auth';
import type { TenantProjectRelationRepository } from '../../db/repository/custom/tenant-project-relation';
import { AppError } from '../utils/errors';
import { createLogger } from '../utils/logger';
import { shortenIdForLog } from '../utils/string';

const log = createLogger('CustomAPIs');

/**
 * Workflow interaction (messages + actions): after API key auth, resolves tenant -> projects from
 * `tenant_project_relation`, intersects with the caller's n8n-accessible projects, and sets
 * `res.locals.chwfAllowedProjectIds` for handlers.
 *
 * The message and action create routes additionally use the internal bearer middleware.
 */
export function createWorkflowInteractionTenantMiddleware(config: {
  n8nRepositories: {
    project: ProjectRepository;
    projectRelation: ProjectRelationRepository;
  };
  customRepositories: {
    tenantProjectRelation: TenantProjectRelationRepository;
  };
}) {
  const { project: projectRepository, projectRelation: projectRelationRepository } = config.n8nRepositories;
  const { tenantProjectRelation: tenantProjectRelationRepository } = config.customRepositories;

  /**
   * Tenant-access branch:
   * tenant projects ∩ caller-accessible n8n projects -> res.locals.chwfAllowedProjectIds.
   */
  const handleTenantScopedAccess = async (res: AuthResponse, next: ExpressNext, tenantId: string, callerId: string) => {
    const tenantProjectIds = await tenantProjectRelationRepository.getProjectIdsByTenantId(tenantId);

    if (tenantProjectIds.length === 0) {
      log.warn('No projects for tenant', { handler: 'workflowInteractionTenant', statusCode: 403 });
      return next(new AppError(403, 'No projects linked to this tenant'));
    }

    const userProjectIds = await listProjectIdsAccessibleToUser(projectRepository, projectRelationRepository, callerId);

    const userSet = new Set(userProjectIds);
    const allowed = tenantProjectIds.filter((id) => userSet.has(id));

    if (allowed.length === 0) {
      log.warn('Intersection empty: tenant has projects but caller cannot access any', {
        handler: 'workflowInteractionTenant',
        statusCode: 403,
      });
      return next(new AppError(403, 'User has no access to any project for this tenant'));
    }

    res.locals.chwfTenantId = tenantId;
    res.locals.chwfAllowedProjectIds = allowed;
    next();
  };

  return async (req: AuthRequest, res: AuthResponse, next: ExpressNext) => {
    const tenantId = req.header(X_TENANT_ID_HEADER)?.trim();
    if (!tenantId) {
      log.warn('Missing tenant ID header', {
        handler: 'workflowInteractionTenant',
        statusCode: 400,
        expectedHeader: X_TENANT_ID_HEADER,
      });
      return next(new AppError(400, `Missing ${X_TENANT_ID_HEADER} header`));
    }
    if (!tenantUuidRegex.test(tenantId)) {
      log.warn('Invalid tenant UUID', {
        handler: 'messageTenant',
        statusCode: 400,
        tenantIdPreview: shortenIdForLog(tenantId),
      });
      return next(new AppError(400, `Invalid ${X_TENANT_ID_HEADER} (expected UUID)`));
    }

    if (!res.locals.caller?.id) {
      return next(new AppError(401, 'Unauthorized'));
    }

    try {
      await handleTenantScopedAccess(res, next, tenantId, res.locals.caller.id);
    } catch (error) {
      log.error('Workflow interaction tenant error', {
        handler: 'workflowInteractionTenant',
        statusCode: 500,
        error: (error as Error).message,
        stack: (error as Error).stack,
      });
      return next(error instanceof AppError ? error : new AppError(500, 'Internal Server Error'));
    }
  };
}
