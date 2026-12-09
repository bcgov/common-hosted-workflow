import { Link } from 'react-router';
import { IconExternalLink } from '@tabler/icons-react';
import type { WilActionItem } from '../../services/backend/wil';
import { isCriticalAction } from '../../lib/wil-action';

const STATUS_BADGE_STYLES: Record<string, string> = {
  pending: 'bg-[#fef9c3] text-[#854d0e] border border-[#fde047]',
  claimed: 'bg-[#fef3c7] text-[#92400e] border border-[#fcd34d]',
  in_progress: 'bg-[#f1f8fe] text-[#255a90] border border-[#91c4fa]',
  completed: 'bg-[#dcfce7] text-[#166534] border border-[#86efac]',
  cancelled: 'bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1]',
  expired: 'bg-[#fef3c7] text-[#92400e] border border-[#fcd34d]',
  deleted: 'bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5]',
};

export function formatStatusLabel(status: string): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatActionTitle(actionType: string): string {
  return actionType.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
}

/** Display title shared by the pane header and the full-page header. */
export function getActionTitle(action: WilActionItem): string {
  return action.actionTitle || formatActionTitle(action.actionType);
}

export function ActionStatusBadge({ status }: Readonly<{ status: string }>) {
  const statusStyles = STATUS_BADGE_STYLES[status] ?? 'bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1]';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] leading-5 font-bold ${statusStyles}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {formatStatusLabel(status)}
    </span>
  );
}

export function CriticalBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-[#fca5a5] bg-[#fee2e2] px-2.5 text-[12.5px] leading-5 font-bold text-[#991b1b]">
      Critical
    </span>
  );
}

interface ActionDetailHeaderProps {
  action: WilActionItem;
  /**
   * In-app path of the full page. When set, shows an "Open full page" link (split-pane only).
   * It is a real anchor, so Ctrl/Cmd/middle-click and "Open in new tab" work natively.
   */
  fullPageTo?: string;
}

/**
 * Shared header for the action detail pane.
 * Row 1: status (+ Critical) pills left, "Open full page" right, on one centre line.
 * Then the full-width title, a muted subtitle (type · #id · assignee) and a divider.
 */
export function ActionDetailHeader({ action, fullPageTo }: Readonly<ActionDetailHeaderProps>) {
  const title = getActionTitle(action);
  const showType = Boolean(action.actionTitle) && action.actionType !== action.actionTitle;

  return (
    <>
      <div>
        <div className="flex min-h-8 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <ActionStatusBadge status={action.status} />
            {isCriticalAction(action) ? <CriticalBadge /> : null}
          </div>
          {fullPageTo ? (
            <Link
              to={fullPageTo}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#cbd5e1] bg-surface px-3 text-[13px] font-semibold text-[#255a90] hover:border-[#255a90] hover:bg-[#f1f8fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#255a90]"
            >
              Open full page
              <IconExternalLink size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <h2 className="mt-3 text-xl leading-tight font-bold wrap-anywhere text-foreground">{title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          {showType ? (
            <>
              <span>{action.actionType}</span>
              <span aria-hidden="true" className="size-[3px] rounded-full bg-[#94a3b8]" />
            </>
          ) : null}
          <code className="rounded border border-[#e2e8f0] bg-[#f1f5f9] px-1.5 font-mono text-xs text-[#475569]">
            #{action.id.slice(-4)}
          </code>
          <span aria-hidden="true" className="size-[3px] rounded-full bg-[#94a3b8]" />
          <span>Assigned to {action.actorId}</span>
        </p>
      </div>
      <hr className="border-[#e2e8f0]" />
    </>
  );
}
