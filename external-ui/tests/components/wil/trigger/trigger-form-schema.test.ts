import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  chefsTriggerFormSchema,
  createButtonTriggerFormSchema,
} from '../../../../src/components/wil/trigger/trigger-form-schema';
import { payloadToCreateBody, payloadToUpdateBody } from '../../../../src/services/backend/trigger-mappers';
import type {
  ButtonTriggerPayload,
  ChefsFormTriggerPayload,
  WilInputField,
} from '../../../../src/services/backend/trigger-types';
import { createTriggerSchema, updateTriggerSchema } from '../../../../../external-hooks/src/api/schemas/trigger';

const ACTOR_ID = 'user@example.com';
const WORKFLOW_ID_36 = 'w'.repeat(36);
const WORKFLOW_ID_37 = 'w'.repeat(37);

const MISSING_TARGET = 'Select a workflow';
const TARGET_TOO_LONG = 'Workflow identifiers must be 36 characters or fewer';
const MISSING_ACTOR_TYPE = 'Select an actor type';
const WILDCARD = "'*' can only be used when Allowed Actors Type is All";
const MISSING_BUTTON_TEXT = 'Button text is required';
const MISSING_CREDENTIAL = 'Select a CHEFS credential';

const VALID_CHEFS: ChefsFormTriggerPayload = {
  type: 'chefs-form',
  targetKind: 'n8n-node',
  targetWorkflowId: WORKFLOW_ID_36,
  targetNodeId: 'node-1',
  n8nCredentialId: 'credential-1',
  formId: 'form-1',
  formName: 'Access request',
  baseUrl: 'https://chefs.example.com',
  apiKey: '',
  allowedActors: '',
  allowedActorsType: 'role',
};

const VALID_BUTTON: ButtonTriggerPayload = {
  type: 'button',
  targetKind: 'n8n-node',
  targetWorkflowId: WORKFLOW_ID_36,
  targetNodeId: 'node-1',
  inputValues: {},
  buttonText: 'Request access',
  allowedActors: '',
  allowedActorsType: 'role',
};

const NUMBER_SCHEMA: WilInputField[] = [{ name: 'count', type: 'number' }];

type ParseResult = z.ZodSafeParseResult<unknown>;

/** The message reported at `path`, or undefined when the value parses. */
function messageAt(result: ParseResult, path: (string | number)[]): string | undefined {
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path.join('.') === path.join('.'))?.message;
}

function expectIssueAt(result: ParseResult, path: (string | number)[], message: string) {
  expect(result.success).toBe(false);
  expect(messageAt(result, path)).toBe(message);
}

describe('chefsTriggerFormSchema', () => {
  it('accepts a complete payload', () => {
    expect(chefsTriggerFormSchema.safeParse(VALID_CHEFS).success).toBe(true);
  });

  it('ignores keys it does not know about', () => {
    const withExtra = { ...VALID_CHEFS, skipChefsSubmission: true, tenantId: 'tenant-1' };
    expect(chefsTriggerFormSchema.safeParse(withExtra).success).toBe(true);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('reports a %s workflow id on targetWorkflowId', (_label, targetWorkflowId) => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, targetWorkflowId });
    expectIssueAt(parsed, ['targetWorkflowId'], MISSING_TARGET);
  });

  it('reports an over-long workflow id', () => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, targetWorkflowId: WORKFLOW_ID_37 });
    expectIssueAt(parsed, ['targetWorkflowId'], TARGET_TOO_LONG);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('reports a %s node id on targetNodeId', (_label, targetNodeId) => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, targetNodeId });
    expectIssueAt(parsed, ['targetNodeId'], MISSING_TARGET);
  });

  it('reports an over-long node id', () => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, targetNodeId: WORKFLOW_ID_37 });
    expectIssueAt(parsed, ['targetNodeId'], TARGET_TOO_LONG);
  });

  it('accepts a trimmed workflow id', () => {
    expect(
      chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, targetWorkflowId: `  ${WORKFLOW_ID_36}  ` }).success,
    ).toBe(true);
  });

  it('reports an empty actor type', () => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActorsType: '' });
    expectIssueAt(parsed, ['allowedActorsType'], MISSING_ACTOR_TYPE);
  });

  it.each(['all', 'role', 'user', 'group', 'other'] as const)('accepts the %s actor type', (allowedActorsType) => {
    expect(chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActorsType }).success).toBe(true);
  });

  it.each([
    ['bare wildcard', '*'],
    ['wildcard inside a list', 'a@x.ca, *'],
  ])('rejects a %s when the actor type is role', (_label, allowedActors) => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActors, allowedActorsType: 'role' });
    expectIssueAt(parsed, ['allowedActors'], WILDCARD);
  });

  it.each([
    ['bare wildcard', '*'],
    ['wildcard inside a list', 'a@x.ca, *'],
  ])('rejects a %s when the actor type is empty', (_label, allowedActors) => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActors, allowedActorsType: '' });
    expect(parsed.success).toBe(false);
  });

  it('accepts a wildcard when the actor type is all', () => {
    const parsed = chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActors: '*', allowedActorsType: 'all' });
    expect(parsed.success).toBe(true);
  });

  it('allows empty allowed actors', () => {
    expect(
      chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, allowedActors: '', allowedActorsType: 'role' }).success,
    ).toBe(true);
  });

  it('requires a credential', () => {
    expectIssueAt(
      chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, n8nCredentialId: '' }),
      ['n8nCredentialId'],
      MISSING_CREDENTIAL,
    );
    expectIssueAt(
      chefsTriggerFormSchema.safeParse({ ...VALID_CHEFS, n8nCredentialId: '   ' }),
      ['n8nCredentialId'],
      MISSING_CREDENTIAL,
    );
  });
});

describe('createButtonTriggerFormSchema', () => {
  it('accepts a complete payload', () => {
    expect(createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse(VALID_BUTTON).success).toBe(true);
  });

  it('ignores keys it does not know about', () => {
    const withExtra = { ...VALID_BUTTON, tenantId: 'tenant-1' };
    expect(createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse(withExtra).success).toBe(true);
  });

  it('requires button text', () => {
    expectIssueAt(
      createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({ ...VALID_BUTTON, buttonText: '' }),
      ['buttonText'],
      MISSING_BUTTON_TEXT,
    );
    expectIssueAt(
      createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({ ...VALID_BUTTON, buttonText: '   ' }),
      ['buttonText'],
      MISSING_BUTTON_TEXT,
    );
  });

  it('reports a missing workflow id', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({ ...VALID_BUTTON, targetWorkflowId: '' });
    expectIssueAt(parsed, ['targetWorkflowId'], MISSING_TARGET);
  });

  it('reports an over-long node id', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
      ...VALID_BUTTON,
      targetNodeId: WORKFLOW_ID_37,
    });
    expectIssueAt(parsed, ['targetNodeId'], TARGET_TOO_LONG);
  });

  it('reports an empty actor type', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({ ...VALID_BUTTON, allowedActorsType: '' });
    expectIssueAt(parsed, ['allowedActorsType'], MISSING_ACTOR_TYPE);
  });

  it('rejects a wildcard actor with a non-all actor type', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
      ...VALID_BUTTON,
      allowedActors: 'a@x.ca, *',
      allowedActorsType: 'role',
    });
    expectIssueAt(parsed, ['allowedActors'], WILDCARD);
  });

  it('does not require button text for the wildcard-free all actor type', () => {
    expect(
      createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
        ...VALID_BUTTON,
        allowedActors: '*',
        allowedActorsType: 'all',
      }).success,
    ).toBe(true);
  });

  it('validates input values against the declared fields', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
      ...VALID_BUTTON,
      inputValues: { count: 'abc' },
    });
    expectIssueAt(parsed, ['inputValues', 'count'], 'Enter a valid number');
  });

  it('reports half-typed JSON on the input field', () => {
    const parsed = createButtonTriggerFormSchema([{ name: 'payload', type: 'object' }]).safeParse({
      ...VALID_BUTTON,
      inputValues: { payload: '{' },
    });
    expectIssueAt(parsed, ['inputValues', 'payload'], 'Enter valid JSON');
  });

  it('accepts a JSON object with an error key', () => {
    const parsed = createButtonTriggerFormSchema([{ name: 'payload', type: 'object' }]).safeParse({
      ...VALID_BUTTON,
      inputValues: { payload: { error: 'x' } },
    });
    expect(parsed.success).toBe(true);
  });

  it('ignores input values for fields the node no longer declares', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
      ...VALID_BUTTON,
      inputValues: { retired: 'abc' },
    });
    expect(parsed.success).toBe(true);
  });

  it('treats unset input values as fine', () => {
    const parsed = createButtonTriggerFormSchema(NUMBER_SCHEMA).safeParse({
      ...VALID_BUTTON,
      inputValues: { count: '' },
    });
    expect(parsed.success).toBe(true);
  });
});

interface ParityCase {
  name: string;
  chefs: Partial<ChefsFormTriggerPayload>;
  button: Partial<ButtonTriggerPayload>;
  expected: boolean;
}

const parityCases: ParityCase[] = [
  { name: 'complete payload', chefs: {}, button: {}, expected: true },
  {
    name: 'missing workflow id',
    chefs: { targetWorkflowId: undefined },
    button: { targetWorkflowId: undefined },
    expected: false,
  },
  { name: 'empty workflow id', chefs: { targetWorkflowId: '' }, button: { targetWorkflowId: '' }, expected: false },
  {
    name: 'blank workflow id',
    chefs: { targetWorkflowId: '   ' },
    button: { targetWorkflowId: '   ' },
    expected: false,
  },
  {
    name: '36-character workflow id',
    chefs: { targetWorkflowId: WORKFLOW_ID_36 },
    button: { targetWorkflowId: WORKFLOW_ID_36 },
    expected: true,
  },
  {
    name: '37-character workflow id',
    chefs: { targetWorkflowId: WORKFLOW_ID_37 },
    button: { targetWorkflowId: WORKFLOW_ID_37 },
    expected: false,
  },
  { name: 'missing node id', chefs: { targetNodeId: undefined }, button: { targetNodeId: undefined }, expected: false },
  { name: 'empty node id', chefs: { targetNodeId: '' }, button: { targetNodeId: '' }, expected: false },
  { name: 'blank node id', chefs: { targetNodeId: '   ' }, button: { targetNodeId: '   ' }, expected: false },
  {
    name: '36-character node id',
    chefs: { targetNodeId: WORKFLOW_ID_36 },
    button: { targetNodeId: WORKFLOW_ID_36 },
    expected: true,
  },
  {
    name: '37-character node id',
    chefs: { targetNodeId: WORKFLOW_ID_37 },
    button: { targetNodeId: WORKFLOW_ID_37 },
    expected: false,
  },
  { name: 'all actor type', chefs: { allowedActorsType: 'all' }, button: { allowedActorsType: 'all' }, expected: true },
  {
    name: 'role actor type',
    chefs: { allowedActorsType: 'role' },
    button: { allowedActorsType: 'role' },
    expected: true,
  },
  {
    name: 'user actor type',
    chefs: { allowedActorsType: 'user' },
    button: { allowedActorsType: 'user' },
    expected: true,
  },
  {
    name: 'group actor type',
    chefs: { allowedActorsType: 'group' },
    button: { allowedActorsType: 'group' },
    expected: true,
  },
  {
    name: 'other actor type',
    chefs: { allowedActorsType: 'other' },
    button: { allowedActorsType: 'other' },
    expected: true,
  },
  { name: 'empty actor type', chefs: { allowedActorsType: '' }, button: { allowedActorsType: '' }, expected: false },
  {
    name: 'wildcard with all',
    chefs: { allowedActors: '*', allowedActorsType: 'all' },
    button: { allowedActors: '*', allowedActorsType: 'all' },
    expected: true,
  },
  {
    name: 'wildcard with role',
    chefs: { allowedActors: '*', allowedActorsType: 'role' },
    button: { allowedActors: '*', allowedActorsType: 'role' },
    expected: false,
  },
  {
    name: 'wildcard in a list with role',
    chefs: { allowedActors: 'a@x.ca, *', allowedActorsType: 'role' },
    button: { allowedActors: 'a@x.ca, *', allowedActorsType: 'role' },
    expected: false,
  },
  {
    name: 'empty actors with role',
    chefs: { allowedActors: '', allowedActorsType: 'role' },
    button: { allowedActors: '', allowedActorsType: 'role' },
    expected: true,
  },
];

describe.each(parityCases)('parity: $name', ({ chefs, button, expected }) => {
  it('client and server agree on create and update', () => {
    const chefsPayload = { ...VALID_CHEFS, ...chefs };
    const buttonPayload = { ...VALID_BUTTON, ...button };

    expect(chefsTriggerFormSchema.safeParse(chefsPayload).success).toBe(expected);
    expect(createButtonTriggerFormSchema([]).safeParse(buttonPayload).success).toBe(expected);

    expect(createTriggerSchema.safeParse({ body: payloadToCreateBody(chefsPayload, ACTOR_ID) }).success).toBe(expected);
    expect(createTriggerSchema.safeParse({ body: payloadToCreateBody(buttonPayload, ACTOR_ID) }).success).toBe(
      expected,
    );

    expect(
      updateTriggerSchema.safeParse({ params: { triggerId: 't1' }, body: payloadToUpdateBody(chefsPayload, ACTOR_ID) })
        .success,
    ).toBe(expected);
    expect(
      updateTriggerSchema.safeParse({ params: { triggerId: 't1' }, body: payloadToUpdateBody(buttonPayload, ACTOR_ID) })
        .success,
    ).toBe(expected);
  });
});
