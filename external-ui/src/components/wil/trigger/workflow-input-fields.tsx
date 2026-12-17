import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { WilInputField } from '../../../services/backend/trigger-types';
import { NO_AUTOFILL } from './no-autofill';
import { FieldError, Select } from './trigger-shared';
import { formatInputValue, isParseError, parseInputValue, pruneInputValues } from './workflow-input-utils';

interface WorkflowInputFieldsProps {
  idPrefix: string;
  schema: WilInputField[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  /** Error to show for an input, by field name; the form decides when errors are visible. */
  errorFor?: (name: string) => string | undefined;
  onFieldBlur?: (name: string) => void;
}

interface FieldControlProps {
  id: string;
  field: WilInputField;
  text: string;
  onChange: (text: string) => void;
  onBlur?: () => void;
  error?: string;
}

/** The editor widget for one field, chosen by its declared type. */
function FieldControl({ id, field, text, onChange, onBlur, error }: Readonly<FieldControlProps>) {
  const invalid = {
    onBlur,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };

  if (field.type === 'boolean') {
    return (
      <Select id={id} value={text} onChange={onChange} onBlur={onBlur} error={error}>
        <option value="">Not set</option>
        <option value="true">true</option>
        <option value="false">false</option>
      </Select>
    );
  }

  if (field.type === 'object' || field.type === 'array') {
    return (
      <Textarea
        id={id}
        rows={3}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono text-xs"
        {...invalid}
        {...NO_AUTOFILL}
      />
    );
  }

  return (
    <Input
      id={id}
      type={field.type === 'number' ? 'number' : 'text'}
      value={text}
      onChange={(e) => onChange(e.target.value)}
      {...invalid}
      {...NO_AUTOFILL}
    />
  );
}

/**
 * One editor per field declared on the selected WIL Trigger node.
 *
 * Text that does not parse is kept as the field's value, so the form's schema sees it and blocks the
 * save instead of quietly saving the previous value.
 */
export function WorkflowInputFields({
  idPrefix,
  schema,
  values,
  onChange,
  errorFor,
  onFieldBlur,
}: Readonly<WorkflowInputFieldsProps>) {
  // Keep raw text per field so half-typed JSON/numbers aren't clobbered by re-formatting.
  const [raw, setRaw] = useState<Record<string, string>>(() =>
    Object.fromEntries(schema.map((field) => [field.name, formatInputValue(field.type, values[field.name])])),
  );

  if (schema.length === 0) return null;

  function update(field: WilInputField, text: string) {
    setRaw((prev) => ({ ...prev, [field.name]: text }));
    const parsed = parseInputValue(field.type, text);
    // Half-typed text becomes the value so the schema can report it and refuse the save.
    const value = isParseError(parsed) ? text : parsed;
    onChange(pruneInputValues(schema, { ...values, [field.name]: value }));
  }

  return (
    <fieldset className="space-y-3 rounded-lg border border-border-strong bg-surface-subtle px-3.5 py-3">
      <legend className="px-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        Workflow inputs
      </legend>
      {schema.map((field) => {
        const id = `${idPrefix}-input-${field.name}`;
        const text = raw[field.name] ?? '';
        const error = errorFor?.(field.name);
        return (
          <div key={field.name} className="space-y-1.5">
            <Label htmlFor={id}>
              {field.name} <span className="text-xs font-normal text-muted-foreground">({field.type})</span>
            </Label>
            <FieldControl
              id={id}
              field={field}
              text={text}
              error={error}
              onChange={(t) => update(field, t)}
              onBlur={() => onFieldBlur?.(field.name)}
            />
            <FieldError id={`${id}-error`} message={error} />
          </div>
        );
      })}
    </fieldset>
  );
}
