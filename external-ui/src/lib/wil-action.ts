import type { WilActionItem } from '../services/backend/wil';

/** Statuses after which an action can no longer be claimed, started or submitted. */
export const TERMINAL_ACTION_STATUSES: ReadonlySet<WilActionItem['status']> = new Set([
  'completed',
  'cancelled',
  'expired',
  'deleted',
]);

export const ACTION_PRIORITY_CRITICAL = 'critical' satisfies WilActionItem['priority'];

export function isTerminalStatus(status: WilActionItem['status']): boolean {
  return TERMINAL_ACTION_STATUSES.has(status);
}

export function isCriticalAction(action: Pick<WilActionItem, 'priority'>): boolean {
  return action.priority === ACTION_PRIORITY_CRITICAL;
}
