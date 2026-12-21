import { describe, expect, it } from 'vitest';

import { JUSTIFICATION_MIN_LENGTH, accessRequestFormSchema } from '../../src/lib/access-request-schema';
import { createAccessRequestSchema } from '../../../external-hooks/src/api/schemas/access-request';

describe('accessRequestFormSchema', () => {
  it('exports the server minimum length', () => {
    expect(JUSTIFICATION_MIN_LENGTH).toBe(10);
  });

  const cases: Array<{ justification: string; expected: boolean }> = [
    { justification: '', expected: false },
    { justification: '          ', expected: false },
    { justification: '123456789', expected: false },
    { justification: '  123456789  ', expected: false },
    { justification: '1234567890', expected: true },
    { justification: '  1234567890  ', expected: true },
  ];

  it.each(cases)('$justification -> client verdict $expected', ({ justification, expected }) => {
    expect(accessRequestFormSchema.safeParse({ justification }).success).toBe(expected);
  });

  it.each(cases)(
    '$justification -> parity with the server schema (verdict $expected)',
    ({ justification, expected }) => {
      expect(createAccessRequestSchema.safeParse({ body: { justification } }).success).toBe(expected);
      expect(accessRequestFormSchema.safeParse({ justification }).success).toBe(
        createAccessRequestSchema.safeParse({ body: { justification } }).success,
      );
    },
  );

  it.each(cases.filter((c) => c.expected))('trims $justification in the parsed output', ({ justification }) => {
    const result = accessRequestFormSchema.parse({ justification });
    expect(result.justification).toBe(justification.trim());
  });
});
