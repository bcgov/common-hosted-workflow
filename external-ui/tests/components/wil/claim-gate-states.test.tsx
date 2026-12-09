import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClaimGate } from '../../../src/components/action-handlers/claim-gate';
import type { WilActionItem } from '../../../src/services/backend/wil';

const api = vi.hoisted(() => ({
  postWilClaimAction: vi.fn(),
  postWilUnclaimAction: vi.fn(),
  postWilStartAction: vi.fn(),
}));

vi.mock('../../../src/services/backend/wil', () => api);

const ME = 'me@gov.bc.ca';

function makeAction(overrides: Partial<WilActionItem> = {}): WilActionItem {
  return {
    id: 'action-1',
    actionType: 'showform',
    actionTitle: 'Review grant',
    payload: {},
    actorId: 'reviewers',
    actorType: 'group',
    createdAt: '2026-11-24T09:14:00.000Z',
    updatedAt: '2026-11-24T09:14:00.000Z',
    status: 'pending',
    priority: 'normal',
    dueDate: null,
    claimedBy: null,
    claimedAt: null,
    completedBy: null,
    completedAt: null,
    ...overrides,
  };
}

function renderGate(action: WilActionItem, props: { variant?: 'pane' | 'page'; onActionUpdated?: () => void } = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ClaimGate action={action} tenantId="tenant-1" userEmail={ME} {...props}>
        <p>handler content</p>
      </ClaimGate>
    </QueryClientProvider>,
  );
}

describe('ClaimGate lifecycle states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pending: asks to claim and hides the handler', () => {
    renderGate(makeAction());
    expect(screen.getByRole('button', { name: 'Claim action' })).toBeInTheDocument();
    expect(screen.queryByText('handler content')).not.toBeInTheDocument();
  });

  it('claimed by me: offers Start and Unclaim, still hides the handler', () => {
    renderGate(makeAction({ status: 'claimed', claimedBy: ME, claimedAt: '2026-11-24T09:20:00.000Z' }));
    expect(screen.getByText('Claimed by you')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unclaim' })).toBeInTheDocument();
    expect(screen.queryByText('handler content')).not.toBeInTheDocument();
  });

  it('started by me: shows the handler with an Unclaim bar', () => {
    renderGate(makeAction({ status: 'in_progress', claimedBy: ME }));
    expect(screen.getByText('handler content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unclaim' })).toBeInTheDocument();
  });

  it('claimed by someone else: shows who is working on it and allows unclaim', () => {
    renderGate(makeAction({ status: 'claimed', claimedBy: 'other.person@gov.bc.ca' }));
    expect(screen.getByText('Other Person is working on this action')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unclaim' })).toBeInTheDocument();
  });

  it('direct-user actions skip the claim gate', () => {
    renderGate(makeAction({ actorType: 'user', actorId: ME }));
    expect(screen.getByText('handler content')).toBeInTheDocument();
  });

  it('claim, start and unclaim call the shared endpoints and report the updated action', async () => {
    const user = userEvent.setup();
    const onActionUpdated = vi.fn();
    const claimed = makeAction({ status: 'claimed', claimedBy: ME });
    api.postWilClaimAction.mockResolvedValue(claimed);
    renderGate(makeAction(), { onActionUpdated });

    await user.click(screen.getByRole('button', { name: 'Claim action' }));
    await waitFor(() => expect(onActionUpdated).toHaveBeenCalledWith(claimed));
    expect(api.postWilClaimAction).toHaveBeenCalledWith({ tenantId: 'tenant-1', actionId: 'action-1' });

    const started = makeAction({ status: 'in_progress', claimedBy: ME });
    api.postWilStartAction.mockResolvedValue(started);
    api.postWilUnclaimAction.mockResolvedValue(makeAction());
    const { unmount } = renderGate(claimed, { onActionUpdated });
    await user.click(screen.getAllByRole('button', { name: 'Start' })[0]);
    await waitFor(() => expect(onActionUpdated).toHaveBeenCalledWith(started));
    expect(api.postWilStartAction).toHaveBeenCalledWith({ tenantId: 'tenant-1', actionId: 'action-1' });
    unmount();

    renderGate(claimed, { onActionUpdated });
    await user.click(screen.getByRole('button', { name: 'Unclaim' }));
    await waitFor(() =>
      expect(api.postWilUnclaimAction).toHaveBeenCalledWith({ tenantId: 'tenant-1', actionId: 'action-1' }),
    );
  });

  it('pane variant keeps the Action ID block; page variant hides it (page header shows it)', () => {
    const { unmount } = renderGate(makeAction(), { variant: 'pane' });
    expect(screen.getByText('Action ID')).toBeInTheDocument();
    unmount();

    renderGate(makeAction(), { variant: 'page' });
    expect(screen.queryByText('Action ID')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Claim action' })).toBeInTheDocument();
  });
});
