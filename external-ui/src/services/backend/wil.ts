import { instance } from './axios';

export type WilTenantItem = {
  id: string;
  name: string;
  source: 'cstar' | 'personal';
  projectId?: string;
};

export type WilTenantsResponse = {
  tenants: WilTenantItem[];
};

export type WilActionItem = {
  id: string;
  actionType: string;
  actionTitle: string | null;
  payload: Record<string, unknown>;
  actorId: string;
  actorType?: string;
  createdAt: string;
  updatedAt: string;
  status: 'pending' | 'claimed' | 'in_progress' | 'completed' | 'cancelled' | 'expired' | 'deleted';
  priority: 'critical' | 'normal';
  dueDate: string | null;
  claimedBy: string | null;
  claimedAt: string | null;
  completedBy: string | null;
  completedAt: string | null;
  /** Reason shown when the action was cancelled (e.g. its workflow already finished). */
  cancellationReason?: string | null;
};

export type WilMessageItem = {
  id: string;
  title: string;
  body: string;
  actorId: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'read';
};

export type WilListResponse<T> = {
  data: T[];
  nextCursor: string | null;
};

export type WilListParams = {
  tenantId: string;
  limit?: number;
  since?: string;
  status?: string[];
  signal?: AbortSignal;
};

export type WilCallbackFieldMapping = {
  outputKey: string;
  sourcePath: string;
};

export type WilChefsTokenResponse = {
  authToken: string;
  formId: string;
  formName: string;
  baseUrl: string;
  skipChefsSubmission?: boolean;
  callbackFieldMappings?: WilCallbackFieldMapping[];
  callbackMissingPathBehavior?: 'returnNull' | 'omit';
};

export type WilActionCountsResponse = {
  counts: Record<string, number>;
};

export function getWilMessages(params: WilListParams) {
  return instance
    .get<WilListResponse<WilMessageItem>>('/ui-api/wil/messages', {
      params: { limit: params.limit, since: params.since },
      headers: { 'X-TENANT-ID': params.tenantId },
      signal: params.signal,
    })
    .then((res) => res.data);
}

export function getWilActions(params: WilListParams) {
  return instance
    .get<WilListResponse<WilActionItem>>('/ui-api/wil/actions', {
      params: { limit: params.limit, since: params.since, status: params.status },
      headers: { 'X-TENANT-ID': params.tenantId },
      signal: params.signal,
    })
    .then((res) => res.data);
}

export function getWilAction(params: { tenantId: string; actionId: string; signal?: AbortSignal }) {
  return instance
    .get<WilActionItem>(`/ui-api/wil/actions/${encodeURIComponent(params.actionId)}`, {
      headers: { 'X-TENANT-ID': params.tenantId },
      signal: params.signal,
    })
    .then((res) => res.data);
}

export function getWilActionCounts(params: { tenantId: string; signal?: AbortSignal }) {
  return instance
    .get<WilActionCountsResponse>('/ui-api/wil/actions/counts', {
      headers: { 'X-TENANT-ID': params.tenantId },
      signal: params.signal,
    })
    .then((res) => res.data);
}

export function getWilTenants(signal?: AbortSignal) {
  return instance.get<WilTenantsResponse>('/ui-api/wil/tenants', { signal }).then((res) => res.data);
}

export type WilCallbackResponse = {
  success: boolean;
  /** True when the action was auto-cancelled because its callback target is gone. */
  cancelled?: boolean;
  message?: string;
};

export function postWilCallback(params: {
  tenantId: string;
  actionId: string;
  body: Record<string, unknown>;
}): Promise<WilCallbackResponse> {
  return instance
    .post<WilCallbackResponse>(
      '/ui-api/wil/callback',
      { actionId: params.actionId, body: params.body },
      {
        headers: { 'X-TENANT-ID': params.tenantId },
      },
    )
    .then((res) => res.data);
}

export function postWilChefsToken(params: { tenantId: string; actionId: string }) {
  return instance
    .post<WilChefsTokenResponse>(
      '/ui-api/wil/chefs-token',
      { actionId: params.actionId },
      {
        headers: { 'X-TENANT-ID': params.tenantId },
      },
    )
    .then((res) => res.data);
}

export type WilVerifyClaimResponse = {
  valid: boolean;
  status: string;
  claimedBy: string | null;
};

export function getWilVerifyClaim(params: { tenantId: string; actionId: string }) {
  return instance
    .get<WilVerifyClaimResponse>(`/ui-api/wil/actions/${params.actionId}/verify-claim`, {
      headers: { 'X-TENANT-ID': params.tenantId },
    })
    .then((res) => res.data);
}

export function postWilClaimAction(params: { tenantId: string; actionId: string }) {
  return instance
    .post<WilActionItem>(
      `/ui-api/wil/actions/${params.actionId}/claim`,
      {},
      { headers: { 'X-TENANT-ID': params.tenantId } },
    )
    .then((res) => res.data);
}

export function postWilUnclaimAction(params: { tenantId: string; actionId: string }) {
  return instance
    .post<WilActionItem>(
      `/ui-api/wil/actions/${params.actionId}/unclaim`,
      {},
      { headers: { 'X-TENANT-ID': params.tenantId } },
    )
    .then((res) => res.data);
}

export function postWilStartAction(params: { tenantId: string; actionId: string }) {
  return instance
    .post<WilActionItem>(
      `/ui-api/wil/actions/${params.actionId}/start`,
      {},
      { headers: { 'X-TENANT-ID': params.tenantId } },
    )
    .then((res) => res.data);
}
