import { IconBolt, IconX } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type {
  ChefsFormTriggerPayload,
  ButtonTriggerPayload,
  TriggerType,
  Trigger,
  TriggerCallbackResponse,
} from '../../../services/backend/trigger-types';
import { TRIGGER_TYPES } from '../../../constants/constants';
import { useIsGoldDr } from '../../../state/session';
import { Select } from './trigger-shared';
import type { FormMode } from './trigger-shared';
import { ChefsFormFields } from './trigger-chefs-form';
import { ButtonTriggerFields } from './trigger-button-form';
import { TriggerChefsPreview } from './trigger-chefs-preview';
import { TriggerButtonResult } from './trigger-button-result';
import type { ButtonCallbackStatus } from './trigger-button-result';

interface TriggerFormPaneProps {
  mode: FormMode;
  triggerType: TriggerType | null;
  onTriggerTypeChange: (t: TriggerType) => void;
  chefsForm: ChefsFormTriggerPayload;
  onChefsFormChange: (v: ChefsFormTriggerPayload) => void;
  buttonForm: ButtonTriggerPayload;
  onButtonFormChange: (v: ButtonTriggerPayload) => void;
  /** Identifies the loaded form; remounts the fields so their validation state starts fresh. */
  formSessionId: number;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
  actorsLocked: boolean;
  selectedTrigger: Trigger | null;
  tenantId: string;
  buttonCallbackStatus: ButtonCallbackStatus;
  buttonCallbackError: Error | null;
  buttonCallbackResponse?: TriggerCallbackResponse | null;
  /** Bumped on every Run click so the CHEFS preview remounts with a fresh form. */
  chefsPreviewRunId?: number;
}

export function TriggerFormPane({
  mode,
  triggerType,
  onTriggerTypeChange,
  chefsForm,
  onChefsFormChange,
  buttonForm,
  onButtonFormChange,
  formSessionId,
  onSave,
  onCancel,
  isSaving,
  actorsLocked,
  selectedTrigger,
  tenantId,
  buttonCallbackStatus,
  buttonCallbackError,
  buttonCallbackResponse = null,
  chefsPreviewRunId = 0,
}: Readonly<TriggerFormPaneProps>) {
  const isGoldDr = useIsGoldDr();

  if (mode === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-center py-16">
        <div className="rounded-full bg-[var(--bc-surface)] p-4">
          <IconBolt size={28} className="text-[var(--bc-muted)]" aria-hidden="true" />
        </div>
        <p className="text-sm text-[var(--bc-muted)]">Select a trigger from the list to view details.</p>
      </div>
    );
  }

  if (mode === 'view' && selectedTrigger?.config.type === TRIGGER_TYPES.CHEFS_FORM) {
    if (isGoldDr) {
      return (
        <p className="py-16 text-center text-sm text-[var(--bc-muted)]">
          This form cannot be submitted while the service runs on the disaster-recovery site.
        </p>
      );
    }

    return (
      <TriggerChefsPreview
        key={`${selectedTrigger.id}-${chefsPreviewRunId}`}
        trigger={selectedTrigger}
        tenantId={tenantId}
      />
    );
  }

  if (mode === 'view' && selectedTrigger?.config.type === TRIGGER_TYPES.BUTTON) {
    return (
      <TriggerButtonResult
        status={buttonCallbackStatus}
        error={buttonCallbackError}
        response={buttonCallbackResponse}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="trigger-type">
          Trigger Type {mode === 'create' && <span className="text-red-500">*</span>}
        </Label>
        <Select
          id="trigger-type"
          value={triggerType ?? ''}
          onChange={(v) => onTriggerTypeChange(v as TriggerType)}
          disabled={mode === 'edit'}
        >
          <option value="" disabled>
            Select a trigger type...
          </option>
          <option value={TRIGGER_TYPES.CHEFS_FORM}>CHEFS Form</option>
          <option value={TRIGGER_TYPES.BUTTON}>Button</option>
        </Select>
      </div>
      {triggerType === TRIGGER_TYPES.CHEFS_FORM && (
        <ChefsFormFields
          key={formSessionId}
          tenantId={tenantId}
          savedStatus={mode === 'edit' ? selectedTrigger?.targetStatus : null}
          value={chefsForm}
          onChange={onChefsFormChange}
          onSave={onSave}
          onCancel={onCancel}
          isSaving={isSaving}
          actorsLocked={actorsLocked}
        />
      )}
      {triggerType === TRIGGER_TYPES.BUTTON && (
        <ButtonTriggerFields
          key={formSessionId}
          tenantId={tenantId}
          savedStatus={mode === 'edit' ? selectedTrigger?.targetStatus : null}
          value={buttonForm}
          onChange={onButtonFormChange}
          onSave={onSave}
          onCancel={onCancel}
          isSaving={isSaving}
          actorsLocked={actorsLocked}
        />
      )}
      {!triggerType && (
        <div className="flex justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            className="border-[#013366] text-[#013366] hover:bg-[#013366]/5"
            onClick={onCancel}
          >
            <IconX size={16} aria-hidden="true" />
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
