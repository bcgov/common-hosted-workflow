import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TriggerTargetSection } from '@/components/wil/trigger/trigger-target-section';
import { listTriggerTargets } from '@/services/backend/triggers';
import { makeTriggerTarget } from './helpers';

vi.mock('@/services/backend/triggers', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/triggers')>('@/services/backend/triggers');
  return { ...actual, listTriggerTargets: vi.fn() };
});

const listMock = vi.mocked(listTriggerTargets);

const target = makeTriggerTarget({
  description: 'Starts the approval flow',
  inputSchema: [{ name: 'amount', type: 'number' }],
});

function renderSection(props: Partial<React.ComponentProps<typeof TriggerTargetSection>> = {}) {
  const handlers = { onTargetChange: vi.fn(), onInputValuesChange: vi.fn() };
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TriggerTargetSection
        idPrefix="t"
        tenantId="tenant-1"
        source="button"
        workflowId=""
        nodeId=""
        {...handlers}
        {...props}
      />
    </QueryClientProvider>,
  );
  return handlers;
}

describe('TriggerTargetSection', () => {
  beforeEach(() => {
    listMock.mockReset();
    listMock.mockResolvedValue({ data: [target], enabled: true });
  });

  it('lists workflows and reports the chosen workflow + node', async () => {
    const user = userEvent.setup();
    const handlers = renderSection();

    await screen.findByRole('option', { name: /Approve request/ });
    await user.selectOptions(screen.getByLabelText(/workflow/i), 'wf1/n1');

    expect(handlers.onTargetChange).toHaveBeenCalledWith('wf1', 'n1', target.inputSchema);
  });

  it('shows declared input fields for the selected button target', async () => {
    renderSection({ workflowId: 'wf1', nodeId: 'n1' });
    expect(await screen.findByLabelText(/amount/i)).toBeInTheDocument();
    expect(screen.getByText('Starts the approval flow')).toBeInTheDocument();
  });

  it('explains a saved target that is no longer available', async () => {
    renderSection({ workflowId: 'gone', nodeId: 'n9', savedStatus: 'unpublished' });
    expect(await screen.findByText(/no longer published/i)).toBeInTheDocument();
  });

  it('marks the workflow select invalid and reports a blur', async () => {
    const user = userEvent.setup();
    const onTargetBlur = vi.fn();
    renderSection({ targetError: 'Select a workflow', onTargetBlur });

    const select = screen.getByLabelText(/workflow/i);
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-describedby', 't-target-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Select a workflow');

    await user.click(select);
    await user.tab();

    expect(onTargetBlur).toHaveBeenCalled();
  });

  it('shows no error state without a target error', async () => {
    renderSection();

    await screen.findByRole('option', { name: /Approve request/ });
    expect(screen.getByLabelText(/workflow/i)).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
  });

  it('shows a disabled message when the backend feature is off', async () => {
    listMock.mockResolvedValue({ data: [], enabled: false });
    renderSection();
    await waitFor(() =>
      expect(screen.getByText(/WIL Trigger node invocation is currently disabled/i)).toBeInTheDocument(),
    );
    expect(screen.queryByLabelText(/workflow/i)).not.toBeInTheDocument();
  });
});
