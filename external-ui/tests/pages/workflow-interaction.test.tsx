import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WorkflowInteraction } from '../../src/pages/workflow-interaction';

const api = vi.hoisted(() => ({
  getWilTenants: vi.fn(),
  getWilActionCounts: vi.fn(),
}));
vi.mock('../../src/services/backend/wil', () => api);
vi.mock('../../src/state/session', () => ({
  useAuthUser: () => ({ email: 'me@gov.bc.ca' }),
}));
vi.mock('../../src/hooks/use-is-mobile', () => ({ useIsMobile: () => false }));
vi.mock('../../src/components/action-detail-pane', () => ({
  ActionDetailPane: () => null,
}));

// List/tab bodies have their own tests; here they only expose the tenant they were given.
vi.mock('@/components/wil', async () => {
  const actual = await vi.importActual<typeof import('../../src/components/wil')>('../../src/components/wil');
  return {
    ...actual,
    ActionsTab: ({ tenantId }: { tenantId: string }) => <p>actions-tab:{tenantId}</p>,
    MessagesTab: ({ tenantId }: { tenantId: string }) => <p>messages-tab:{tenantId}</p>,
    TriggersTab: ({ tenantId }: { tenantId: string }) => <p>triggers-tab:{tenantId}</p>,
  };
});

const TENANT_A = {
  id: 'aaaaaaaa-0000-4000-8000-000000000001',
  name: 'Tenant A',
  source: 'cstar',
};
const TENANT_B = {
  id: 'bbbbbbbb-0000-4000-8000-000000000002',
  name: 'Tenant B',
  source: 'cstar',
};

function LocationProbe() {
  const { pathname } = useLocation();
  return <p data-testid="path">{pathname}</p>;
}

function renderAt(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <LocationProbe />
        <Routes>
          <Route path="/workflow-interaction" element={<WorkflowInteraction />} />
          <Route path="/workflow-interaction/:tenantId/:tab" element={<WorkflowInteraction />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('WorkflowInteraction URL state', () => {
  beforeEach(() => {
    api.getWilTenants.mockReset().mockResolvedValue({ tenants: [TENANT_A, TENANT_B] });
    api.getWilActionCounts.mockReset().mockResolvedValue({ counts: {} });
  });

  it('preselects the tenant and tab from the URL', async () => {
    renderAt(`/workflow-interaction/${TENANT_B.id}/messages`);
    expect(await screen.findByText(`messages-tab:${TENANT_B.id}`)).toBeInTheDocument();
    expect(screen.getByLabelText('Tenant')).toHaveValue(TENANT_B.id);
  });

  it('selecting a tenant updates the URL and keeps the current tab', async () => {
    renderAt(`/workflow-interaction/${TENANT_A.id}/triggers`);
    await screen.findByText(`triggers-tab:${TENANT_A.id}`);
    await userEvent.selectOptions(screen.getByLabelText('Tenant'), TENANT_B.id);
    expect(screen.getByTestId('path')).toHaveTextContent(`/workflow-interaction/${TENANT_B.id}/triggers`);
    expect(await screen.findByText(`triggers-tab:${TENANT_B.id}`)).toBeInTheDocument();
  });

  it('switching tabs updates the URL', async () => {
    renderAt(`/workflow-interaction/${TENANT_A.id}/actions`);
    await screen.findByText(`actions-tab:${TENANT_A.id}`);
    await userEvent.click(screen.getByRole('tab', { name: /messages/i }));
    expect(screen.getByTestId('path')).toHaveTextContent(`/workflow-interaction/${TENANT_A.id}/messages`);
  });

  it('redirects an unknown tab to actions', async () => {
    renderAt(`/workflow-interaction/${TENANT_A.id}/bogus`);
    expect(await screen.findByText(`actions-tab:${TENANT_A.id}`)).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent(`/workflow-interaction/${TENANT_A.id}/actions`);
  });

  it('shows "Tenant not available" and loads nothing for a tenant outside the user list', async () => {
    renderAt('/workflow-interaction/cccccccc-0000-4000-8000-000000000003/actions');
    expect(await screen.findByText('Tenant not available')).toBeInTheDocument();
    expect(api.getWilActionCounts).not.toHaveBeenCalled();
  });

  it('shows the choose-tenant empty state at the bare route', async () => {
    renderAt('/workflow-interaction');
    expect(await screen.findByText('Select a tenant to view workflow actions')).toBeInTheDocument();
  });
});
