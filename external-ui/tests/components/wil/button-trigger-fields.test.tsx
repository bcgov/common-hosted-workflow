import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ButtonTriggerFields, DEFAULT_BUTTON } from '@/components/wil/trigger/trigger-button-form';
import { listTriggerTargets } from '@/services/backend/triggers';
import type { ButtonTriggerPayload, WilInputField, WilTriggerTarget } from '@/services/backend/trigger-types';
import { makeTriggerTarget } from './helpers';

vi.mock('@/services/backend/triggers', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/triggers')>('@/services/backend/triggers');
  return { ...actual, listTriggerTargets: vi.fn() };
});

const listMock = vi.mocked(listTriggerTargets);

function makeTarget(inputSchema: WilInputField[]): WilTriggerTarget {
  return makeTriggerTarget({ inputSchema });
}

/** Stateful host, like the real form pane, so a lost update would show up in the rendered UI. */
function Host({ initial, onSave }: Readonly<{ initial: ButtonTriggerPayload; onSave: () => void }>) {
  const [value, setValue] = useState(initial);
  return (
    <ButtonTriggerFields
      tenantId="t1"
      value={value}
      onChange={setValue}
      onSave={onSave}
      onCancel={vi.fn()}
      isSaving={false}
    />
  );
}

function renderFields(initial: Partial<ButtonTriggerPayload> = {}, onSave = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Host initial={{ ...DEFAULT_BUTTON, ...initial }} onSave={onSave} />
    </QueryClientProvider>,
  );
  return { onSave, workflow: () => screen.getByLabelText(/^workflow/i) };
}

async function pickWorkflow(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('option', { name: /Approve request/ });
  await user.selectOptions(screen.getByLabelText(/^workflow/i), 'wf1/n1');
}

describe('ButtonTriggerFields workflow selection', () => {
  beforeEach(() => {
    listMock.mockResolvedValue({ enabled: true, data: [makeTarget([{ name: 'amount', type: 'number' }])] });
  });

  it('keeps the selected workflow and shows its input fields', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <Host initial={{ ...DEFAULT_BUTTON, allowedActorsType: 'all', allowedActors: '*' }} onSave={vi.fn()} />
      </QueryClientProvider>,
    );

    await pickWorkflow(user);

    expect(screen.getByLabelText(/^workflow/i)).toHaveValue('wf1/n1');
    expect(await screen.findByLabelText(/amount/i)).toBeInTheDocument();
  });
});

describe('ButtonTriggerFields validation', () => {
  beforeEach(() => {
    listMock.mockReset();
    listMock.mockResolvedValue({ enabled: true, data: [makeTarget([{ name: 'payload', type: 'object' }])] });
  });

  it('shows no errors on first render', () => {
    renderFields();

    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(screen.getByRole('button', { name: /Save Trigger/i })).toBeEnabled();
  });

  it('shows the required errors on Save and saves nothing', async () => {
    const user = userEvent.setup();
    const { onSave } = renderFields();

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'Button text is required',
      'Select a workflow',
      'Select an actor type',
    ]);
    expect(screen.getByLabelText(/Button Text/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^workflow/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/Allowed Actors Type/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('shows only the blurred field error', async () => {
    const user = userEvent.setup();
    renderFields();

    await user.click(screen.getByLabelText(/Button Text/i));
    await user.tab();

    expect(screen.getByText('Button text is required')).toBeInTheDocument();
    expect(screen.queryAllByRole('alert')).toHaveLength(1);
  });

  it('saves a complete form once', async () => {
    const user = userEvent.setup();
    const { onSave } = renderFields();

    await user.type(screen.getByLabelText(/Button Text/i), 'Request access');
    await pickWorkflow(user);
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'all');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('blocks Save on half-typed JSON and allows it once the JSON parses', async () => {
    const user = userEvent.setup();
    const { onSave } = renderFields();

    await user.type(screen.getByLabelText(/Button Text/i), 'Request access');
    await pickWorkflow(user);
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'all');

    const payload = screen.getByLabelText(/payload/i);
    await user.click(payload);
    await user.paste('{');
    expect(screen.queryByText('Enter valid JSON')).not.toBeInTheDocument();
    await user.tab();
    expect(await screen.findByText('Enter valid JSON')).toBeInTheDocument();
    expect(payload).toHaveAttribute('aria-invalid', 'true');

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));
    expect(onSave).not.toHaveBeenCalled();

    await user.type(payload, '"error": "x"');
    await user.paste('}');
    expect(screen.queryByText('Enter valid JSON')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('shows a saved input value of the wrong type only after Save', async () => {
    const user = userEvent.setup();
    listMock.mockResolvedValue({ enabled: true, data: [makeTarget([{ name: 'amount', type: 'number' }])] });
    const { onSave } = renderFields({
      buttonText: 'Run',
      targetWorkflowId: 'wf1',
      targetNodeId: 'n1',
      allowedActorsType: 'all',
      allowedActors: '*',
      inputValues: { amount: 'abc' },
    });

    expect(await screen.findByLabelText(/amount/i)).toBeInTheDocument();
    expect(screen.queryByText('Enter a valid number')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(await screen.findByText('Enter a valid number')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves a JSON object value that has an error key', async () => {
    const user = userEvent.setup();
    const { onSave } = renderFields();

    await user.type(screen.getByLabelText(/Button Text/i), 'Request access');
    await pickWorkflow(user);
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'all');
    const payload = screen.getByLabelText(/payload/i);
    await user.click(payload);
    await user.paste('{"error": "x"}');

    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
