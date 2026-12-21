import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TriggersTab } from '@/components/wil/trigger/triggers-tab';
import { createTrigger, getTriggers, listTriggerTargets, updateTrigger } from '@/services/backend/triggers';
import type { Trigger } from '@/services/backend/trigger-types';
import { sessionState } from '@/state/session';
import { makeTriggerTarget } from './helpers';

vi.mock('@/services/backend/triggers', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/triggers')>('@/services/backend/triggers');
  return {
    ...actual,
    getTriggers: vi.fn(),
    createTrigger: vi.fn(),
    updateTrigger: vi.fn(),
    listTriggerTargets: vi.fn(),
  };
});

const TENANT = 'tenant-1';
const TARGET = makeTriggerTarget();

/** A CHEFS trigger with no credential and no target: every required field is empty. */
function chefsTrigger(id: string, formName: string): Trigger {
  return {
    id,
    tenantId: TENANT,
    createdBy: 'me@gov.bc.ca',
    updatedAt: '2026-01-01T00:00:00Z',
    config: {
      type: 'chefs-form',
      targetKind: 'n8n-node',
      targetWorkflowId: '',
      targetNodeId: '',
      n8nCredentialId: '',
      formId: '',
      formName,
      baseUrl: '',
      apiKey: '',
      allowedActors: '',
      allowedActorsType: '',
      skipChefsSubmission: false,
    },
  } as unknown as Trigger;
}

function renderTab() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TriggersTab tenantId={TENANT} isPersonalTenant={false} userEmail="me@gov.bc.ca" />
    </QueryClientProvider>,
  );
}

describe('TriggersTab form validation', () => {
  beforeEach(() => {
    vi.mocked(getTriggers).mockReset();
    vi.mocked(createTrigger).mockReset();
    vi.mocked(updateTrigger).mockReset();
    vi.mocked(listTriggerTargets).mockReset();
    vi.mocked(getTriggers).mockResolvedValue({
      data: [chefsTrigger('t-1', 'Intake form'), chefsTrigger('t-2', 'Permit form')],
    } as never);
    vi.mocked(listTriggerTargets).mockResolvedValue({ enabled: true, data: [TARGET] });
    vi.mocked(createTrigger).mockResolvedValue(chefsTrigger('t-3', 'Created') as never);
    sessionState.session = {
      user: { email: 'me@gov.bc.ca' },
      tenantRoles: [{ tenantId: TENANT, roles: ['project:editor'] }],
      tenantGroups: [],
    } as never;
    sessionState.goldDr = false;
  });

  afterEach(() => {
    sessionState.session = null as never;
    sessionState.goldDr = false;
  });

  it('shows no errors from a previous trigger after switching triggers', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /Intake form/ }));
    // An edit that marks the form dirty, so switching triggers asks about unsaved changes.
    await user.type(screen.getByLabelText('Allowed Actors'), 'me@gov.bc.ca');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'Select a CHEFS credential',
      'Select an actor type',
      'Select a workflow',
    ]);

    await user.click(screen.getByRole('button', { name: /Permit form/ }));
    await user.click(await screen.findByRole('button', { name: /Discard changes/ }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Edit Trigger' })).toBeInTheDocument());
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
  });

  it('refuses an invalid create and saves a valid one', async () => {
    vi.mocked(getTriggers).mockResolvedValue({ data: [] } as never);
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /Create Trigger/ }));
    await user.selectOptions(screen.getByLabelText(/Trigger Type/i), 'button');

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'Button text is required',
      'Select a workflow',
      'Select an actor type',
    ]);
    expect(createTrigger).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Button Text/i), 'Run report');
    await screen.findByRole('option', { name: /Approve request/ });
    await user.selectOptions(screen.getByLabelText(/^workflow/i), 'wf1/n1');
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'all');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    await waitFor(() => expect(createTrigger).toHaveBeenCalledTimes(1));
  });

  it('does not call updateTrigger on an invalid edit', async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(await screen.findByRole('button', { name: /Intake form/ }));
    await user.type(screen.getByLabelText('Allowed Actors'), 'me@gov.bc.ca');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(updateTrigger).not.toHaveBeenCalled();
  });
});
