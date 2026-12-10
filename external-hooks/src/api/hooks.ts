import type { Server } from 'node:http';
import type { Express } from 'express';
import { CUSTOM_DATABASE_URL, EXTERNAL_UI_PATH, EXTERNAL_UI_ENABLED, N8N_INTERNAL_API_PORT } from '@config';
import { mountAssets } from './bootstrap/assets';
import { buildCustomRepositories } from './bootstrap/custom-repositories';
import { mountCustomApi } from './bootstrap/custom-api';
import { startInternalApi } from './bootstrap/internal-api';
import {
  applyReadOnlyFrontendSettings,
  applyOidcFrontendSettings,
  type FrontendSettings,
} from './bootstrap/frontend-settings';
import { blockN8nEditRoutes } from './bootstrap/readonly-n8n-routes';
import { createReadOnlyEditGuard } from './helpers/readonly-edit-guard';
import { createRateLimitPreExecuteHandler } from './bootstrap/rate-limit-hook';
import { extractCredentialIds, getWorkflowNodes } from './helpers/workflow';
import { buildN8nRuntimeContext, type N8nRepositories } from './bootstrap/n8n-repositories';
import { mountOidc } from './bootstrap/oidc';
import { buildRouteContext } from './bootstrap/route-context';
import { buildApiServices, buildN8nServices } from './bootstrap/services';
import { createN8nWorkflowRunnerService } from './services/n8n-workflow-runner.service';
import { mountUi } from './bootstrap/ui';
import type { IWorkflowBase } from './types/hooks';
import type { UiApiServiceContract } from './types/services';
import { handleErrorResponse } from './utils/errors';
import { createLogger } from './utils/logger';

const log = createLogger('CustomAPIs');

function createHookConfig() {
  let n8nRepositories: N8nRepositories | null = null;
  let uiApiService: UiApiServiceContract | null = null;
  let internalApiServer: Server | undefined;
  // Allows activation so DR-safe workflows can continue running.
  const blockEditsInReadOnlyMode = createReadOnlyEditGuard();

  return {
    n8n: {
      ready: [
        async function (this: Record<string, unknown>, server: { app: Express }) {
          log.info('Initializing Custom Endpoints...');

          if (!CUSTOM_DATABASE_URL) {
            throw new Error('CUSTOM_DATABASE_URL is not set');
          }

          const { app } = server;
          const n8nRuntime = buildN8nRuntimeContext();
          n8nRepositories = n8nRuntime.n8nRepositories;

          const n8nServices = buildN8nServices(n8nRuntime.container);
          const customRepositories = buildCustomRepositories(CUSTOM_DATABASE_URL);
          const workflowRunner = createN8nWorkflowRunnerService(n8nRuntime.container, n8nRuntime.n8nRepositories);
          const services = await buildApiServices(
            n8nRuntime.n8nRepositories,
            customRepositories,
            n8nServices,
            n8nRuntime.globalOwnerRoleSlug,
            workflowRunner,
          );
          uiApiService = services.uiApi;

          const routeContext = buildRouteContext({
            services,
            n8nRepositories: n8nRuntime.n8nRepositories,
            customRepositories,
            globalOwnerRoleSlug: n8nRuntime.globalOwnerRoleSlug,
            globalAdminRoleSlug: n8nRuntime.globalAdminRoleSlug,
          });

          const internalRouter = mountCustomApi(app, routeContext);
          mountUi(app, routeContext, EXTERNAL_UI_PATH, EXTERNAL_UI_ENABLED);
          mountOidc({
            app,
            n8nRepositories: n8nRuntime.n8nRepositories,
            customRepositories,
            authService: n8nServices.authService,
            jwtService: n8nServices.jwtService,
            userService: n8nServices.userService,
            tenantProjectSyncService: services.tenantProjectSync,
            tenantService: services.tenant,
            cstarService: services.cstar,
          });
          mountAssets(app);
          blockN8nEditRoutes(app);

          app.use(handleErrorResponse);
          if (!Number.isInteger(N8N_INTERNAL_API_PORT) || N8N_INTERNAL_API_PORT < 1 || N8N_INTERNAL_API_PORT > 65535) {
            throw new Error('N8N_INTERNAL_API_PORT must be a port number between 1 and 65535');
          }
          internalApiServer = await startInternalApi(internalRouter, N8N_INTERNAL_API_PORT);
          log.info(`Internal API listening on port ${N8N_INTERNAL_API_PORT}`);
          log.info('Custom Routes Active.');
        },
      ],
      stop: [
        async () => {
          const server = internalApiServer;
          if (!server) return;
          internalApiServer = undefined;
          await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        },
      ],
    },
    frontend: {
      /**
       * Modify frontend settings to configure SSO display, and to turn off editor autosave in read-only mode
       */
      settings: [
        async function (frontendSettings: FrontendSettings) {
          applyOidcFrontendSettings(frontendSettings);
          applyReadOnlyFrontendSettings(frontendSettings);
        },
      ],
    },
    credentials: {
      create: [blockEditsInReadOnlyMode],
      update: [blockEditsInReadOnlyMode],
      delete: [blockEditsInReadOnlyMode],
    },
    workflow: {
      create: [blockEditsInReadOnlyMode],
      update: [blockEditsInReadOnlyMode],
      delete: [blockEditsInReadOnlyMode],
      /**
       * Per-project execution rate limiting. Fires once per workflow execution
       * in the enqueueing process (main/webhook for top-level runs) and in the
       * executing process for sub-executions; fails open on infrastructure
       * errors — only RateLimitExceededError aborts the run. See
       * bootstrap/rate-limit-hook.ts for the policy and its tests.
       */
      preExecute: [createRateLimitPreExecuteHandler()],
      afterUpdate: [
        async function (updatedWorkflow: IWorkflowBase) {
          if (!n8nRepositories || !uiApiService) {
            log.warn('Workflow afterUpdate: services not initialized');
            return;
          }

          try {
            const credentialIds = extractCredentialIds(getWorkflowNodes(updatedWorkflow));
            if (!credentialIds.length) return;

            const projectIds = await n8nRepositories.sharedWorkflow.findProjectIds(updatedWorkflow.id);
            if (!projectIds.length) return;

            await Promise.all(
              projectIds.map((projectId) => uiApiService!.ensureCredentialsSharedWithProject(credentialIds, projectId)),
            );
          } catch (error) {
            log.error('Failed to sync credentials after workflow update', {
              workflowId: updatedWorkflow.id,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
      ],
    },
  };
}

/** n8n external-hooks entry: CommonJS export for the hook runtime. */
export = createHookConfig();
