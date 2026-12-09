import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { ActionDetail } from '../../src/pages/action-detail';
import type { WilActionItem } from '../../src/services/backend/wil';

const api = vi.hoisted(() => ({ getWilTenants: vi.fn(), getWilAction: vi.fn() }));
vi.mock('../../src/services/backend/wil', () => api);
vi.mock('../../src/state/session', () => ({ useAuthUser: () => ({ email: 'me@gov.bc.ca' }) }));

// The real pane/handlers are covered by their own tests; here the pane just exposes its props.
vi.mock('../../src/components/action-detail-pane', () => ({
  ActionDetailPane: ({
    action,
    variant,
    onActionUpdated,
  }: {
    action: WilActionItem;
    variant: string;
    onActionUpdated: (a: WilActionItem | null) => void;
  }) => (
    <div>
      <p>
        pane:{variant}:{action.status}
      </p>
      <button type="button" onClick={() => onActionUpdated({ ...action, status: 'completed' })}>
        simulate submit
      </button>
    </div>
  ),
}));

const TENANT_ID = '717626be-f59f-4e35-ac87-f84c4e11b865';
const ACTION_ID = '7c2e41aa-93d0-4b1e-8d25-3b9d5f0a7c2e';

function makeAction(overrides: Partial<WilActionItem> = {}): WilActionItem {
  return {
    id: ACTION_ID,
    actionType: 'showform',
    actionTitle: 'Review housing grant application',
    payload: {},
    actorId: 'jane.doe@gov.bc.ca',
    actorType: 'user',
    createdAt: '2026-11-24T09:14:00.000Z',
    updatedAt: '2026-11-24T09:14:00.000Z',
    status: 'pending',
    priority: 'critical',
    dueDate: '2026-12-02T00:00:00.000Z',
    claimedBy: null,
    claimedAt: null,
    completedBy: null,
    completedAt: null,
    ...overrides,
  };
}

function httpError(status: number) {
  return new AxiosError('failed', undefined, undefined, undefined, { status } as never);
}

function renderPage(tenantId = TENANT_ID) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })}>
      <MemoryRouter initialEntries={[`/workflow-interaction/tenants/${tenantId}/actions/${ACTION_ID}`]}>
        <Routes>
          <Route path="/workflow-interaction/tenants/:tenantId/actions/:actionId" element={<ActionDetail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ActionDetail page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getWilTenants.mockResolvedValue({ tenants: [{ id: TENANT_ID, name: 'Ministry of Example', source: 'cstar' }] });
    api.getWilAction.mockResolvedValue(makeAction());
  });

  it('shows the full-width layout: title, status, meta strip, shared handlers in page variant', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Review housing grant application · #7c2e/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Assigned to')).toBeInTheDocument();
    expect(screen.getByText('pane:page:pending')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to actions/ })).toHaveAttribute(
      'href',
      `/workflow-interaction/${TENANT_ID}/actions`,
    );
    expect(api.getWilAction).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: TENANT_ID, actionId: ACTION_ID }),
    );
  });

  it('has no activity timeline and no copy-link control', async () => {
    renderPage();
    await screen.findByRole('heading', { name: /#7c2e/ });
    expect(screen.queryByText('Activity')).not.toBeInTheDocument();
    expect(screen.queryByText(/copy link/i)).not.toBeInTheDocument();
  });

  it('shows "tenant not available" and never requests the action when the tenant is not in the list', async () => {
    renderPage('00000000-0000-4000-8000-000000000000');
    expect(await screen.findByText('Tenant not available')).toBeInTheDocument();
    expect(api.getWilAction).not.toHaveBeenCalled();
  });

  it.each([403, 404])('shows the shared "can\'t show this action" screen on HTTP %i', async (status) => {
    api.getWilAction.mockRejectedValue(httpError(status));
    renderPage();
    expect(await screen.findByText("We can't show this action")).toBeInTheDocument();
  });

  it('shows a retryable error (not the unavailable screen) for server failures', async () => {
    api.getWilAction.mockRejectedValue(httpError(500));
    renderPage();
    expect(await screen.findByText('Could not load this action')).toBeInTheDocument();
    expect(screen.queryByText("We can't show this action")).not.toBeInTheDocument();
  });

  it('terminal action shows Finished in the meta strip and a Back to actions link', async () => {
    api.getWilAction.mockResolvedValue(
      makeAction({ status: 'completed', completedBy: 'jane.doe@gov.bc.ca', completedAt: '2026-11-25T11:02:00.000Z' }),
    );
    renderPage();
    expect(await screen.findByText('Completed by')).toBeInTheDocument();
    expect(screen.getByText('Finished')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Back to actions/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Your response was submitted successfully.')).not.toBeInTheDocument();
  });

  it('after submit stays on the page and shows a success banner with Back to actions', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'simulate submit' }));

    expect(await screen.findByText('Your response was submitted successfully.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('pane:page:completed')).toBeInTheDocument());
    expect(screen.getAllByRole('link', { name: /Back to actions/ }).length).toBeGreaterThan(0);
  });
});
