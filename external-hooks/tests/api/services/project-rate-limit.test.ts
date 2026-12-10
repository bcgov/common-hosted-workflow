import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  MAX_RUN_REQUEST_HORIZON_WEEKS,
  MAX_TOPUP_HORIZON_WEEKS,
  ProjectRateLimitService,
  RateLimitExceededError,
} from '../../../src/api/services/project-rate-limit.service';
import { AppError } from '../../../src/api/utils/errors';
import {
  getCurrentPeriodKeys,
  getWeeklyPeriodKey,
  listUpcomingWeeklyPeriodKeys,
} from '../../../src/api/helpers/period';
import type { ProjectRateLimit } from '../../../src/db/schema/project-rate-limit';
import { UserRepository } from '../../../src/db/repository/n8n/user';
import {
  VALID_PROJECT_ID,
  VALID_TOPUP_ID,
  VALID_WORKFLOW_ID,
  createMockN8nRepositories,
  createMockProjectExecutionUsageRepository,
  createMockProjectRateLimitDefaultRepository,
  createMockProjectRateLimitRepository,
  createMockProjectTopupRepository,
  createMockWorkflowExecutionUsageRepository,
  makeProjectRateLimitDefaultRow,
  makeProjectTopupRow,
} from '../../helpers/mocks';

/** Captures the rejection reason; fails the test when the promise resolves. */
async function captureRejection(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('Expected the call to reject');
    },
    (error: unknown) => error,
  );
}

function makeConfigRow(overrides: Partial<ProjectRateLimit> = {}): ProjectRateLimit {
  return {
    projectId: VALID_PROJECT_ID,
    // Existing tests exercise custom mode (own values enforced); default-mode
    // tests override this to true.
    usesDefaultLimits: false,
    weeklyRateLimit: null,
    yearlyRateLimit: null,
    lastAdminComment: null,
    stopBehavior: 'hard_stop',
    updatedBy: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('ProjectRateLimitService', () => {
  let n8nRepos: ReturnType<typeof createMockN8nRepositories>;
  let rateLimitRepo: ReturnType<typeof createMockProjectRateLimitRepository>;
  let defaultsRepo: ReturnType<typeof createMockProjectRateLimitDefaultRepository>;
  let usageRepo: ReturnType<typeof createMockProjectExecutionUsageRepository>;
  let workflowUsageRepo: ReturnType<typeof createMockWorkflowExecutionUsageRepository>;
  let topupRepo: ReturnType<typeof createMockProjectTopupRepository>;
  let service: ProjectRateLimitService;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let periodKeys: { weekly: string; yearly: string };

  beforeEach(() => {
    n8nRepos = createMockN8nRepositories();
    rateLimitRepo = createMockProjectRateLimitRepository();
    defaultsRepo = createMockProjectRateLimitDefaultRepository();
    usageRepo = createMockProjectExecutionUsageRepository();
    workflowUsageRepo = createMockWorkflowExecutionUsageRepository();
    topupRepo = createMockProjectTopupRepository();
    // The real user repository is wrapped around the raw mock so enrichment
    // exercises the metadata-driven display-name lookup.
    service = new ProjectRateLimitService(
      {
        ...n8nRepos,
        user: new UserRepository(n8nRepos.user as any, n8nRepos.person as any, n8nRepos.apiKey as any),
      } as any,
      {
        projectRateLimit: rateLimitRepo,
        projectRateLimitDefault: defaultsRepo,
        projectExecutionUsage: usageRepo,
        workflowExecutionUsage: workflowUsageRepo,
        projectTopup: topupRepo,
      } as any,
    );
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    periodKeys = getCurrentPeriodKeys();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('enforceExecution', () => {
    describe('exempt modes', () => {
      it.each(['manual', 'internal', 'evaluation', 'eval_manual'])(
        'allows %s runs without any repository access',
        async (mode) => {
          await expect(
            service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode, countUsage: true }),
          ).resolves.toBeUndefined();

          expect(n8nRepos.sharedWorkflow.findProjectIds).not.toHaveBeenCalled();
          expect(rateLimitRepo.get).not.toHaveBeenCalled();
          expect(usageRepo.getCounts).not.toHaveBeenCalled();
          expect(usageRepo.increment).not.toHaveBeenCalled();
          expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
          expect(n8nRepos.sharedWorkflow.countByProjectIds).not.toHaveBeenCalled();
        },
      );
    });

    it('allows orphan workflows without counting usage', async () => {
      n8nRepos.sharedWorkflow.findProjectIds.mockResolvedValue([]);

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(n8nRepos.sharedWorkflow.findProjectIds).toHaveBeenCalledWith(VALID_WORKFLOW_ID);
      expect(rateLimitRepo.get).not.toHaveBeenCalled();
      expect(usageRepo.getCounts).not.toHaveBeenCalled();
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('rate limits against the first project when a workflow is shared with several', async () => {
      n8nRepos.sharedWorkflow.findProjectIds.mockResolvedValue(['proj-001', 'proj-999']);
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 10, yearlyCount: 0 });

      const error = (await captureRejection(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      )) as RateLimitExceededError;

      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(rateLimitRepo.get).toHaveBeenCalledTimes(1);
      expect(rateLimitRepo.get).toHaveBeenCalledWith('proj-001');
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('multiple projects'));
    });

    it('allows unconfigured projects and counts both periods', async () => {
      rateLimitRepo.get.mockResolvedValue(null);

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(usageRepo.getCounts).toHaveBeenCalledWith(VALID_PROJECT_ID, periodKeys.weekly, periodKeys.yearly);
      expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(1, VALID_PROJECT_ID, 'weekly', periodKeys.weekly);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(2, VALID_PROJECT_ID, 'yearly', periodKeys.yearly);
      expect(workflowUsageRepo.increment).toHaveBeenCalledTimes(2);
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        1,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'weekly',
        periodKeys.weekly,
      );
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        2,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'yearly',
        periodKeys.yearly,
      );
    });

    it('allows executions under the configured limits and counts both periods', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 100, yearlyRateLimit: 1000 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5, yearlyCount: 50 });

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'webhook', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(1, VALID_PROJECT_ID, 'weekly', periodKeys.weekly);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(2, VALID_PROJECT_ID, 'yearly', periodKeys.yearly);
      expect(workflowUsageRepo.increment).toHaveBeenCalledTimes(2);
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        1,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'weekly',
        periodKeys.weekly,
      );
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        2,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'yearly',
        periodKeys.yearly,
      );
    });

    it('rejects with RateLimitExceededError when the weekly limit is reached (hard stop, no increments)', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10, yearlyRateLimit: 1000 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 10, yearlyCount: 50 });

      const error = (await captureRejection(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      )) as RateLimitExceededError;

      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(error.message).toContain(VALID_PROJECT_ID);
      expect(error.message).toContain('Weekly');
      expect(error.message).toContain('limit 10');
      expect(error.message).toContain('used 10');
      expect(error.message).toContain(periodKeys.weekly);
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('rejects with RateLimitExceededError when the yearly limit is exceeded (hard stop, no increments)', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 100, yearlyRateLimit: 100 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5, yearlyCount: 150 });

      const error = (await captureRejection(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      )) as RateLimitExceededError;

      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(error.message).toContain(VALID_PROJECT_ID);
      expect(error.message).toContain('Yearly');
      expect(error.message).toContain('limit 100');
      expect(error.message).toContain('used 150');
      expect(error.message).toContain(periodKeys.yearly);
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('allows over-limit executions with soft stop, counting usage and warning', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10, stopBehavior: 'soft_stop' }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 12, yearlyCount: 0 });

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Soft stop configured — execution continues'));
      expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(1, VALID_PROJECT_ID, 'weekly', periodKeys.weekly);
      expect(usageRepo.increment).toHaveBeenNthCalledWith(2, VALID_PROJECT_ID, 'yearly', periodKeys.yearly);
      expect(workflowUsageRepo.increment).toHaveBeenCalledTimes(2);
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        1,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'weekly',
        periodKeys.weekly,
      );
      expect(workflowUsageRepo.increment).toHaveBeenNthCalledWith(
        2,
        VALID_PROJECT_ID,
        VALID_WORKFLOW_ID,
        'yearly',
        periodKeys.yearly,
      );
    });

    it('rejects over-limit executions without counting when countUsage is false (check-only)', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 12, yearlyCount: 0 });

      const error = (await captureRejection(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: false }),
      )) as RateLimitExceededError;

      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('allows under-limit executions without counting when countUsage is false', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 100, yearlyRateLimit: 1000 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5, yearlyCount: 50 });

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: false }),
      ).resolves.toBeUndefined();

      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('fails open when the config repository rejects', async () => {
      rateLimitRepo.get.mockRejectedValue(new Error('custom DB unreachable'));

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('failing open'));
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(VALID_WORKFLOW_ID));
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('fails open when the workflow usage repository rejects after project counts', async () => {
      workflowUsageRepo.increment.mockRejectedValue(new Error('workflow usage table unavailable'));

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('failing open'));
      expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      expect(workflowUsageRepo.increment).toHaveBeenCalledTimes(1);
    });

    it('adds the current-week top-up sum to the effective weekly limit', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 11, yearlyCount: 0 });
      topupRepo.sumByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 2]]));

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(topupRepo.sumByProjectIds).toHaveBeenCalledTimes(1);
      expect(topupRepo.sumByProjectIds).toHaveBeenCalledWith([VALID_PROJECT_ID], periodKeys.weekly);
      expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      expect(workflowUsageRepo.increment).toHaveBeenCalledTimes(2);
    });

    it('reports the top-up-adjusted limit in a weekly breach message', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10, yearlyRateLimit: 1000 }));
      usageRepo.getCounts.mockResolvedValue({ weeklyCount: 12, yearlyCount: 50 });
      topupRepo.sumByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 2]]));

      const error = (await captureRejection(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      )) as RateLimitExceededError;

      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(error.message).toContain('limit 12 (base 10 + 2 top-up)');
      expect(error.message).toContain('used 12');
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    it('does not query top-ups when no weekly limit is configured', async () => {
      rateLimitRepo.get.mockResolvedValue(null);

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(topupRepo.sumByProjectIds).not.toHaveBeenCalled();
      expect(topupRepo.sumByProjectIdsInWeeklyKeys).not.toHaveBeenCalled();
    });

    describe('yearly top-up aggregation', () => {
      it('adds the sum of in-year weekly top-ups to the effective yearly limit', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 100000, yearlyRateLimit: 1000 }));
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 1500 });
        // Two weekly top-ups of 400 + 600 for weeks inside the current year.
        topupRepo.sumByProjectIdsInWeeklyKeys.mockResolvedValue(new Map([[VALID_PROJECT_ID, 1000]]));

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(topupRepo.sumByProjectIdsInWeeklyKeys).toHaveBeenCalledWith(
          [VALID_PROJECT_ID],
          expect.arrayContaining([periodKeys.weekly]),
        );
        expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      });

      it('rejects on a yearly breach and reports the aggregated top-up in the message', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 100000, yearlyRateLimit: 1000 }));
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 2000 });
        topupRepo.sumByProjectIdsInWeeklyKeys.mockResolvedValue(new Map([[VALID_PROJECT_ID, 1000]]));

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error).toBeInstanceOf(RateLimitExceededError);
        expect(error.message).toContain('Yearly');
        expect(error.message).toContain('limit 2000 (base 1000 + 1000 top-up)');
        expect(usageRepo.increment).not.toHaveBeenCalled();
      });

      it('queries the yearly sum, but not the weekly sum, when only a yearly base is enforced', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: null, yearlyRateLimit: 1000 }));
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 0 });
        topupRepo.sumByProjectIdsInWeeklyKeys.mockResolvedValue(new Map([[VALID_PROJECT_ID, 500]]));

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(topupRepo.sumByProjectIds).not.toHaveBeenCalled();
        expect(topupRepo.sumByProjectIdsInWeeklyKeys).toHaveBeenCalledTimes(1);
      });
    });

    it('fails open when the top-up repository rejects', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10 }));
      topupRepo.sumByProjectIds.mockRejectedValue(new Error('top-up table unavailable'));

      await expect(
        service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
      ).resolves.toBeUndefined();

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('failing open'));
      expect(usageRepo.increment).not.toHaveBeenCalled();
      expect(workflowUsageRepo.increment).not.toHaveBeenCalled();
    });

    describe('scope defaults fallback', () => {
      const TEAM_DEFAULTS = makeProjectRateLimitDefaultRow({
        projectKind: 'team',
        weeklyRateLimit: 5000,
        yearlyRateLimit: 250000,
      });
      const PERSONAL_DEFAULTS = makeProjectRateLimitDefaultRow({
        projectKind: 'personal',
        weeklyRateLimit: 2500,
        yearlyRateLimit: 100000,
      });

      it('rejects on a weekly breach when an unconfigured project falls back to its team default', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'Team project', type: 'team' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5000, yearlyCount: 0 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error).toBeInstanceOf(RateLimitExceededError);
        expect(error.message).toContain('Weekly');
        expect(error.message).toContain('limit 5000');
        expect(defaultsRepo.get).toHaveBeenCalledWith('team');
        expect(usageRepo.increment).not.toHaveBeenCalled();
      });

      it('uses the personal defaults for personal projects', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(PERSONAL_DEFAULTS);
        // The mock n8n project already is a personal project.
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 100000 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error.message).toContain('Yearly');
        expect(error.message).toContain('limit 100000');
        expect(defaultsRepo.get).toHaveBeenCalledWith('personal');
      });

      it('treats unknown project types as team', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'Odd', type: 'something-new' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 0 });

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(defaultsRepo.get).toHaveBeenCalledWith('team');
      });

      it('combines own-config and defaults per period (own weekly wins, yearly falls back)', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10 }));
        defaultsRepo.get.mockResolvedValue(PERSONAL_DEFAULTS);
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5, yearlyCount: 100000 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error.message).toContain('Yearly');
        expect(error.message).toContain('limit 100000');
        // Own weekly limit stays enforced (5 runs under 10): the weekly breach is the default only.
        expect(error.message).not.toContain('Weekly');
      });

      it('keeps uncapped projects uncapped when their scope has no defaults, counting usage', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(null);

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(usageRepo.increment).toHaveBeenCalledTimes(2);
        expect(topupRepo.sumByProjectIds).not.toHaveBeenCalled();
      });

      it('does not consult defaults when the project has both of its own limits', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10, yearlyRateLimit: 1000 }));
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 0, yearlyCount: 0 });

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(n8nRepos.project.findOneBy).not.toHaveBeenCalled();
        expect(defaultsRepo.get).not.toHaveBeenCalled();
      });

      it('adds top-up runs on a default weekly base and mentions them in the breach', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        topupRepo.sumByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 2000]]));
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 7000, yearlyCount: 0 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error.message).toContain('limit 7000 (base 5000 + 2000 top-up)');
      });

      it('applies the project soft-stop behavior to a default-based breach', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ stopBehavior: 'soft_stop' }));
        defaultsRepo.get.mockResolvedValue(PERSONAL_DEFAULTS);
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 2500, yearlyCount: 0 });

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Soft stop configured — execution continues'));
        expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      });

      it('hard-stops a default-based breach when the project has no configuration row', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 6000, yearlyCount: 0 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error).toBeInstanceOf(RateLimitExceededError);
        expect(error.message).toContain('Execution rejected');
      });

      it('degrades to uncapped when the project-kind lookup fails (fail open path)', async () => {
        rateLimitRepo.get.mockResolvedValue(null);
        n8nRepos.project.findOneBy.mockRejectedValue(new Error('n8n db gone'));

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('failing open'));
        expect(usageRepo.increment).not.toHaveBeenCalled();
      });
    });

    describe('default limits mode (usesDefaultLimits)', () => {
      const TEAM_DEFAULTS = makeProjectRateLimitDefaultRow({
        projectKind: 'team',
        weeklyRateLimit: 5000,
        yearlyRateLimit: 250000,
      });

      it('ignores the row’s own values and enforces the scope defaults', async () => {
        // Custom values that would breach immediately are inert in default mode.
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ usesDefaultLimits: true, weeklyRateLimit: 10 }));
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'DEVX', type: 'team' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 20, yearlyCount: 0 });

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(defaultsRepo.get).toHaveBeenCalledWith('team');
        expect(usageRepo.increment).toHaveBeenCalledTimes(2);
      });

      it('rejects on a default breach even though the stored custom values are higher', async () => {
        rateLimitRepo.get.mockResolvedValue(
          makeConfigRow({ usesDefaultLimits: true, weeklyRateLimit: 100000, yearlyRateLimit: 100000 }),
        );
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'DEVX', type: 'team' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 5000, yearlyCount: 0 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error).toBeInstanceOf(RateLimitExceededError);
        expect(error.message).toContain('limit 5000');
      });

      it('hard-stops in default mode even when the row recorded soft stop', async () => {
        rateLimitRepo.get.mockResolvedValue(makeConfigRow({ usesDefaultLimits: true, stopBehavior: 'soft_stop' }));
        defaultsRepo.get.mockResolvedValue(TEAM_DEFAULTS);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'DEVX', type: 'team' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 6000, yearlyCount: 0 });

        const error = (await captureRejection(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        )) as RateLimitExceededError;

        expect(error).toBeInstanceOf(RateLimitExceededError);
        expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('Soft stop configured'));
      });

      it('stays uncapped in default mode when the scope has no defaults, counting usage', async () => {
        rateLimitRepo.get.mockResolvedValue(
          makeConfigRow({ usesDefaultLimits: true, weeklyRateLimit: 10, yearlyRateLimit: 10 }),
        );
        defaultsRepo.get.mockResolvedValue(null);
        n8nRepos.project.findOneBy.mockResolvedValue({ id: VALID_PROJECT_ID, name: 'DEVX', type: 'team' });
        usageRepo.getCounts.mockResolvedValue({ weeklyCount: 50, yearlyCount: 50 });

        await expect(
          service.enforceExecution({ workflowId: VALID_WORKFLOW_ID, mode: 'trigger', countUsage: true }),
        ).resolves.toBeUndefined();

        expect(usageRepo.increment).toHaveBeenCalledTimes(2);
        expect(topupRepo.sumByProjectIds).not.toHaveBeenCalled();
      });
    });
  });

  describe('updateRateLimit', () => {
    const body = {
      usesDefaultLimits: false,
      weeklyRateLimit: 10,
      yearlyRateLimit: 1000,
      lastAdminComment: 'Cap for FY',
      stopBehavior: 'hard_stop' as const,
    };

    it('throws AppError 404 for an unknown project', async () => {
      const error = (await captureRejection(
        service.updateRateLimit('unknown-project', body, 'admin@example.com'),
      )) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(rateLimitRepo.upsert).not.toHaveBeenCalled();
    });

    it('upserts the configuration for a known project and returns the stored row', async () => {
      const stored = makeConfigRow(body);
      rateLimitRepo.get.mockResolvedValue(stored);

      const result = await service.updateRateLimit(VALID_PROJECT_ID, body, 'admin@example.com');

      expect(result).toBe(stored);
      expect(rateLimitRepo.upsert).toHaveBeenCalledWith({
        projectId: VALID_PROJECT_ID,
        ...body,
        updatedBy: 'admin@example.com',
      });
      expect(rateLimitRepo.get).toHaveBeenCalledWith(VALID_PROJECT_ID);
    });

    it('normalizes a default-mode save to the unconfigured shape, keeping the comment', async () => {
      const stored = makeConfigRow({ usesDefaultLimits: true });
      rateLimitRepo.get.mockResolvedValue(stored);

      const result = await service.updateRateLimit(
        VALID_PROJECT_ID,
        {
          usesDefaultLimits: true,
          weeklyRateLimit: 10,
          yearlyRateLimit: 1000,
          lastAdminComment: 'Back to defaults',
          stopBehavior: 'soft_stop',
        },
        'admin@example.com',
      );

      expect(result).toBe(stored);
      expect(rateLimitRepo.upsert).toHaveBeenCalledWith({
        projectId: VALID_PROJECT_ID,
        usesDefaultLimits: true,
        weeklyRateLimit: null,
        yearlyRateLimit: null,
        lastAdminComment: 'Back to defaults',
        stopBehavior: 'hard_stop',
        updatedBy: 'admin@example.com',
      });
    });

    it('marks custom-mode saves with usesDefaultLimits false', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow(body));

      await service.updateRateLimit(VALID_PROJECT_ID, body, 'admin@example.com');

      expect(rateLimitRepo.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ usesDefaultLimits: false, weeklyRateLimit: 10, yearlyRateLimit: 1000 }),
      );
    });

    it('trims surrounding whitespace from the recorded admin email', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow(body));

      await service.updateRateLimit(VALID_PROJECT_ID, body, '  admin@example.com  ');

      expect(rateLimitRepo.upsert).toHaveBeenCalledWith(expect.objectContaining({ updatedBy: 'admin@example.com' }));
    });

    it('stores null when the admin email is empty or whitespace only', async () => {
      rateLimitRepo.get.mockResolvedValue(makeConfigRow(body));

      await service.updateRateLimit(VALID_PROJECT_ID, body, '   ');

      expect(rateLimitRepo.upsert).toHaveBeenCalledWith(expect.objectContaining({ updatedBy: null }));
    });
  });

  describe('rate-limit defaults (per scope)', () => {
    it('returns nulls for scopes without saved defaults rows', async () => {
      defaultsRepo.getAll.mockResolvedValue([]);

      await expect(service.getRateLimitDefaults()).resolves.toEqual({
        team: { weeklyRateLimit: null, yearlyRateLimit: null },
        personal: { weeklyRateLimit: null, yearlyRateLimit: null },
      });
    });

    it('maps saved rows by project kind and returns them', async () => {
      defaultsRepo.getAll.mockResolvedValue([
        makeProjectRateLimitDefaultRow({
          projectKind: 'team',
          weeklyRateLimit: 5000,
          yearlyRateLimit: 250000,
          updatedBy: 'admin@example.com',
        }),
        makeProjectRateLimitDefaultRow({ projectKind: 'personal', weeklyRateLimit: 2500, yearlyRateLimit: null }),
      ]);

      await expect(service.getRateLimitDefaults()).resolves.toEqual({
        team: { weeklyRateLimit: 5000, yearlyRateLimit: 250000 },
        personal: { weeklyRateLimit: 2500, yearlyRateLimit: null },
      });
    });

    it('upserts both scopes with the trimmed acting admin and echoes the saved values', async () => {
      const body = {
        team: { weeklyRateLimit: 5000, yearlyRateLimit: 250000 },
        personal: { weeklyRateLimit: null, yearlyRateLimit: null },
      };

      const result = await service.updateRateLimitDefaults(body, '  admin@example.com  ');

      expect(defaultsRepo.upsertBoth).toHaveBeenCalledWith({
        team: { weeklyRateLimit: 5000, yearlyRateLimit: 250000 },
        personal: { weeklyRateLimit: null, yearlyRateLimit: null },
        updatedBy: 'admin@example.com',
      });
      expect(result).toEqual(body);
    });

    it('stores a blank actor email as null', async () => {
      const body = {
        team: { weeklyRateLimit: null, yearlyRateLimit: null },
        personal: { weeklyRateLimit: null, yearlyRateLimit: null },
      };

      await service.updateRateLimitDefaults(body, '   ');

      expect(defaultsRepo.upsertBoth).toHaveBeenCalledWith({
        team: { weeklyRateLimit: null, yearlyRateLimit: null },
        personal: { weeklyRateLimit: null, yearlyRateLimit: null },
        updatedBy: null,
      });
    });
  });

  describe('enrichProjectsWithRateLimits', () => {
    it('includes target-week top-up sums only for project details across all nine request weeks', async () => {
      const weeks = listUpcomingWeeklyPeriodKeys(9);
      topupRepo.sumByProjectIds.mockImplementation(
        async (_ids: string[], key: string) => new Map([[VALID_PROJECT_ID, key === weeks[1] ? 3_000 : 0]]),
      );
      const projects = [{ projectId: VALID_PROJECT_ID, projectType: 'team' }];
      const detail = await service.enrichProjectsWithRateLimits(projects, true);
      expect(detail[VALID_PROJECT_ID].upcomingWeeklyTopupRuns).toEqual(
        Object.fromEntries(weeks.map((key) => [key, key === weeks[1] ? 3_000 : 0])),
      );
      const list = await service.enrichProjectsWithRateLimits(projects);
      expect(list[VALID_PROJECT_ID]).not.toHaveProperty('upcomingWeeklyTopupRuns');
    });

    it('returns merged enrichment from one batched query per source', async () => {
      const configRow = makeConfigRow({
        weeklyRateLimit: 10,
        yearlyRateLimit: 1000,
        lastAdminComment: 'Cap for FY',
        stopBehavior: 'soft_stop',
      });
      rateLimitRepo.listByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, configRow]]));
      usageRepo.listCountsByProjectIds.mockResolvedValue(
        new Map([[VALID_PROJECT_ID, { weeklyCount: 3, yearlyCount: 30 }]]),
      );
      n8nRepos.sharedWorkflow.countByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 5]]));
      n8nRepos.projectRelation.countMembersByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 2]]));

      const result = await service.enrichProjectsWithRateLimits([
        { projectId: 'proj-001', projectType: 'team' },
        { projectId: 'proj-002', projectType: 'personal' },
      ]);

      expect(rateLimitRepo.listByProjectIds).toHaveBeenCalledTimes(1);
      expect(rateLimitRepo.listByProjectIds).toHaveBeenCalledWith(['proj-001', 'proj-002']);
      expect(usageRepo.listCountsByProjectIds).toHaveBeenCalledTimes(1);
      expect(usageRepo.listCountsByProjectIds).toHaveBeenCalledWith(
        ['proj-001', 'proj-002'],
        periodKeys.weekly,
        periodKeys.yearly,
      );
      expect(n8nRepos.sharedWorkflow.countByProjectIds).toHaveBeenCalledTimes(1);
      expect(n8nRepos.sharedWorkflow.countByProjectIds).toHaveBeenCalledWith(['proj-001', 'proj-002']);
      expect(n8nRepos.projectRelation.countMembersByProjectIds).toHaveBeenCalledTimes(1);
      expect(n8nRepos.projectRelation.countMembersByProjectIds).toHaveBeenCalledWith(['proj-001', 'proj-002']);
      expect(topupRepo.sumByProjectIds).toHaveBeenCalledTimes(1);
      expect(topupRepo.sumByProjectIds).toHaveBeenCalledWith(['proj-001', 'proj-002'], periodKeys.weekly);
      expect(result['proj-001']).toEqual({
        usesDefaultLimits: false,
        weeklyRateLimit: 10,
        yearlyRateLimit: 1000,
        stopBehavior: 'soft_stop',
        lastAdminComment: 'Cap for FY',
        weeklyExecutionCount: 3,
        yearlyExecutionCount: 30,
        weeklyTopupRuns: 0,
        yearlyTopupRuns: 0,
        workflowCount: 5,
        membersCount: 2,
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedByName: null,
      });
      expect(result['proj-002']).toEqual({
        usesDefaultLimits: true,
        weeklyRateLimit: null,
        yearlyRateLimit: null,
        stopBehavior: null,
        lastAdminComment: null,
        weeklyExecutionCount: 0,
        yearlyExecutionCount: 0,
        weeklyTopupRuns: 0,
        yearlyTopupRuns: 0,
        workflowCount: 0,
        membersCount: 0,
        updatedAt: null,
        updatedByName: null,
      });
      expect(n8nRepos.user.manager.query).not.toHaveBeenCalled();
    });

    it('resolves the enforced limits from the scope defaults for default-mode projects', async () => {
      defaultsRepo.getAll.mockResolvedValue([
        makeProjectRateLimitDefaultRow({ projectKind: 'team', weeklyRateLimit: 5000, yearlyRateLimit: 250000 }),
        makeProjectRateLimitDefaultRow({ projectKind: 'personal', weeklyRateLimit: 2500, yearlyRateLimit: 100000 }),
      ]);

      const result = await service.enrichProjectsWithRateLimits([
        { projectId: 'proj-team', projectType: 'team' },
        { projectId: 'proj-personal', projectType: 'personal' },
        { projectId: 'proj-odd', projectType: 'something-new' },
      ]);

      expect(result['proj-team']).toMatchObject({
        usesDefaultLimits: true,
        weeklyRateLimit: 5000,
        yearlyRateLimit: 250000,
        stopBehavior: null,
      });
      expect(result['proj-personal']).toMatchObject({
        usesDefaultLimits: true,
        weeklyRateLimit: 2500,
        yearlyRateLimit: 100000,
      });
      // Unknown types resolve to the team scope, like enforcement does.
      expect(result['proj-odd']).toMatchObject({ weeklyRateLimit: 5000, yearlyRateLimit: 250000 });
    });

    it('falls back per period to the scope defaults for custom rows with unset limits', async () => {
      defaultsRepo.getAll.mockResolvedValue([
        makeProjectRateLimitDefaultRow({ projectKind: 'personal', weeklyRateLimit: 2500, yearlyRateLimit: 100000 }),
      ]);
      rateLimitRepo.listByProjectIds.mockResolvedValue(
        new Map([[VALID_PROJECT_ID, makeConfigRow({ yearlyRateLimit: 1000 })]]),
      );

      const result = await service.enrichProjectsWithRateLimits([
        { projectId: VALID_PROJECT_ID, projectType: 'personal' },
      ]);

      expect(result[VALID_PROJECT_ID]).toMatchObject({
        usesDefaultLimits: false,
        weeklyRateLimit: 2500,
        yearlyRateLimit: 1000,
        stopBehavior: 'hard_stop',
      });
    });

    it('carries the current-week top-up sum into the enrichment', async () => {
      topupRepo.sumByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, 2000]]));

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]?.weeklyTopupRuns).toBe(2000);
    });

    it('carries the current-year top-up sum from the overlapping weekly keys into the enrichment', async () => {
      topupRepo.sumByProjectIdsInWeeklyKeys.mockResolvedValue(new Map([[VALID_PROJECT_ID, 3000]]));

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]?.yearlyTopupRuns).toBe(3000);
      expect(topupRepo.sumByProjectIdsInWeeklyKeys).toHaveBeenCalledWith(
        [VALID_PROJECT_ID],
        expect.arrayContaining([periodKeys.weekly]),
      );
    });

    it('resolves editor display names by email and formats them as F. Last', async () => {
      const configRow = makeConfigRow({
        updatedBy: 'Ada.Lovelace@Example.com',
        updatedAt: new Date('2026-03-05T10:00:00Z'),
      });
      rateLimitRepo.listByProjectIds.mockResolvedValue(new Map([[VALID_PROJECT_ID, configRow]]));
      n8nRepos.user.manager.query.mockResolvedValue([
        { email: 'ada.lovelace@example.com', firstName: 'Ada', lastName: 'Lovelace' },
      ]);

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]).toEqual({
        usesDefaultLimits: false,
        weeklyRateLimit: null,
        yearlyRateLimit: null,
        stopBehavior: 'hard_stop',
        lastAdminComment: null,
        weeklyExecutionCount: 0,
        yearlyExecutionCount: 0,
        weeklyTopupRuns: 0,
        yearlyTopupRuns: 0,
        workflowCount: 0,
        membersCount: 0,
        updatedAt: '2026-03-05T10:00:00.000Z',
        updatedByName: 'A. Lovelace',
      });
      expect(n8nRepos.user.manager.query).toHaveBeenCalledTimes(1);
      expect(n8nRepos.user.manager.query).toHaveBeenCalledWith(expect.any(String), [['ada.lovelace@example.com']]);
    });

    it('falls back to the raw stored email when no n8n user matches it', async () => {
      rateLimitRepo.listByProjectIds.mockResolvedValue(
        new Map([[VALID_PROJECT_ID, makeConfigRow({ updatedBy: 'ghost@example.com' })]]),
      );
      n8nRepos.user.manager.query.mockResolvedValue([]);

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]?.updatedAt).toBe('2026-01-01T00:00:00.000Z');
      expect(result[VALID_PROJECT_ID]?.updatedByName).toBe('ghost@example.com');
    });

    it('degrades only the editor name to null when the user lookup fails', async () => {
      rateLimitRepo.listByProjectIds.mockResolvedValue(
        new Map([[VALID_PROJECT_ID, makeConfigRow({ weeklyRateLimit: 7, updatedBy: 'admin@example.com' })]]),
      );
      n8nRepos.user.manager.query.mockRejectedValue(new Error('user lookup failed'));

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]).toEqual({
        usesDefaultLimits: false,
        weeklyRateLimit: 7,
        yearlyRateLimit: null,
        stopBehavior: 'hard_stop',
        lastAdminComment: null,
        weeklyExecutionCount: 0,
        yearlyExecutionCount: 0,
        weeklyTopupRuns: 0,
        yearlyTopupRuns: 0,
        workflowCount: 0,
        membersCount: 0,
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedByName: null,
      });
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('display names'));
    });

    it('skips the name lookup when no config row records an editor email', async () => {
      rateLimitRepo.listByProjectIds.mockResolvedValue(
        new Map([[VALID_PROJECT_ID, makeConfigRow({ updatedBy: '   ' })]]),
      );

      const result = await service.enrichProjectsWithRateLimits([{ projectId: VALID_PROJECT_ID, projectType: 'team' }]);

      expect(result[VALID_PROJECT_ID]?.updatedByName).toBeNull();
      expect(n8nRepos.user.manager.query).not.toHaveBeenCalled();
    });

    it('returns default enrichment when a source throws so the project list keeps working', async () => {
      rateLimitRepo.listByProjectIds.mockRejectedValue(new Error('custom DB outage'));

      const result = await service.enrichProjectsWithRateLimits([
        { projectId: 'proj-001', projectType: 'team' },
        { projectId: 'proj-002', projectType: 'personal' },
      ]);

      const fallback = {
        usesDefaultLimits: true,
        weeklyRateLimit: null,
        yearlyRateLimit: null,
        stopBehavior: null,
        lastAdminComment: null,
        weeklyExecutionCount: 0,
        yearlyExecutionCount: 0,
        weeklyTopupRuns: 0,
        yearlyTopupRuns: 0,
        workflowCount: 0,
        membersCount: 0,
        updatedAt: null,
        updatedByName: null,
      };
      expect(result['proj-001']).toEqual(fallback);
      expect(result['proj-002']).toEqual(fallback);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('rate-limit data'));
    });

    it('returns an empty record without querying when there are no items', async () => {
      const result = await service.enrichProjectsWithRateLimits([]);

      expect(result).toEqual({});
      expect(rateLimitRepo.listByProjectIds).not.toHaveBeenCalled();
      expect(usageRepo.listCountsByProjectIds).not.toHaveBeenCalled();
      expect(n8nRepos.sharedWorkflow.countByProjectIds).not.toHaveBeenCalled();
    });
  });

  describe('getProjectWorkflowUsage', () => {
    it('throws AppError 404 for an unknown project', async () => {
      const error = (await captureRejection(service.getProjectWorkflowUsage('unknown-project'))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(n8nRepos.sharedWorkflow.findWorkflowRowsByProjectIds).not.toHaveBeenCalled();
      expect(workflowUsageRepo.listCountsByWorkflowIds).not.toHaveBeenCalled();
    });

    it('returns per-workflow current-period usage sorted by workflow name', async () => {
      n8nRepos.sharedWorkflow.findWorkflowRowsByProjectIds.mockResolvedValue([
        { workflowId: 'wf-200', workflowName: 'Zeta workflow', projectId: VALID_PROJECT_ID },
        { workflowId: 'wf-100', workflowName: 'Alpha workflow', projectId: VALID_PROJECT_ID },
      ]);
      workflowUsageRepo.listCountsByWorkflowIds.mockResolvedValue(
        new Map([
          ['wf-100', { weeklyCount: 3, yearlyCount: 30 }],
          ['wf-200', { weeklyCount: 1, yearlyCount: 10 }],
        ]),
      );

      const result = await service.getProjectWorkflowUsage(VALID_PROJECT_ID);

      expect(n8nRepos.sharedWorkflow.findWorkflowRowsByProjectIds).toHaveBeenCalledWith([VALID_PROJECT_ID]);
      expect(workflowUsageRepo.listCountsByWorkflowIds).toHaveBeenCalledWith(
        VALID_PROJECT_ID,
        ['wf-200', 'wf-100'],
        periodKeys.weekly,
        periodKeys.yearly,
      );
      expect(result).toEqual({
        projectId: VALID_PROJECT_ID,
        weeklyPeriodKey: periodKeys.weekly,
        yearlyPeriodKey: periodKeys.yearly,
        workflows: [
          { workflowId: 'wf-100', workflowName: 'Alpha workflow', weeklyCount: 3, yearlyCount: 30 },
          { workflowId: 'wf-200', workflowName: 'Zeta workflow', weeklyCount: 1, yearlyCount: 10 },
        ],
      });
    });

    it('zero-fills workflows without usage and drops usage rows for workflows no longer in the project', async () => {
      n8nRepos.sharedWorkflow.findWorkflowRowsByProjectIds.mockResolvedValue([
        { workflowId: 'wf-100', workflowName: 'Alpha workflow', projectId: VALID_PROJECT_ID },
      ]);
      workflowUsageRepo.listCountsByWorkflowIds.mockResolvedValue(
        new Map([
          ['wf-100', { weeklyCount: 0, yearlyCount: 0 }],
          ['wf-999', { weeklyCount: 99, yearlyCount: 99 }],
        ]),
      );

      const result = await service.getProjectWorkflowUsage(VALID_PROJECT_ID);

      expect(result.workflows).toEqual([
        { workflowId: 'wf-100', workflowName: 'Alpha workflow', weeklyCount: 0, yearlyCount: 0 },
      ]);
    });

    it('returns an empty workflow list when the project has no workflows', async () => {
      n8nRepos.sharedWorkflow.findWorkflowRowsByProjectIds.mockResolvedValue([]);

      const result = await service.getProjectWorkflowUsage(VALID_PROJECT_ID);

      expect(result.workflows).toEqual([]);
      expect(workflowUsageRepo.listCountsByWorkflowIds).toHaveBeenCalledWith(
        VALID_PROJECT_ID,
        [],
        periodKeys.weekly,
        periodKeys.yearly,
      );
    });
  });

  describe('listProjectTopups', () => {
    it('throws AppError 404 for an unknown project', async () => {
      const error = (await captureRejection(service.listProjectTopups('unknown-project', 1, 4))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(topupRepo.list).not.toHaveBeenCalled();
    });

    it('returns stored rows serialized with page metadata', async () => {
      topupRepo.list.mockResolvedValue({ rows: [makeProjectTopupRow()], totalItems: 5 });

      const result = await service.listProjectTopups(VALID_PROJECT_ID, 2, 4);

      expect(topupRepo.list).toHaveBeenCalledWith(VALID_PROJECT_ID, 2, 4);
      expect(result.data).toEqual([
        {
          id: VALID_TOPUP_ID,
          projectId: VALID_PROJECT_ID,
          periodKey: '2026-W44',
          amount: 2000,
          adminComment: 'Extra runs for the quarterly batch',
          createdBy: 'test@example.com',
          createdAt: '2025-06-01T12:00:00.000Z',
        },
      ]);
      expect(result.pagination).toEqual({ page: 2, pageSize: 4, totalItems: 5, totalPages: 2 });
    });

    it('reports at least one total page for a project without top-ups', async () => {
      const result = await service.listProjectTopups(VALID_PROJECT_ID, 1, 4);

      expect(result).toEqual({
        data: [],
        pagination: { page: 1, pageSize: 4, totalItems: 0, totalPages: 1 },
      });
    });
  });

  describe('createProjectTopup', () => {
    it('throws AppError 404 for an unknown project', async () => {
      const error = (await captureRejection(
        service.createProjectTopup(
          'unknown-project',
          { periodKey: periodKeys.weekly, amount: 100, adminComment: 'Extra runs' },
          'admin@example.com',
        ),
      )) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(topupRepo.create).not.toHaveBeenCalled();
    });

    it('stores the top-up with a trimmed comment and creator email and returns the stored row', async () => {
      const stored = makeProjectTopupRow({ periodKey: periodKeys.weekly, amount: 100 });
      topupRepo.create.mockResolvedValue(stored);

      const result = await service.createProjectTopup(
        VALID_PROJECT_ID,
        { periodKey: periodKeys.weekly, amount: 100, adminComment: '  Extra runs  ' },
        '  admin@example.com  ',
      );

      expect(result).toBe(stored);
      expect(topupRepo.create).toHaveBeenCalledWith({
        projectId: VALID_PROJECT_ID,
        periodKey: periodKeys.weekly,
        amount: 100,
        adminComment: 'Extra runs',
        createdBy: 'admin@example.com',
      });
    });

    it('stores null when the creator email is empty or whitespace only', async () => {
      await service.createProjectTopup(
        VALID_PROJECT_ID,
        { periodKey: periodKeys.weekly, amount: 100, adminComment: 'Extra runs' },
        '   ',
      );

      expect(topupRepo.create).toHaveBeenCalledWith(expect.objectContaining({ createdBy: null }));
    });

    it('accepts the current week and the far edge of the top-up horizon', async () => {
      const keys = listUpcomingWeeklyPeriodKeys(MAX_TOPUP_HORIZON_WEEKS);

      await expect(
        service.createProjectTopup(VALID_PROJECT_ID, { periodKey: keys[0], amount: 1, adminComment: 'why' }, null),
      ).resolves.toBeTruthy();
      await expect(
        service.createProjectTopup(
          VALID_PROJECT_ID,
          { periodKey: keys[keys.length - 1], amount: 1_000_000, adminComment: 'why' },
          null,
        ),
      ).resolves.toBeTruthy();

      expect(topupRepo.create).toHaveBeenCalledTimes(2);
    });

    it('throws AppError 400 for a period key beyond the top-up horizon', async () => {
      const beyondHorizon = getWeeklyPeriodKey(new Date(Date.now() + (MAX_TOPUP_HORIZON_WEEKS + 1) * 7 * 86_400_000));

      const error = (await captureRejection(
        service.createProjectTopup(
          VALID_PROJECT_ID,
          { periodKey: beyondHorizon, amount: 100, adminComment: 'Extra runs' },
          null,
        ),
      )) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('periodKey must be the current week or a coming week within the top-up horizon');
      expect(topupRepo.create).not.toHaveBeenCalled();
    });

    it('throws AppError 400 for a malformed period key', async () => {
      const error = (await captureRejection(
        service.createProjectTopup(
          VALID_PROJECT_ID,
          { periodKey: '2026-10-27', amount: 100, adminComment: 'Extra runs' },
          null,
        ),
      )) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('periodKey must match the weekly format YYYY-Www');
      expect(topupRepo.create).not.toHaveBeenCalled();
    });

    it('accepts the minimum and maximum amounts', async () => {
      await service.createProjectTopup(
        VALID_PROJECT_ID,
        { periodKey: periodKeys.weekly, amount: 1, adminComment: 'why' },
        null,
      );
      await service.createProjectTopup(
        VALID_PROJECT_ID,
        { periodKey: periodKeys.weekly, amount: 1_000_000, adminComment: 'why' },
        null,
      );

      expect(topupRepo.create).toHaveBeenLastCalledWith(expect.objectContaining({ amount: 1_000_000 }));
      expect(topupRepo.create).toHaveBeenCalledTimes(2);
    });

    it.each([0, -5, 1.5, 1_000_001])('throws AppError 400 for an amount of %s', async (amount) => {
      const error = (await captureRejection(
        service.createProjectTopup(
          VALID_PROJECT_ID,
          { periodKey: periodKeys.weekly, amount, adminComment: 'Extra runs' },
          null,
        ),
      )) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('amount must be a whole number between 1 and 1000000');
      expect(topupRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('deleteProjectTopup', () => {
    it('throws AppError 404 for an unknown project', async () => {
      const error = (await captureRejection(service.deleteProjectTopup('unknown-project', VALID_TOPUP_ID))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(topupRepo.getById).not.toHaveBeenCalled();
      expect(topupRepo.deleteById).not.toHaveBeenCalled();
    });

    it('throws AppError 404 when the top-up row does not exist', async () => {
      topupRepo.getById.mockResolvedValue(null);

      const error = (await captureRejection(service.deleteProjectTopup(VALID_PROJECT_ID, VALID_TOPUP_ID))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Top-up not found');
      expect(topupRepo.deleteById).not.toHaveBeenCalled();
    });

    it('throws AppError 409 when the target week has already started', async () => {
      topupRepo.getById.mockResolvedValue(makeProjectTopupRow({ periodKey: '2020-W01' }));

      const error = (await captureRejection(service.deleteProjectTopup(VALID_PROJECT_ID, VALID_TOPUP_ID))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(409);
      expect(error.message).toBe('Top-ups for the current or past weeks cannot be deleted');
      expect(topupRepo.deleteById).not.toHaveBeenCalled();
    });

    it('throws AppError 409 when the target week is the current week', async () => {
      topupRepo.getById.mockResolvedValue(makeProjectTopupRow({ periodKey: periodKeys.weekly }));

      const error = (await captureRejection(service.deleteProjectTopup(VALID_PROJECT_ID, VALID_TOPUP_ID))) as AppError;

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(409);
      expect(topupRepo.deleteById).not.toHaveBeenCalled();
    });

    it('deletes a top-up whose target week has not started', async () => {
      const nextWeek = listUpcomingWeeklyPeriodKeys(2)[1];
      topupRepo.getById.mockResolvedValue(makeProjectTopupRow({ periodKey: nextWeek }));

      await expect(service.deleteProjectTopup(VALID_PROJECT_ID, VALID_TOPUP_ID)).resolves.toBeUndefined();

      expect(topupRepo.getById).toHaveBeenCalledWith(VALID_PROJECT_ID, VALID_TOPUP_ID);
      expect(topupRepo.deleteById).toHaveBeenCalledWith(VALID_TOPUP_ID);
    });
  });
});

/* ================================================================== */
/*  Run requests (member "Request more runs" submissions)              */
/* ================================================================== */

describe('ProjectRateLimitService · run requests', () => {
  const VALID_RUN_REQUEST_ID = '22222222-2222-4222-8222-222222222222';

  let requestRepo: {
    getPendingByProjectId: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    cancelPending: ReturnType<typeof vi.fn>;
  };
  let runRequestService: ProjectRateLimitService;

  const extraRunsBody = {
    requestKind: 'extra_runs' as const,
    extraRuns: 5_000,
    periodKey: listUpcomingWeeklyPeriodKeys(1)[0],
    reason: 'Fall intake started early',
  };

  /**
   * Rebuilds the service around relation/personal-project mocks granting
   * exactly the given membership: a relation role slug, or a personal project
   * id for the personalOwner path (null id = no personal project).
   */
  function withAccess(relationRole: string | null, personalProjectId: string | null = VALID_PROJECT_ID) {
    const n8n = createMockN8nRepositories();
    (n8n.projectRelation.findProjectRole as ReturnType<typeof vi.fn>).mockResolvedValue(relationRole);
    const personal = personalProjectId === null ? null : { id: personalProjectId };
    (n8n.project.getPersonalProjectForUser as ReturnType<typeof vi.fn>).mockResolvedValue(personal);
    (n8n.project.getPersonalProjectForUserOrFail as ReturnType<typeof vi.fn>).mockResolvedValue(personal);
    runRequestService = new ProjectRateLimitService(
      n8n as any,
      {
        projectRateLimit: createMockProjectRateLimitRepository(),
        projectRateLimitDefault: createMockProjectRateLimitDefaultRepository(),
        projectExecutionUsage: createMockProjectExecutionUsageRepository(),
        workflowExecutionUsage: createMockWorkflowExecutionUsageRepository(),
        projectTopup: createMockProjectTopupRepository(),
        rateLimitRequest: requestRepo,
      } as any,
    );
  }

  beforeEach(() => {
    requestRepo = {
      getPendingByProjectId: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (values: Record<string, unknown>) => ({
        id: VALID_RUN_REQUEST_ID,
        projectId: values.projectId,
        requestKind: values.requestKind,
        extraRuns: values.extraRuns ?? null,
        periodKey: values.periodKey ?? null,
        requestedWeeklyLimit: values.requestedWeeklyLimit ?? null,
        requestedAnnualLimit: values.requestedAnnualLimit ?? null,
        reason: values.reason,
        status: 'pending',
        requestedBy: values.requestedBy,
        createdAt: new Date('2026-11-10T10:14:00Z'),
        updatedAt: new Date('2026-11-10T10:14:00Z'),
      })),
      cancelPending: vi.fn().mockResolvedValue({ id: VALID_RUN_REQUEST_ID }),
    };
    withAccess('project:editor');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('files an extra_runs request for a project editor and returns the serialized summary', async () => {
    const summary = await runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody });

    expect(requestRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: VALID_PROJECT_ID,
        requestKind: 'extra_runs',
        extraRuns: 5_000,
        periodKey: extraRunsBody.periodKey,
        requestedWeeklyLimit: null,
        requestedAnnualLimit: null,
        reason: 'Fall intake started early',
        requestedBy: 'user-1',
      }),
    );
    expect(summary).toEqual(
      expect.objectContaining({
        id: VALID_RUN_REQUEST_ID,
        requestKind: 'extra_runs',
        extraRuns: 5_000,
        reason: 'Fall intake started early',
        requestedBy: 'user-1',
        createdAt: '2026-11-10T10:14:00.000Z',
      }),
    );
  });

  it('treats a personal-project owner without a relation as eligible', async () => {
    withAccess(null);

    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', {
        requestKind: 'limit_increase',
        requestedWeeklyLimit: 12_000,
        reason: 'Three new ministries onboard in January',
      }),
    ).resolves.toMatchObject({ requestKind: 'limit_increase', requestedWeeklyLimit: 12_000 });
  });

  it('rejects a non-member with 403 (platform admins without a relation included)', async () => {
    withAccess(null, 'someone-elses-personal-project');

    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'admin-1', {
        requestKind: 'extra_runs',
        extraRuns: 5_000,
        periodKey: extraRunsBody.periodKey,
        reason: 'reason',
      }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(requestRepo.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown project with 404', async () => {
    await expect(
      runRequestService.createRunRequest('unknown-project', 'user-1', { ...extraRunsBody }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(requestRepo.create).not.toHaveBeenCalled();
  });

  it('enforces the extra-runs amount bounds and the week horizon', async () => {
    const farWeek = listUpcomingWeeklyPeriodKeys(MAX_RUN_REQUEST_HORIZON_WEEKS + 1).at(-1)!;
    const pastWeek = `${Number(extraRunsBody.periodKey.slice(0, 4)) - 1}-W01`;

    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody, extraRuns: 99 }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody, extraRuns: 50_001 }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody, periodKey: farWeek }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody, periodKey: pastWeek }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(requestRepo.create).not.toHaveBeenCalled();
  });

  it('accepts the eighth future week offered by the UI', async () => {
    const lastWeek = listUpcomingWeeklyPeriodKeys(9)[8];
    await runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody, periodKey: lastWeek });
    expect(requestRepo.create).toHaveBeenCalledWith(expect.objectContaining({ periodKey: lastWeek }));
  });

  it('requires kind/field coherence and at least one proposed limit for limit_increase', async () => {
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', {
        requestKind: 'limit_increase',
        reason: 'reason',
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', {
        requestKind: 'limit_increase',
        extraRuns: 5_000,
        reason: 'reason',
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', {
        requestKind: 'limit_increase',
        requestedWeeklyLimit: 20_000,
        requestedAnnualLimit: 10_000,
        reason: 'reason',
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(requestRepo.create).not.toHaveBeenCalled();
  });

  it('fails with 409 when a pending request already exists', async () => {
    requestRepo.getPendingByProjectId.mockResolvedValue({ id: VALID_RUN_REQUEST_ID, status: 'pending' });

    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(requestRepo.create).not.toHaveBeenCalled();
  });

  it('maps a unique violation from a concurrent submit to 409', async () => {
    requestRepo.create.mockRejectedValue({ code: '23505' });

    await expect(
      runRequestService.createRunRequest(VALID_PROJECT_ID, 'user-1', { ...extraRunsBody }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('cancels only the requester own pending request and reports misses as 404', async () => {
    await expect(
      runRequestService.cancelRunRequest(VALID_PROJECT_ID, VALID_RUN_REQUEST_ID, 'user-1'),
    ).resolves.toBeUndefined();
    expect(requestRepo.cancelPending).toHaveBeenCalledWith(VALID_RUN_REQUEST_ID, VALID_PROJECT_ID, 'user-1');

    requestRepo.cancelPending.mockResolvedValue(null);
    await expect(
      runRequestService.cancelRunRequest(VALID_PROJECT_ID, VALID_RUN_REQUEST_ID, 'user-1'),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns the pending summary for the detail payload', async () => {
    requestRepo.getPendingByProjectId.mockResolvedValue({
      id: VALID_RUN_REQUEST_ID,
      requestKind: 'extra_runs',
      extraRuns: 5_000,
      periodKey: extraRunsBody.periodKey,
      requestedWeeklyLimit: null,
      requestedAnnualLimit: null,
      reason: 'Fall intake',
      status: 'pending',
      requestedBy: 'user-1',
      createdAt: new Date('2026-11-10T10:14:00Z'),
    });

    await expect(runRequestService.getPendingRunRequest(VALID_PROJECT_ID)).resolves.toMatchObject({
      id: VALID_RUN_REQUEST_ID,
      requestKind: 'extra_runs',
      createdAt: '2026-11-10T10:14:00.000Z',
    });
  });

  it('fails open when the pending row cannot be read (the detail page stays available)', async () => {
    requestRepo.getPendingByProjectId.mockRejectedValue(new Error('table missing'));

    await expect(runRequestService.getPendingRunRequest(VALID_PROJECT_ID)).resolves.toBeNull();
  });
});

/* ================================================================== */
/*  Admin review of run requests (list + approve/deny)                 */
/* ================================================================== */

describe('ProjectRateLimitService · admin run-request review', () => {
  const REQUEST_ID = '33333333-3333-4333-8333-333333333333';
  const ADMIN_EMAIL = 'admin@example.com';

  let n8nRepos: ReturnType<typeof createMockN8nRepositories>;
  let rateLimitRepo: ReturnType<typeof createMockProjectRateLimitRepository>;
  let defaultsRepo: ReturnType<typeof createMockProjectRateLimitDefaultRepository>;
  let usageRepo: ReturnType<typeof createMockProjectExecutionUsageRepository>;
  let workflowUsageRepo: ReturnType<typeof createMockWorkflowExecutionUsageRepository>;
  let topupRepo: ReturnType<typeof createMockProjectTopupRepository>;
  let requestRepo: Record<string, ReturnType<typeof vi.fn>>;
  let service: ProjectRateLimitService;
  let mailer: { sendMail: ReturnType<typeof vi.fn> } | null;

  function makeRunRequestRow(overrides: Record<string, unknown> = {}) {
    return {
      id: REQUEST_ID,
      projectId: VALID_PROJECT_ID,
      requestKind: 'extra_runs',
      extraRuns: 5_000,
      periodKey: '2026-W47',
      requestedWeeklyLimit: null,
      requestedAnnualLimit: null,
      reason: 'Fall intake started early',
      status: 'pending',
      requestedBy: 'requester-1',
      grantedRuns: null,
      decidedWeeklyLimit: null,
      decidedAnnualLimit: null,
      decisionNote: null,
      decidedBy: null,
      decidedAt: null,
      createdAt: new Date('2026-11-10T10:14:00Z'),
      updatedAt: new Date('2026-11-10T10:14:00Z'),
      ...overrides,
    };
  }

  function makeDecidedRow(overrides: Record<string, unknown> = {}) {
    return makeRunRequestRow({
      status: 'approved',
      grantedRuns: 5_000,
      decisionNote: 'Enjoy the extra headroom',
      decidedBy: ADMIN_EMAIL,
      decidedAt: new Date('2026-11-11T09:00:00Z'),
      ...overrides,
    });
  }

  function buildService(withMailer = false) {
    mailer = withMailer ? { sendMail: vi.fn().mockResolvedValue(undefined) } : null;
    service = new ProjectRateLimitService(
      {
        ...n8nRepos,
        user: new UserRepository(n8nRepos.user as any, n8nRepos.person as any, n8nRepos.apiKey as any),
      } as any,
      {
        projectRateLimit: rateLimitRepo,
        projectRateLimitDefault: defaultsRepo,
        projectExecutionUsage: usageRepo,
        workflowExecutionUsage: workflowUsageRepo,
        projectTopup: topupRepo,
        rateLimitRequest: requestRepo,
      } as any,
      mailer as any,
    );
  }

  beforeEach(() => {
    // Keep the relative past/current/future week fixtures deterministic.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
    n8nRepos = createMockN8nRepositories();
    (n8nRepos.projectRelation.findProjectRole as ReturnType<typeof vi.fn>).mockResolvedValue('project:editor');
    n8nRepos.user.findOne.mockResolvedValue({
      id: 'requester-1',
      email: 'jordan.lee@example.com',
      firstName: 'Jordan',
      lastName: 'Lee',
      role: { slug: 'global:member' },
    });
    rateLimitRepo = createMockProjectRateLimitRepository();
    defaultsRepo = createMockProjectRateLimitDefaultRepository();
    usageRepo = createMockProjectExecutionUsageRepository();
    workflowUsageRepo = createMockWorkflowExecutionUsageRepository();
    topupRepo = createMockProjectTopupRepository();
    requestRepo = {
      getById: vi.fn().mockResolvedValue(null),
      listByStatuses: vi.fn().mockResolvedValue([]),
      approveAsTopup: vi
        .fn()
        .mockImplementation(async (_id: string, decision: Record<string, unknown>) => makeDecidedRow(decision)),
      approveAsLimitChange: vi.fn().mockImplementation(async (_id: string, decision: Record<string, unknown>) =>
        makeRunRequestRow({
          requestKind: 'limit_increase',
          extraRuns: null,
          periodKey: null,
          requestedWeeklyLimit: 10_000,
          status: 'approved',
          decidedWeeklyLimit: decision.decidedWeeklyLimit ?? null,
          decidedAnnualLimit: decision.decidedAnnualLimit ?? null,
          decisionNote: decision.decisionNote ?? null,
          decidedBy: decision.decidedBy ?? null,
          decidedAt: new Date('2026-11-11T09:00:00Z'),
        }),
      ),
      rejectPending: vi.fn().mockImplementation(async (_id: string, decision: Record<string, unknown>) =>
        makeRunRequestRow({
          status: 'rejected',
          decisionNote: decision.decisionNote ?? null,
          decidedBy: decision.decidedBy ?? null,
          decidedAt: new Date('2026-11-11T09:00:00Z'),
        }),
      ),
    };
    buildService();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('listRunRequestsForAdmin', () => {
    it('lists pending requests oldest-first with enrichment and pending stats', async () => {
      const older = makeRunRequestRow({
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        createdAt: new Date('2026-11-01T09:00:00Z'),
      });
      const newer = makeRunRequestRow();
      // The repo returns pending rows oldest-first.
      requestRepo.listByStatuses.mockResolvedValue([older, newer]);

      const page = await service.listRunRequestsForAdmin({ status: 'pending', page: 1, pageSize: 25 });

      expect(page.pagination).toEqual({ page: 1, pageSize: 25, totalItems: 2, totalPages: 1 });
      expect(page.pending).toEqual({ count: 2, oldestCreatedAt: '2026-11-01T09:00:00.000Z' });
      expect(page.data.map((item) => item.id)).toEqual([older.id, newer.id]);
      expect(page.data[0]).toMatchObject({
        projectId: VALID_PROJECT_ID,
        projectName: 'Default project',
        projectType: 'personal',
        requestKind: 'extra_runs',
        status: 'pending',
        requestedByName: 'Jordan Lee',
        requestedByEmail: 'jordan.lee@example.com',
        requestedByRoleLabel: 'Editor',
        weeklyUsedWhenSent: 0,
        yearlyUsedWhenSent: 0,
        weeklyUsedNow: 0,
        currentWeeklyLimit: null,
        lastTopup: null,
        decidedAt: null,
      });
    });

    it('maps the denied filter to rejected rows surfaced as denied, newest-first', async () => {
      const rejected = makeRunRequestRow({
        status: 'rejected',
        decisionNote: 'Not enough platform quota',
        decidedBy: ADMIN_EMAIL,
        decidedAt: new Date('2026-11-11T09:00:00Z'),
      });
      requestRepo.listByStatuses.mockImplementation(async (statuses: string[]) =>
        statuses.includes('rejected') ? [rejected] : [],
      );

      const page = await service.listRunRequestsForAdmin({ status: 'denied', page: 1, pageSize: 25 });

      expect(requestRepo.listByStatuses).toHaveBeenCalledWith(['rejected'], undefined);
      expect(page.data).toHaveLength(1);
      expect(page.data[0]).toMatchObject({
        status: 'denied',
        decisionNote: 'Not enough platform quota',
        decidedByName: ADMIN_EMAIL,
        decidedAt: '2026-11-11T09:00:00.000Z',
      });
      expect(page.pending).toEqual({ count: 0, oldestCreatedAt: null });
    });

    it('sorts the all filter newest-first and enriches decided rows with the decision fields', async () => {
      const olderDecision = makeDecidedRow({
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        createdAt: new Date('2026-11-01T09:00:00Z'),
      });
      const newerDecision = makeDecidedRow({
        status: 'rejected',
        decisionNote: 'Not enough quota',
        decidedAt: new Date('2026-11-12T08:00:00Z'),
      });
      requestRepo.listByStatuses.mockImplementation(async (statuses: string[]) =>
        statuses.length === 1 && statuses[0] === 'pending' ? [] : [olderDecision, newerDecision],
      );

      const page = await service.listRunRequestsForAdmin({ status: 'all', page: 1, pageSize: 25 });

      expect(requestRepo.listByStatuses).toHaveBeenCalledWith(
        ['pending', 'approved', 'rejected', 'cancelled'],
        undefined,
      );
      expect(page.data.map((item) => item.id)).toEqual([newerDecision.id, olderDecision.id]);
      expect(page.data[0]).toMatchObject({
        status: 'denied',
        decisionNote: 'Not enough quota',
        decidedBy: ADMIN_EMAIL,
        decidedByName: ADMIN_EMAIL,
        decidedAt: '2026-11-12T08:00:00.000Z',
        grantedRuns: 5_000,
      });
    });

    it('searches by project name and by requester name', async () => {
      const row = makeRunRequestRow();
      requestRepo.listByStatuses.mockResolvedValue([row]);

      const byProject = await service.listRunRequestsForAdmin({
        status: 'pending',
        search: 'default',
        page: 1,
        pageSize: 25,
      });
      const byRequester = await service.listRunRequestsForAdmin({
        status: 'pending',
        search: 'jordan',
        page: 1,
        pageSize: 25,
      });
      const noMatch = await service.listRunRequestsForAdmin({
        status: 'pending',
        search: 'nothing',
        page: 1,
        pageSize: 25,
      });

      expect(byProject.data).toHaveLength(1);
      expect(byRequester.data).toHaveLength(1);
      expect(noMatch.data).toHaveLength(0);
      expect(noMatch.pagination.totalItems).toBe(0);
    });

    it('paginates the enriched list', async () => {
      requestRepo.listByStatuses.mockResolvedValue([makeRunRequestRow()]);

      const page2 = await service.listRunRequestsForAdmin({ status: 'pending', page: 2, pageSize: 1 });

      expect(page2.pagination).toEqual({ page: 2, pageSize: 1, totalItems: 1, totalPages: 1 });
      expect(page2.data).toHaveLength(0);
    });
  });

  describe('listRunRequestsForUser', () => {
    it('scopes rows and pending stats to the projects the user can access', async () => {
      const row = makeRunRequestRow();
      requestRepo.listByStatuses.mockResolvedValue([row]);

      const page = await service.listRunRequestsForUser('member-1', { status: 'pending', page: 1, pageSize: 25 });

      // The accessible set is the user's relations plus their personal project
      // (both default to VALID_PROJECT_ID in the mock).
      expect(requestRepo.listByStatuses).toHaveBeenCalledWith(['pending'], [VALID_PROJECT_ID]);
      expect(page.data).toHaveLength(1);
      expect(page.data[0]).toMatchObject({ id: row.id, projectName: 'Default project' });
      expect(page.pending).toEqual({ count: 1, oldestCreatedAt: row.createdAt.toISOString() });
    });

    it('returns an empty page without touching the request table when the member has no projects', async () => {
      n8nRepos.projectRelation.findAllByUser.mockResolvedValue([]);
      n8nRepos.project.getPersonalProjectForUser.mockResolvedValue(null);

      const page = await service.listRunRequestsForUser('member-1', { status: 'all', page: 1, pageSize: 25 });

      expect(page).toEqual({
        data: [],
        pagination: { page: 1, pageSize: 25, totalItems: 0, totalPages: 1 },
        pending: { count: 0, oldestCreatedAt: null },
      });
      expect(requestRepo.listByStatuses).not.toHaveBeenCalled();
    });
  });

  describe('approveRunRequest · extra_runs', () => {
    it('rejects requests whose target week has passed without fulfillment or notification', async () => {
      buildService(true);
      requestRepo.getById.mockResolvedValue(makeRunRequestRow({ periodKey: '2026-W46' }));
      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining('requested week has passed'),
      });
      expect(requestRepo.approveAsTopup).not.toHaveBeenCalled();
      expect(mailer!.sendMail).not.toHaveBeenCalled();
    });

    it('enriches grant previews with target-week top-ups and current usage with current top-ups', async () => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow({ periodKey: '2026-W48' }));
      rateLimitRepo.get.mockResolvedValue(makeConfigRow({ weeklyRateLimit: 10_000, yearlyRateLimit: 500_000 }));
      requestRepo.approveAsTopup.mockResolvedValue(makeDecidedRow({ periodKey: '2026-W48' }));
      topupRepo.sumByProjectIds.mockImplementation(
        async (_ids: string[], key: string) => new Map([[VALID_PROJECT_ID, key === '2026-W48' ? 1_000 : 2_000]]),
      );
      topupRepo.sumByProjectIdsInWeeklyKeys.mockResolvedValue(new Map([[VALID_PROJECT_ID, 3_000]]));
      const item = await service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL);
      expect(item).toMatchObject({
        targetWeeklyLimit: 11_000,
        currentEffectiveWeeklyLimit: 12_000,
        currentEffectiveAnnualLimit: 503_000,
      });
    });
    it('approves with the default grant, fulfills the top-up and returns the decided row', async () => {
      const row = makeRunRequestRow();
      requestRepo.getById.mockResolvedValue(row);
      const decided = makeDecidedRow();
      requestRepo.approveAsTopup.mockResolvedValue(decided);

      const item = await service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL);

      expect(requestRepo.approveAsTopup).toHaveBeenCalledWith(
        REQUEST_ID,
        { grantedRuns: 5_000, decisionNote: null, decidedBy: ADMIN_EMAIL },
        { projectId: VALID_PROJECT_ID, periodKey: '2026-W47', adminComment: "Approved from Jordan's run request" },
      );
      expect(item).toMatchObject({
        id: REQUEST_ID,
        status: 'approved',
        grantedRuns: 5_000,
        decisionNote: 'Enjoy the extra headroom',
        requestedByName: 'Jordan Lee',
      });
      expect(topupRepo.create).not.toHaveBeenCalled();
    });

    it('allows lowering the grant below the ask', async () => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());

      await service.approveRunRequest(REQUEST_ID, { grantedRuns: 3_000, note: 'Partial for now' }, ADMIN_EMAIL);

      expect(requestRepo.approveAsTopup).toHaveBeenCalledWith(
        REQUEST_ID,
        { grantedRuns: 3_000, decisionNote: 'Partial for now', decidedBy: ADMIN_EMAIL },
        { projectId: VALID_PROJECT_ID, periodKey: '2026-W47', adminComment: 'Partial for now' },
      );
    });

    it.each([
      ['above the ask', { grantedRuns: 6_000 }],
      ['below the minimum', { grantedRuns: 50 }],
    ])('rejects grants %s with 400', async (_label, body) => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());

      await expect(service.approveRunRequest(REQUEST_ID, body as any, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(requestRepo.approveAsTopup).not.toHaveBeenCalled();
    });

    it('throws 404 for an unknown request', async () => {
      requestRepo.getById.mockResolvedValue(null);

      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('maps decided and cancelled races to distinct 409 messages', async () => {
      requestRepo.getById.mockResolvedValue(makeDecidedRow());

      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 409,
        message: 'This request has already been decided',
      });

      requestRepo.getById.mockResolvedValue(makeRunRequestRow({ status: 'cancelled' }));

      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 409,
        message: 'This request was cancelled by the requester',
      });
    });

    it('maps a lost decide race (repo returns null) to 409 after refetching the row', async () => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());
      requestRepo.approveAsTopup.mockResolvedValue(null);

      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).rejects.toMatchObject({ statusCode: 409 });
      expect(requestRepo.getById).toHaveBeenCalledTimes(2);
    });
  });

  describe('approveRunRequest · limit_increase', () => {
    const limitRow = () =>
      makeRunRequestRow({
        requestKind: 'limit_increase',
        extraRuns: null,
        periodKey: null,
        requestedWeeklyLimit: 10_000,
        requestedAnnualLimit: 500_000,
      });

    function mockCurrentLimits(overrides: Record<string, unknown> = {}) {
      rateLimitRepo.get.mockResolvedValue({
        projectId: VALID_PROJECT_ID,
        usesDefaultLimits: false,
        weeklyRateLimit: 8_000,
        yearlyRateLimit: 400_000,
        lastAdminComment: null,
        stopBehavior: 'hard_stop',
        updatedBy: ADMIN_EMAIL,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-06-01T00:00:00Z'),
        ...overrides,
      });
    }

    it('approves the asked limits, applies the upsert and returns the decided row', async () => {
      requestRepo.getById.mockResolvedValue(limitRow());
      mockCurrentLimits();

      const item = await service.approveRunRequest(
        REQUEST_ID,
        { newWeeklyLimit: 10_000, newAnnualLimit: 500_000, note: 'Backfill quota' },
        ADMIN_EMAIL,
      );

      expect(requestRepo.approveAsLimitChange).toHaveBeenCalledWith(
        REQUEST_ID,
        {
          decidedWeeklyLimit: 10_000,
          decidedAnnualLimit: 500_000,
          decisionNote: 'Backfill quota',
          decidedBy: ADMIN_EMAIL,
        },
        { projectId: VALID_PROJECT_ID, lastAdminComment: 'Backfill quota' },
      );
      expect(item).toMatchObject({
        status: 'approved',
        requestedWeeklyLimit: 10_000,
        decidedWeeklyLimit: 10_000,
        decidedAnnualLimit: 500_000,
      });
    });

    it.each([
      ['above the ask', { newWeeklyLimit: 11_000 }],
      ['below the current limit', { newWeeklyLimit: 7_000 }],
      ['annual below the new weekly', { newWeeklyLimit: 9_000, newAnnualLimit: 8_000 }],
      ['without an actual change', { newWeeklyLimit: 8_000, newAnnualLimit: 400_000 }],
    ])('rejects grants %s with 400', async (_label, body) => {
      requestRepo.getById.mockResolvedValue(limitRow());
      mockCurrentLimits();

      await expect(service.approveRunRequest(REQUEST_ID, body as any, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(requestRepo.approveAsLimitChange).not.toHaveBeenCalled();
    });

    it('rejects changes to a period the requester did not ask about', async () => {
      const row = limitRow();
      row.requestedWeeklyLimit = null;
      requestRepo.getById.mockResolvedValue(row);
      mockCurrentLimits();

      await expect(
        service.approveRunRequest(REQUEST_ID, { newAnnualLimit: 500_000, newWeeklyLimit: 9_000 }, ADMIN_EMAIL),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(requestRepo.approveAsLimitChange).not.toHaveBeenCalled();
    });

    it('validates the granted weekly limit against the preserved annual limit', async () => {
      requestRepo.getById.mockResolvedValue(limitRow());
      mockCurrentLimits({ yearlyRateLimit: 9_000 });
      await expect(
        service.approveRunRequest(REQUEST_ID, { newWeeklyLimit: 10_000 }, ADMIN_EMAIL),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(requestRepo.approveAsLimitChange).not.toHaveBeenCalled();
    });

    it('allows a weekly-only grant while leaving the annual decision untouched', async () => {
      requestRepo.getById.mockResolvedValue(limitRow());
      mockCurrentLimits({ stopBehavior: 'soft_stop' });
      await service.approveRunRequest(REQUEST_ID, { newWeeklyLimit: 10_000 }, ADMIN_EMAIL);
      expect(requestRepo.approveAsLimitChange).toHaveBeenCalledWith(
        REQUEST_ID,
        expect.objectContaining({ decidedWeeklyLimit: 10_000, decidedAnnualLimit: null }),
        expect.anything(),
      );
    });

    it('resolves current limits from scope defaults when the project is in default mode', async () => {
      requestRepo.getById.mockResolvedValue(limitRow());
      rateLimitRepo.get.mockResolvedValue(null);
      defaultsRepo.get.mockResolvedValue({
        projectKind: 'personal',
        weeklyRateLimit: 4,
        yearlyRateLimit: 200,
        updatedBy: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      });

      // Weekly below the default of 4 → refused.
      await expect(service.approveRunRequest(REQUEST_ID, { newWeeklyLimit: 3 }, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 400,
      });

      // At/above the default and an actual change → allowed.
      await expect(
        service.approveRunRequest(REQUEST_ID, { newWeeklyLimit: 10_000, newAnnualLimit: 500_000 }, ADMIN_EMAIL),
      ).resolves.toMatchObject({ status: 'approved' });
    });
  });

  describe('denyRunRequest', () => {
    it('denies with the required reason and returns the rejected row', async () => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());
      const rejected = makeRunRequestRow({
        status: 'rejected',
        decisionNote: 'Not enough platform quota this quarter. Please ask again in January.',
        decidedBy: ADMIN_EMAIL,
        decidedAt: new Date('2026-11-11T09:00:00Z'),
      });
      requestRepo.rejectPending.mockResolvedValue(rejected);

      const item = await service.denyRunRequest(
        REQUEST_ID,
        { reason: 'Not enough platform quota this quarter. Please ask again in January.' },
        ADMIN_EMAIL,
      );

      expect(requestRepo.rejectPending).toHaveBeenCalledWith(REQUEST_ID, {
        decisionNote: 'Not enough platform quota this quarter. Please ask again in January.',
        decidedBy: ADMIN_EMAIL,
      });
      expect(item).toMatchObject({ status: 'denied', decidedByName: ADMIN_EMAIL });
      expect(topupRepo.create).not.toHaveBeenCalled();
      expect(rateLimitRepo.upsert).not.toHaveBeenCalled();
    });

    it.each([
      ['too short', 'too short'],
      ['too long', 'x'.repeat(501)],
    ])('rejects a %s reason with 400', async (_label, reason) => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());

      await expect(service.denyRunRequest(REQUEST_ID, { reason }, ADMIN_EMAIL)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(requestRepo.rejectPending).not.toHaveBeenCalled();
    });

    it('throws 404 for an unknown request', async () => {
      requestRepo.getById.mockResolvedValue(null);

      await expect(
        service.denyRunRequest(REQUEST_ID, { reason: 'A sufficiently long reason here' }, ADMIN_EMAIL),
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('decision emails', () => {
    it('emails the requester when an extra-runs request is approved', async () => {
      buildService(true);
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());

      await service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL);

      expect(mailer!.sendMail).toHaveBeenCalledTimes(1);
      const { to, subject, html } = mailer!.sendMail.mock.calls[0][0];
      expect(to).toBe('jordan.lee@example.com');
      expect(subject).toContain('approved');
      expect(html).toContain('5,000');
    });

    it('emails the requester the deny reason word for word', async () => {
      buildService(true);
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());
      const reason = 'Not enough platform quota this quarter. Please ask again in January.';
      requestRepo.rejectPending.mockResolvedValue(
        makeRunRequestRow({ status: 'rejected', decisionNote: reason, decidedBy: ADMIN_EMAIL, decidedAt: new Date() }),
      );

      await service.denyRunRequest(REQUEST_ID, { reason }, ADMIN_EMAIL);

      expect(mailer!.sendMail).toHaveBeenCalledTimes(1);
      const { html } = mailer!.sendMail.mock.calls[0][0];
      expect(html).toContain(reason);
    });

    it('skips the email when no mailer is configured', async () => {
      requestRepo.getById.mockResolvedValue(makeRunRequestRow());

      await expect(service.approveRunRequest(REQUEST_ID, {}, ADMIN_EMAIL)).resolves.toMatchObject({
        status: 'approved',
      });
    });
  });
});
