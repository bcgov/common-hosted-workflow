import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { IconArrowLeft, IconCircleCheck, IconLoader2 } from '@tabler/icons-react';
import { getWilAction, getWilTenants, type WilActionItem } from '../services/backend/wil';
import { useAuthUser } from '../state/session';
import { buildWilTabPath } from '../lib/wil-links';
import { isCriticalAction, isTerminalStatus } from '../lib/wil-action';
import { ActionDetailPane } from '@/components/action-detail-pane';
import { ActionStatusBadge, CriticalBadge, getActionTitle } from '@/components/action-handlers/action-detail-header';
import { PageContainer } from '@/components/layout/page-container';
import { ErrorAlert } from '@/components/shared/status-views';
import { ActionDetailTenantUnavailable, ActionDetailUnavailable } from '@/components/wil/action-detail-screens';

const ACTION_LIST_REFRESH_DELAY_MS = 1500;

/** 400/403/404 all mean "you cannot see this action"; they must look identical to the user. */
function isNotVisibleError(err: unknown): boolean {
  const status = axios.isAxiosError(err) ? err.response?.status : undefined;
  return status === 400 || status === 403 || status === 404;
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function buildMetaItems(action: WilActionItem): Array<{ label: string; value: string }> {
  const created = { label: 'Created', value: formatDateTime(action.createdAt) };
  const due = { label: 'Due', value: formatDate(action.dueDate) };
  if (isTerminalStatus(action.status)) {
    return [
      due,
      created,
      action.status === 'completed'
        ? { label: 'Completed by', value: action.completedBy ?? '—' }
        : { label: 'Claimed by', value: action.claimedBy ?? '—' },
      {
        label: 'Finished',
        value: formatDateTime(action.completedAt ?? action.updatedAt),
      },
    ];
  }
  return [
    due,
    created,
    { label: 'Assigned to', value: action.actorId },
    { label: 'Claimed by', value: action.claimedBy ?? '—' },
  ];
}

function BackToActions({ tenantId }: Readonly<{ tenantId: string }>) {
  return (
    <Link
      to={buildWilTabPath(tenantId, 'actions')}
      className="inline-flex items-center gap-1 text-sm font-medium text-[#255a90] hover:underline"
    >
      <IconArrowLeft size={14} aria-hidden="true" />
      Back to actions
    </Link>
  );
}

function ActionHeaderCard({ action, tenantName }: Readonly<{ action: WilActionItem; tenantName: string }>) {
  return (
    <section className="overflow-hidden rounded-card border border-[#e2e8f0] bg-surface">
      <div className="flex flex-wrap items-start justify-between gap-3 px-6 py-5">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold text-foreground">
            {getActionTitle(action)} &middot; #{action.id.slice(-4)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {action.actionType} &middot; {tenantName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isCriticalAction(action) ? <CriticalBadge /> : null}
          <ActionStatusBadge status={action.status} />
        </div>
      </div>
      <dl className="grid grid-cols-2 border-t border-[#e2e8f0] md:grid-cols-4">
        {buildMetaItems(action).map((item) => (
          <div key={item.label} className="min-w-0 border-r border-[#e2e8f0] px-6 py-3 last:border-r-0">
            <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">{item.label}</dt>
            <dd className="truncate text-sm text-foreground" title={item.value}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SubmittedBanner({ tenantId }: Readonly<{ tenantId: string }>) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-[#86efac] bg-[#dcfce7] px-5 py-3 text-sm text-[#166534]"
    >
      <span className="flex items-center gap-2 font-medium">
        <IconCircleCheck size={18} aria-hidden="true" />
        Your response was submitted successfully.
      </span>
      <BackToActions tenantId={tenantId} />
    </div>
  );
}

/**
 * Deep-linkable detail page for one WIL action. Access control stays server-side
 * (`GET /ui-api/wil/actions/:actionId` is scoped by tenant projects and actor); the
 * tenant ID in the URL is only the selector sent as `X-TENANT-ID`.
 */
export function ActionDetail() {
  const { tenantId: tenantParam = '', actionId = '' } = useParams();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const [justSubmitted, setJustSubmitted] = useState(false);

  const tenantsQuery = useQuery({
    queryKey: ['wil-tenants'],
    queryFn: ({ signal }) => getWilTenants(signal),
  });
  const tenant = tenantsQuery.data?.tenants.find((t) => t.id.toLowerCase() === tenantParam.toLowerCase());
  const tenantId = tenant?.id ?? tenantParam;

  const actionKey = ['wil-action', tenantId, actionId] as const;
  const actionQuery = useQuery({
    queryKey: actionKey,
    queryFn: ({ signal }) => getWilAction({ tenantId, actionId, signal }),
    enabled: Boolean(tenant),
    retry: (failureCount, error) => !isNotVisibleError(error) && failureCount < 2,
  });
  const action = actionQuery.data;

  // Handlers report a changed action (claim, unclaim, start, submit) or `null` meaning "refetch".
  const actionRef = useRef(action);
  useEffect(() => {
    actionRef.current = action;
  }, [action]);
  const handleActionUpdated = useCallback(
    (next: WilActionItem | null) => {
      if (!next) {
        void queryClient.invalidateQueries({
          queryKey: ['wil-action', tenantId, actionId],
        });
        return;
      }
      const previous = actionRef.current;
      if (previous && !isTerminalStatus(previous.status) && next.status === 'completed') {
        setJustSubmitted(true);
      }
      queryClient.setQueryData(['wil-action', tenantId, actionId], next);
    },
    [queryClient, tenantId, actionId],
  );

  const onInteractionSuccess = useCallback(() => {
    setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: ['wil-actions'] });
      void queryClient.invalidateQueries({ queryKey: ['wil-action-counts'] });
    }, ACTION_LIST_REFRESH_DELAY_MS);
  }, [queryClient]);

  if (!user || tenantsQuery.isPending) return <LoadingScreen />;
  if (tenantsQuery.isError) {
    return <ErrorScreen tenantId={tenantId} error={tenantsQuery.error} onRetry={() => tenantsQuery.refetch()} />;
  }
  if (!tenant) return <ActionDetailTenantUnavailable />;

  if (actionQuery.isError) {
    if (isNotVisibleError(actionQuery.error)) return <ActionDetailUnavailable />;
    return <ErrorScreen tenantId={tenantId} error={actionQuery.error} onRetry={() => actionQuery.refetch()} />;
  }
  if (!action) return <LoadingScreen />;

  return (
    <div className="min-h-[calc(100svh-var(--ds-header-height)-var(--ds-footer-height))] bg-surface-muted">
      <PageContainer className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <BackToActions tenantId={tenantId} />
          <span aria-hidden="true">/</span>
          <span>{tenant.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Action #{action.id.slice(-4)}</span>
        </nav>

        <ActionHeaderCard action={action} tenantName={tenant.name} />
        {justSubmitted ? <SubmittedBanner tenantId={tenantId} /> : null}
        <ActionDetailPane
          variant="page"
          action={action}
          tenantId={tenantId}
          onInteractionSuccess={onInteractionSuccess}
          onActionUpdated={handleActionUpdated}
        />
        {isTerminalStatus(action.status) && !justSubmitted ? <BackToActions tenantId={tenantId} /> : null}
      </PageContainer>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-[40svh] items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
      <IconLoader2 size={20} className="animate-spin" aria-hidden="true" />
      <span>Loading action…</span>
    </div>
  );
}

function ErrorScreen({
  tenantId,
  error,
  onRetry,
}: Readonly<{ tenantId: string; error: unknown; onRetry: () => void }>) {
  return (
    <PageContainer className="space-y-4">
      <ErrorAlert title="Could not load this action" error={error} fallback="Something went wrong. Please try again." />
      <div className="flex items-center gap-4">
        <button type="button" className="text-sm font-medium text-[#255a90] hover:underline" onClick={onRetry}>
          Try again
        </button>
        <BackToActions tenantId={tenantId} />
      </div>
    </PageContainer>
  );
}
