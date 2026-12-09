import type { WilActionItem } from '../services/backend/wil';
import { GetApprovalHandler } from './action-handlers/get-approval-handler';
import { ShowFormHandler } from './action-handlers/show-form-handler';
import { WaitOnEventHandler } from './action-handlers/wait-on-event-handler';
import { CompletedActionView } from './action-handlers/completed-action-view';
import { ActionDetailHeader } from './action-handlers/action-detail-header';
import { ClaimGate } from './action-handlers/claim-gate';
import { Badge } from '@/components/ui/badge';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useAuthUser, useIsGoldDr } from '../state/session';
import { isTerminalStatus } from '../lib/wil-action';

function Placeholder() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-2 text-sm text-[var(--bc-muted)]">
      <svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-30"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M9 9h6" />
        <path d="M9 13h4" />
      </svg>
      <p>Select an action from the list to view details.</p>
    </div>
  );
}

function UnsupportedAction({ action }: Readonly<{ action: WilActionItem }>) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-sm text-[var(--bc-muted)]">
      <IconAlertTriangle size={24} className="text-amber-500" aria-hidden="true" />
      <p className="font-medium text-[var(--bc-text)]">Unsupported action type</p>
      <Badge variant="outline">{action.actionType}</Badge>
      <p>This action type is not yet supported.</p>
    </div>
  );
}

function FormUnavailable() {
  return (
    <p className="py-16 text-center text-sm text-[var(--bc-muted)]">
      This form cannot be submitted while the service runs on the disaster-recovery site.
    </p>
  );
}

interface ActionDetailPaneProps {
  action: WilActionItem | null;
  tenantId: string;
  /**
   * `pane` (default): split-pane card with its own header.
   * `page`: body of the full-page detail view, whose header and meta strip are rendered by the page.
   * Handlers and claim behaviour are identical in both.
   */
  variant?: 'pane' | 'page';
  /** Split-pane only: opens the action on its own page. */
  fullPageTo?: string;
  onInteractionSuccess?: () => void;
  onActionUpdated?: (action: WilActionItem | null) => void;
}

export function ActionDetailPane({
  action,
  tenantId,
  variant = 'pane',
  fullPageTo,
  onInteractionSuccess,
  onActionUpdated,
}: Readonly<ActionDetailPaneProps>) {
  const user = useAuthUser();
  const userEmail = user?.email ?? '';
  const isGoldDr = useIsGoldDr();

  if (!action) return <Placeholder />;
  const isPage = variant === 'page';
  if (isTerminalStatus(action.status)) {
    return <CompletedActionView action={action} variant={variant} fullPageTo={fullPageTo} />;
  }

  const handleRefresh = () => onActionUpdated?.(null);
  const handler = renderActionHandler(action, tenantId, isGoldDr, onInteractionSuccess, handleRefresh, onActionUpdated);

  return (
    <div
      className={`flex flex-col gap-4.5 rounded-card border border-[#e2e8f0] bg-surface p-6 ${isPage ? 'min-h-[420px]' : 'h-full'}`}
    >
      {isPage ? null : <ActionDetailHeader action={action} fullPageTo={fullPageTo} />}
      <fieldset disabled={isGoldDr} className="m-0 flex min-w-0 flex-1 flex-col gap-4.5 border-0 p-0">
        <ClaimGate
          action={action}
          tenantId={tenantId}
          userEmail={userEmail}
          variant={variant}
          onInteractionSuccess={onInteractionSuccess}
          onActionUpdated={onActionUpdated}
        >
          {handler}
        </ClaimGate>
      </fieldset>
    </div>
  );
}

function renderActionHandler(
  action: WilActionItem,
  tenantId: string,
  isGoldDr: boolean,
  onInteractionSuccess?: () => void,
  onRefresh?: () => void,
  onActionUpdated?: (action: WilActionItem | null) => void,
): React.ReactNode {
  switch (action.actionType) {
    case 'getapproval':
      return (
        <GetApprovalHandler
          action={action}
          tenantId={tenantId}
          onInteractionSuccess={onInteractionSuccess}
          onRefresh={onRefresh}
          onActionUpdated={onActionUpdated}
        />
      );
    case 'showform':
      if (isGoldDr) return <FormUnavailable />;
      return (
        <ShowFormHandler
          action={action}
          tenantId={tenantId}
          onInteractionSuccess={onInteractionSuccess}
          onRefresh={onRefresh}
          onActionUpdated={onActionUpdated}
        />
      );
    case 'waitonevent':
      return (
        <WaitOnEventHandler
          action={action}
          tenantId={tenantId}
          onInteractionSuccess={onInteractionSuccess}
          onRefresh={onRefresh}
          onActionUpdated={onActionUpdated}
        />
      );
    default:
      return <UnsupportedAction action={action} />;
  }
}
