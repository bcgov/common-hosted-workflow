import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  AllowedActorsField,
  AllowedActorsTypeField,
  FieldError,
  Select,
  TriggerFormActions,
} from '@/components/wil/trigger/trigger-shared';

describe('FieldError', () => {
  it('renders nothing without a message and an alert with its id when there is one', () => {
    const { rerender } = render(<FieldError id="name-error" />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(<FieldError id="name-error" message="Name is required" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Name is required');
    expect(alert).toHaveAttribute('id', 'name-error');
  });
});

describe('Select error state', () => {
  it('is a plain control until there is an error, then points at the error', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onBlur = vi.fn();

    function Harness({ error }: Readonly<{ error?: string }>) {
      return (
        <div>
          <label htmlFor="s">Workflow</label>
          <Select id="s" value="" onChange={onChange} onBlur={onBlur} error={error}>
            <option value="">Pick</option>
            <option value="a">Something</option>
          </Select>
          <FieldError id="s-error" message={error} />
        </div>
      );
    }

    const { rerender } = render(<Harness />);
    const control = screen.getByLabelText('Workflow') as HTMLSelectElement;
    expect(control).not.toHaveAttribute('aria-invalid', 'true');
    expect(control).not.toHaveAttribute('aria-describedby');

    rerender(<Harness error="Select a workflow" />);
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(control).toHaveAttribute('aria-describedby', 's-error');

    await user.selectOptions(control, 'a');
    expect(onChange).toHaveBeenCalledWith('a');
    await user.tab();
    expect(onBlur).toHaveBeenCalled();
  });
});

describe('Allowed actors fields', () => {
  it('shows the actor type error and drops the required marker from Allowed Actors', () => {
    render(
      <>
        <AllowedActorsTypeField id="t" value="" onChange={vi.fn()} error="Select an actor type" />
        <AllowedActorsField id="a" value="a@x.ca" onChange={vi.fn()} error="'*' can only be used with All" />
      </>,
    );

    const type = screen.getByLabelText(/Allowed Actors Type/i);
    expect(type).toHaveAttribute('aria-invalid', 'true');
    expect(type).toHaveAttribute('aria-describedby', 't-error');
    expect(screen.getAllByText('Select an actor type').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      'Select an actor type',
      "'*' can only be used with All",
    ]);

    const actors = screen.getByLabelText('Allowed Actors');
    expect(actors).toHaveAttribute('aria-invalid', 'true');
    expect(actors).toHaveAttribute('aria-describedby', 'a-error');
    expect(screen.getByText("'*' can only be used with All")).toBeInTheDocument();
    expect(screen.getByText('Allowed Actors')).toBeInTheDocument();
  });
});

describe('TriggerFormActions', () => {
  it('keeps Save enabled until a save is in flight', () => {
    const { rerender } = render(<TriggerFormActions onSave={vi.fn()} onCancel={vi.fn()} isSaving={false} />);
    expect(screen.getByRole('button', { name: /Save Trigger/i })).toBeEnabled();

    rerender(<TriggerFormActions onSave={vi.fn()} onCancel={vi.fn()} isSaving />);
    expect(screen.getByRole('button', { name: /Saving.../i })).toBeDisabled();
  });
});
