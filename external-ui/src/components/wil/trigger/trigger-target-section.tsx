import { IconInfoCircle } from '@tabler/icons-react';
import { Label } from '@/components/ui/label';
import { extractErrorMessage } from '../../shared/error-utils';
import type {
  TriggerTargetStatus,
  TriggerType,
  WilInputField,
  WilTriggerTarget,
} from '../../../services/backend/trigger-types';
import { FieldError, Select } from './trigger-shared';
import { useTriggerTargets } from './use-trigger-targets';
import { WorkflowInputFields } from './workflow-input-fields';

export const targetOptionValue = (workflowId: string, nodeId: string) => `${workflowId}/${nodeId}`;

export const targetOptionLabel = (target: WilTriggerTarget) =>
  target.label === target.workflowName ? target.workflowName : `${target.label} — ${target.workflowName}`;

const STATUS_MESSAGES: Record<Exclude<TriggerTargetStatus, 'live'>, string> = {
  unpublished: 'The saved workflow is no longer published. Publish it again or choose another workflow.',
  'missing-node': 'The WIL Trigger node was removed from the saved workflow. Add it back or choose another workflow.',
};

interface TriggerTargetSectionProps {
  idPrefix: string;
  tenantId: string;
  source: TriggerType;
  workflowId: string;
  nodeId: string;
  /** Typed input values; only edited for button triggers. */
  inputValues?: Record<string, unknown>;
  /** Live status of the saved target (edit mode). */
  savedStatus?: TriggerTargetStatus | null;
  /** Error for the workflow selection; the select covers both the workflow and the node id. */
  targetError?: string;
  /** Called when the select loses focus, so the caller can show `targetError`. */
  onTargetBlur?: () => void;
  /** One call per selection (with the node's input schema) so callers can update everything in a single state change. */
  onTargetChange: (workflowId: string, nodeId: string, inputSchema: WilInputField[]) => void;
  onInputValuesChange?: (values: Record<string, unknown>) => void;
  /** Error for a workflow input, by field name (button triggers). */
  inputErrorFor?: (name: string) => string | undefined;
  onInputBlur?: (name: string) => void;
}

/**
 * Chooses what a trigger runs: a published workflow with a WIL Trigger node (internal, authenticated).
 */
export function TriggerTargetSection({
  idPrefix,
  tenantId,
  source,
  workflowId,
  nodeId,
  inputValues = {},
  savedStatus,
  targetError,
  onTargetBlur,
  onTargetChange,
  onInputValuesChange,
  inputErrorFor,
  onInputBlur,
}: Readonly<TriggerTargetSectionProps>) {
  const targetsQuery = useTriggerTargets(tenantId, source);
  const targets = targetsQuery.data?.data ?? [];
  const featureOff = targetsQuery.data?.enabled === false;

  const selectedValue = workflowId && nodeId ? targetOptionValue(workflowId, nodeId) : '';
  const selected = targets.find((target) => targetOptionValue(target.workflowId, target.nodeId) === selectedValue);
  const savedMissing = Boolean(selectedValue) && !selected && !targetsQuery.isPending;
  const statusMessage = savedStatus && savedStatus !== 'live' ? STATUS_MESSAGES[savedStatus] : null;

  function selectTarget(value: string) {
    const target = targets.find((t) => targetOptionValue(t.workflowId, t.nodeId) === value);
    if (!target) return;
    onTargetChange(target.workflowId, target.nodeId, target.inputSchema);
  }

  if (featureOff) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-[#f0b8b5] bg-[#fdf1f0] px-3.5 py-3">
        <IconInfoCircle size={18} className="mt-0.5 shrink-0 text-[#a2312d]" aria-hidden="true" />
        <p className="text-[13px] text-[#474543]">WIL Trigger node invocation is currently disabled.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-target`}>
          Workflow <span className="text-red-500">*</span>
        </Label>
        <Select
          id={`${idPrefix}-target`}
          value={selectedValue}
          onChange={selectTarget}
          onBlur={onTargetBlur}
          error={targetError}
          disabled={targetsQuery.isPending}
        >
          <option value="">{targetsQuery.isPending ? 'Loading workflows...' : 'Select a workflow...'}</option>
          {savedMissing && <option value={selectedValue}>Saved workflow (unavailable)</option>}
          {targets.map((target) => (
            <option
              key={targetOptionValue(target.workflowId, target.nodeId)}
              value={targetOptionValue(target.workflowId, target.nodeId)}
            >
              {targetOptionLabel(target)}
            </option>
          ))}
        </Select>
        <FieldError id={`${idPrefix}-target-error`} message={targetError} />
        {targetsQuery.isError && (
          <p className="text-sm text-red-600">{extractErrorMessage(targetsQuery.error, 'Could not load workflows')}</p>
        )}
        {!targetsQuery.isPending && !targetsQuery.isError && targets.length === 0 && !savedMissing && (
          <p className="text-sm text-muted-foreground">
            No published workflows with a WIL Trigger node accept this trigger type in this project. Add a{' '}
            <strong>WIL Trigger</strong> node to a workflow and publish it.
          </p>
        )}
        {selected?.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
        {(statusMessage || savedMissing) && (
          <p className="text-sm text-[#a2312d]">{statusMessage ?? STATUS_MESSAGES.unpublished}</p>
        )}
      </div>
      {selected && source === 'button' && onInputValuesChange && (
        <WorkflowInputFields
          key={selectedValue}
          idPrefix={idPrefix}
          schema={selected.inputSchema}
          values={inputValues}
          onChange={onInputValuesChange}
          errorFor={inputErrorFor}
          onFieldBlur={onInputBlur}
        />
      )}
      <div className="flex items-start gap-2.5 rounded-lg border border-[#91c4fa] bg-[#f1f8fe] px-3.5 py-3">
        <IconInfoCircle size={18} className="mt-0.5 shrink-0 text-[#255a90]" aria-hidden="true" />
        <p className="text-[13px] text-[#474543]">
          The workflow runs inside n8n with the workflow owner&apos;s credentials, not the triggering person&apos;s. The
          actor&apos;s email, roles and groups are passed to the WIL Trigger node as data. No webhook URL is used.
        </p>
      </div>
    </div>
  );
}
