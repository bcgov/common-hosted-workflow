import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChefsFormFields, DEFAULT_CHEFS_FORM } from '@/components/wil/trigger/trigger-chefs-form';
import { listChefsCredentials, updateChefsCredential } from '@/services/backend/chefs-credentials';
import { listTriggerTargets } from '@/services/backend/triggers';
import type { ChefsFormTriggerPayload } from '@/services/backend/trigger-types';
import { makeTriggerTarget } from './helpers';

vi.mock('@/services/backend/chefs-credentials', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/chefs-credentials')>(
    '@/services/backend/chefs-credentials',
  );
  return { ...actual, listChefsCredentials: vi.fn(), createChefsCredential: vi.fn(), updateChefsCredential: vi.fn() };
});

vi.mock('@/services/backend/triggers', async () => {
  const actual = await vi.importActual<typeof import('@/services/backend/triggers')>('@/services/backend/triggers');
  return { ...actual, listTriggerTargets: vi.fn() };
});

const TARGET = makeTriggerTarget({ acceptedSources: ['chefs-form'] });

const listMock = vi.mocked(listChefsCredentials);
const updateMock = vi.mocked(updateChefsCredential);

function renderFields(onChange = vi.fn(), overrides: Partial<typeof DEFAULT_CHEFS_FORM> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ChefsFormFields
        tenantId="717626be-f59f-4e35-ac87-f84c4e11b865"
        value={{ ...DEFAULT_CHEFS_FORM, allowedActorsType: 'all', ...overrides }}
        onChange={onChange}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        isSaving={false}
      />
    </QueryClientProvider>,
  );
  return onChange;
}

/** Stateful host so a lost update would show up in the rendered UI. */
function renderForm({
  initial = {},
  onSave = vi.fn(),
}: Readonly<{
  initial?: Partial<ChefsFormTriggerPayload>;
  onSave?: () => void;
}> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Harness() {
    const [value, setValue] = useState<ChefsFormTriggerPayload>({ ...DEFAULT_CHEFS_FORM, ...initial });
    return (
      <ChefsFormFields
        tenantId="717626be-f59f-4e35-ac87-f84c4e11b865"
        value={value}
        onChange={setValue}
        onSave={onSave}
        onCancel={vi.fn()}
        isSaving={false}
      />
    );
  }
  render(
    <QueryClientProvider client={client}>
      <Harness />
    </QueryClientProvider>,
  );
  return { onSave };
}

async function chooseCredential(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByLabelText(/CHEFS credential/i));
  await user.click(await screen.findByRole('button', { name: /Intake credential.*Intake/ }));
}

describe('ChefsFormFields', () => {
  beforeEach(() => {
    listMock.mockReset();
    updateMock.mockReset();
    listMock.mockResolvedValue({
      canCreate: true,
      credentials: [
        {
          id: 'cred-1',
          name: 'Intake credential',
          formName: 'Intake',
          formId: 'form-123',
          baseUrl: 'https://submit.digital.gov.bc.ca/app/api/v1',
          scopes: ['credential:read', 'credential:update'],
        },
      ],
    });
  });

  it('lists CHEFS credentials and selects one without asking for an API key', async () => {
    const user = userEvent.setup();
    const onChange = renderFields();

    expect(screen.queryByLabelText(/API key/i)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/CHEFS credential/i));
    const row = await screen.findByRole('button', { name: /Intake credential.*Intake/ });
    await user.click(row);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        n8nCredentialId: 'cred-1',
        formId: 'form-123',
        formName: 'Intake',
        apiKey: '',
      }),
    );
  });

  it('toggles skipChefsSubmission and shows no payload options', async () => {
    const user = userEvent.setup();
    const onChange = renderFields();

    const checkbox = screen.getByLabelText(/Send Form Data to Workflow/i);
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skipChefsSubmission: true }));
  });

  it('renders no radio buttons when skipChefsSubmission is on', () => {
    renderFields(vi.fn(), { skipChefsSubmission: true });

    expect(screen.getByLabelText(/Send Form Data to Workflow/i)).toBeChecked();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('opens the edit dialog pre-filled from the selected credential and saves changes', async () => {
    const user = userEvent.setup();
    updateMock.mockResolvedValue({
      id: 'cred-1',
      name: 'Intake credential (renamed)',
      formName: 'Intake',
      formId: 'form-123',
      baseUrl: 'https://submit.digital.gov.bc.ca/app/api/v1',
      scopes: ['credential:read', 'credential:update'],
    });
    renderFields();

    await user.click(screen.getByLabelText(/CHEFS credential/i));
    await user.click(await screen.findByRole('button', { name: /Edit Intake credential/i }));

    expect(await screen.findByRole('heading', { name: 'Edit CHEFS credential' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Credential name/i)).toHaveValue('Intake credential');
    expect(screen.getByLabelText(/Form ID/i)).toHaveValue('form-123');
    expect(screen.queryByText('API key *')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Credential name/i));
    await user.type(screen.getByLabelText(/Credential name/i), 'Intake credential (renamed)');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        credentialId: 'cred-1',
        input: expect.objectContaining({ name: 'Intake credential (renamed)', apiKey: undefined }),
      }),
    );
  });

  it('hides Edit and Add for a read-only n8n user', async () => {
    listMock.mockResolvedValue({
      canCreate: false,
      credentials: [
        {
          id: 'cred-1',
          name: 'Intake credential',
          formName: 'Intake',
          formId: 'form-123',
          baseUrl: 'https://submit.digital.gov.bc.ca/app/api/v1',
          scopes: ['credential:read'],
        },
      ],
    });
    const user = userEvent.setup();
    renderFields();

    await user.click(screen.getByLabelText(/CHEFS credential/i));
    await screen.findByRole('button', { name: /Intake credential.*Intake/ });

    expect(screen.queryByRole('button', { name: /Edit Intake credential/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add CHEFS credential/ })).not.toBeInTheDocument();
  });
});

describe('ChefsFormFields validation', () => {
  beforeEach(() => {
    vi.mocked(listTriggerTargets).mockReset();
    vi.mocked(listTriggerTargets).mockResolvedValue({ enabled: true, data: [TARGET] });
  });

  it('waits for the credential list to close before showing its error', async () => {
    const user = userEvent.setup();
    renderFields();

    await user.click(screen.getByLabelText(/CHEFS credential/i));
    await screen.findByRole('button', { name: /Intake credential.*Intake/ });
    expect(screen.queryByText('Select a CHEFS credential')).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(await screen.findByText('Select a CHEFS credential')).toBeInTheDocument();
  });

  it('shows the required errors on Save and saves nothing', async () => {
    const user = userEvent.setup();
    const { onSave } = renderForm();

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'Select a CHEFS credential',
      'Select an actor type',
      'Select a workflow',
    ]);
    expect(screen.getByLabelText(/CHEFS credential/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^workflow/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('rejects * with an actor type other than All', async () => {
    const user = userEvent.setup();
    const { onSave } = renderForm();

    await chooseCredential(user);
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'role');
    await user.type(screen.getByLabelText('Allowed Actors'), 'a@x.ca, *');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.getByText("'*' can only be used when Allowed Actors Type is All")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Allowed Actors'));
    await user.type(screen.getByLabelText('Allowed Actors'), 'it@.gov.bc.ca');
    expect(screen.queryByText("'*' can only be used when Allowed Actors Type is All")).not.toBeInTheDocument();
  });

  it('never marks Allowed Actors required', () => {
    renderForm({ initial: { allowedActorsType: 'role' } });

    expect(screen.getByLabelText('Allowed Actors')).toHaveValue('');
  });

  it('shows the wildcard error for a saved trigger that has it', async () => {
    const user = userEvent.setup();
    renderForm({ initial: { allowedActors: '*', allowedActorsType: 'role' } });

    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.getByText("'*' can only be used when Allowed Actors Type is All")).toBeInTheDocument();
    expect(screen.getByLabelText('Allowed Actors')).toHaveAttribute('aria-invalid', 'true');
  });

  it('saves a complete form once', async () => {
    const user = userEvent.setup();
    const { onSave } = renderForm();

    await chooseCredential(user);
    await user.selectOptions(screen.getByLabelText(/Allowed Actors Type/i), 'all');
    await screen.findByRole('option', { name: /Approve request/ });
    await user.selectOptions(screen.getByLabelText(/^workflow/i), 'wf1/n1');
    await user.click(screen.getByRole('button', { name: /Save Trigger/i }));

    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
