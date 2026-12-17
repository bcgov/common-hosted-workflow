import { z } from 'zod';
import { splitActors } from '../../../services/backend/trigger-mappers';
import type { TriggerActorType, WilInputField } from '../../../services/backend/trigger-types';
import { validateInputValue } from './workflow-input-utils';

/**
 * Client-side rules for the Trigger forms. Keep in step with
 * `external-hooks/src/api/schemas/trigger.ts` and the input value check in
 * `external-hooks/src/api/helpers/wil-trigger-node.ts` so the form rejects
 * exactly what the API would.
 *
 * The schemas take the whole trigger payload, so extra keys are ignored.
 */

const MAX_TARGET_ID_LENGTH = 36;
const MISSING_TARGET = 'Select a workflow';
const TARGET_TOO_LONG = `Workflow identifiers must be ${MAX_TARGET_ID_LENGTH} characters or fewer`;
const MISSING_ACTOR_TYPE = 'Select an actor type';
const MISSING_BUTTON_TEXT = 'Button text is required';
const MISSING_CREDENTIAL = 'Select a CHEFS credential';
const WILDCARD_WITHOUT_ALL = "'*' can only be used when Allowed Actors Type is All";

/** Mirrors `TRIGGER_ACTOR_TYPES` in `external-hooks/src/api/constants/enum.ts`. */
const ACTOR_TYPES = ['all', 'role', 'user', 'group', 'other'] as const;

/** `targetWorkflowId`/`targetNodeId` are optional on the payload, so undefined reads as "not selected". */
const targetId = z.preprocess(
  (value) => (typeof value === 'string' ? value : ''),
  z.string().trim().min(1, MISSING_TARGET).max(MAX_TARGET_ID_LENGTH, TARGET_TOO_LONG),
);

const allowedActorsType = z.enum(ACTOR_TYPES, { message: MISSING_ACTOR_TYPE });

/** Fields shared by both trigger forms; the API sends them as the request body target and actor fields. */
const sharedFields = {
  targetWorkflowId: targetId,
  targetNodeId: targetId,
  allowedActorsType,
  allowedActors: z.string(),
};

/** `*` means "everyone", so it is only valid with the `all` actor type. */
function rejectWildcardWithoutAll(
  payload: { allowedActors: string; allowedActorsType: TriggerActorType },
  ctx: z.RefinementCtx,
): void {
  if (payload.allowedActorsType === 'all') return;
  if (!splitActors(payload.allowedActors).includes('*')) return;
  ctx.addIssue({ code: 'custom', message: WILDCARD_WITHOUT_ALL, path: ['allowedActors'] });
}

/** POST/PUT /ui-api/wil/triggers for a CHEFS form trigger. */
export const chefsTriggerFormSchema = z
  .object({
    ...sharedFields,
    /** Server-side rule: the form is resolved from this n8n credential. */
    n8nCredentialId: z.string().trim().min(1, MISSING_CREDENTIAL),
  })
  .superRefine(rejectWildcardWithoutAll);

/**
 * POST/PUT /ui-api/wil/triggers for a button trigger.
 * `inputSchema` is the selected target node's declared inputs; unknown or unset values are fine.
 */
export function createButtonTriggerFormSchema(inputSchema: WilInputField[]) {
  return z
    .object({
      ...sharedFields,
      buttonText: z.string().trim().min(1, MISSING_BUTTON_TEXT),
      inputValues: z.record(z.string(), z.unknown()).optional(),
    })
    .superRefine((payload, ctx) => {
      rejectWildcardWithoutAll(payload, ctx);
      const values = payload.inputValues;
      if (values === undefined || values === null) return;
      for (const field of inputSchema) {
        const message = validateInputValue(field, values[field.name]);
        if (message !== undefined) {
          ctx.addIssue({ code: 'custom', message, path: ['inputValues', field.name] });
        }
      }
    });
}
