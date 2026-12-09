/** In-app route (relative to the router basename) of the WIL action list. */
export const WIL_ACTIONS_PATH = '/workflow-interaction';

/**
 * In-app path of the deep-linkable action detail page.
 *
 * The tenant ID is only the selector sent as `X-TENANT-ID`; the server decides access.
 * Returned without the app base path because the router applies it via `basename`.
 */
export function buildActionDetailPath(tenantId: string, actionId: string): string {
  return `${WIL_ACTIONS_PATH}/tenants/${encodeURIComponent(tenantId)}/actions/${encodeURIComponent(actionId)}`;
}

export const WIL_TABS = ['actions', 'messages', 'triggers'] as const;
export type WilTab = (typeof WIL_TABS)[number];

export function isWilTab(value: string | undefined): value is WilTab {
  return WIL_TABS.some((tab) => tab === value);
}

/**
 * In-app path of a tenant's list page: `/workflow-interaction/<tenant-id>/<tab>`.
 * The tenant ID is only a selector (sent as `X-TENANT-ID`); the server decides access.
 */
export function buildWilTabPath(tenantId: string, tab: WilTab = 'actions'): string {
  return `${WIL_ACTIONS_PATH}/${encodeURIComponent(tenantId)}/${tab}`;
}
