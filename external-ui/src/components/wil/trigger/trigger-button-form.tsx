import { useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ButtonTriggerPayload, TriggerTargetStatus } from '../../../services/backend/trigger-types';
import { NO_AUTOFILL } from './no-autofill';
import { TriggerTargetSection } from './trigger-target-section';
import { createButtonTriggerFormSchema } from './trigger-form-schema';
import { pruneInputValues } from './workflow-input-utils';
import { useSchemaErrors } from './use-schema-errors';
import { useTriggerTargets } from './use-trigger-targets';
import {
  AllowedActorsField,
  AllowedActorsTypeField,
  FieldError,
  TriggerFormActions,
  allowedActorsPlaceholder,
} from './trigger-shared';

export const DEFAULT_BUTTON: ButtonTriggerPayload = {
  type: 'button',
  targetKind: 'n8n-node',
  targetWorkflowId: '',
  targetNodeId: '',
  inputValues: {},
  buttonText: '',
  allowedActors: '',
  allowedActorsType: '',
};

interface ButtonTriggerFieldsProps {
  tenantId: string;
  /** Live status of the saved target (edit mode only). */
  savedStatus?: TriggerTargetStatus | null;
  value: ButtonTriggerPayload;
  onChange: (v: ButtonTriggerPayload) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
  /** When true, Allowed Actors Type and Allowed Actors fields are read-only (personal project). */
  actorsLocked?: boolean;
}

export function ButtonTriggerFields({
  tenantId,
  savedStatus,
  value,
  onChange,
  onSave,
  onCancel,
  isSaving,
  actorsLocked = false,
}: Readonly<ButtonTriggerFieldsProps>) {
  function set<K extends keyof ButtonTriggerPayload>(key: K, val: ButtonTriggerPayload[K]) {
    onChange({ ...value, [key]: val });
  }

  // The selected target's declared inputs, from the same cached query the workflow select uses.
  const targets = useTriggerTargets(tenantId, 'button').data?.data ?? [];
  const target = targets.find(
    (candidate) => candidate.workflowId === value.targetWorkflowId && candidate.nodeId === value.targetNodeId,
  );
  const inputSchema = useMemo(() => target?.inputSchema ?? [], [target?.inputSchema]);
  const formSchema = useMemo(() => createButtonTriggerFormSchema(inputSchema), [inputSchema]);
  const errors = useSchemaErrors(formSchema, value);

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="btn-text">
          Button Text <span className="text-red-500">*</span>
        </Label>
        <Input
          id="btn-text"
          placeholder="e.g. Submit Disability Application"
          value={value.buttonText}
          onChange={(e) => set('buttonText', e.target.value)}
          onBlur={() => errors.touch('buttonText')}
          aria-invalid={errors.errorFor('buttonText') ? true : undefined}
          aria-describedby={errors.errorFor('buttonText') ? 'btn-text-error' : undefined}
          {...NO_AUTOFILL}
        />
        <FieldError id="btn-text-error" message={errors.errorFor('buttonText')} />
      </div>
      <TriggerTargetSection
        idPrefix="btn"
        tenantId={tenantId}
        source="button"
        workflowId={value.targetWorkflowId ?? ''}
        nodeId={value.targetNodeId ?? ''}
        inputValues={value.inputValues}
        savedStatus={savedStatus}
        targetError={errors.errorFor('targetWorkflowId') ?? errors.errorFor('targetNodeId')}
        onTargetBlur={() => {
          errors.touch('targetWorkflowId');
          errors.touch('targetNodeId');
        }}
        onTargetChange={(targetWorkflowId, targetNodeId, schema) =>
          // Single update: values for fields the new node doesn't declare must not leak into the save.
          onChange({
            ...value,
            targetWorkflowId,
            targetNodeId,
            inputValues: pruneInputValues(schema, value.inputValues ?? {}),
          })
        }
        onInputValuesChange={(inputValues) => set('inputValues', inputValues)}
        inputErrorFor={(name) => errors.errorFor(`inputValues.${name}`)}
        onInputBlur={(name) => errors.touch(`inputValues.${name}`)}
      />
      <div className="grid grid-cols-2 gap-4">
        <AllowedActorsTypeField
          id="btn-actors-type"
          value={value.allowedActorsType}
          onChange={(v) => {
            if (v === 'all') {
              onChange({ ...value, allowedActorsType: 'all', allowedActors: '*' });
            } else {
              onChange({
                ...value,
                allowedActorsType: v,
                allowedActors: value.allowedActorsType === 'all' ? '' : value.allowedActors,
              });
            }
          }}
          onBlur={() => errors.touch('allowedActorsType')}
          error={errors.errorFor('allowedActorsType')}
          disabled={actorsLocked}
        />
        <AllowedActorsField
          id="btn-allowed-actors"
          value={value.allowedActors}
          onChange={(v) => set('allowedActors', v)}
          onBlur={() => errors.touch('allowedActors')}
          error={errors.errorFor('allowedActors')}
          placeholder={allowedActorsPlaceholder(value.allowedActorsType)}
          disabled={actorsLocked || value.allowedActorsType === 'all'}
        />
      </div>
      <TriggerFormActions onSave={() => errors.submit(onSave)} onCancel={onCancel} isSaving={isSaving} />
    </div>
  );
}
