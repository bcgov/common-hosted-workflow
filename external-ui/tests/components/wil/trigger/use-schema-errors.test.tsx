import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { useSchemaErrors } from '@/components/wil/trigger/use-schema-errors';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  age: z.number('Enter a valid number'),
});

type Values = { name: string; age: number };

function Harness({ onValid, initial }: Readonly<{ onValid: () => void; initial: Values }>) {
  const [value, setValue] = useState<Values>(initial);
  const errors = useSchemaErrors(schema, value);
  return (
    <div>
      <label htmlFor="name">Name</label>
      <input id="name" value={value.name} onChange={(e) => setValue({ ...value, name: e.target.value })} />
      <label htmlFor="age">Age</label>
      <input
        id="age"
        value={value.age}
        onChange={(e) => setValue({ ...value, age: Number(e.target.value) })}
        onBlur={() => errors.touch('age')}
      />
      <button type="button" onClick={() => errors.submit(onValid)}>
        Save
      </button>
      {errors.errorFor('name') && <p>{errors.errorFor('name')}</p>}
      {errors.errorFor('age') && <p>{errors.errorFor('age')}</p>}
    </div>
  );
}

describe('useSchemaErrors', () => {
  it('shows nothing before a field is touched or submitted', () => {
    render(<Harness onValid={vi.fn()} initial={{ name: '', age: 1 }} />);

    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Enter a valid number')).not.toBeInTheDocument();
  });

  it('shows every error on submit and does not call onValid', async () => {
    const user = userEvent.setup();
    const onValid = vi.fn();
    render(<Harness onValid={onValid} initial={{ name: '', age: 1 }} />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(onValid).not.toHaveBeenCalled();
  });

  it('shows only the touched field when that field is blurred', async () => {
    const user = userEvent.setup();
    render(<Harness onValid={vi.fn()} initial={{ name: '', age: Number.NaN }} />);

    await user.click(screen.getByLabelText('Age'));
    await user.tab();

    expect(screen.getByText('Enter a valid number')).toBeInTheDocument();
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
  });

  it('clears the error as soon as the value parses again', async () => {
    const user = userEvent.setup();
    render(<Harness onValid={vi.fn()} initial={{ name: '', age: Number.NaN }} />);

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Name is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Name'), 'Ada');

    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
  });

  it('calls onValid only when the value parses', async () => {
    const user = userEvent.setup();
    const onValid = vi.fn();
    render(<Harness onValid={onValid} initial={{ name: 'Ada', age: 36 }} />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onValid).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/required/)).not.toBeInTheDocument();
  });
});
