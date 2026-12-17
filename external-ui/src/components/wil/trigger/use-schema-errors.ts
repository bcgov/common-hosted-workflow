import { useCallback, useState } from 'react';
import type { z } from 'zod';

/** True when an issue's path is `field` or lies under it (`inputValues.amount` is under `inputValues`). */
function isPathOf(path: readonly PropertyKey[], field: string): boolean {
  const joined = path.map(String).join('.');
  return joined === field || joined.startsWith(`${field}.`);
}

export interface SchemaErrors {
  /**
   * The first message for `field`, or undefined until that field is touched or a submit was tried.
   * `field` is a dotted issue path; a parent such as `inputValues` also matches its children.
   */
  errorFor(field: string): string | undefined;
  /** Marks `field` as touched, so its error shows from now on. */
  touch(field: string): void;
  /** Marks a submit attempt and calls `onValid` only when the value parses. */
  submit(onValid: () => void): void;
}

/**
 * Field-level errors for a lifted-state form, from the same Zod schema the API rules are mirrored by.
 *
 * The value is parsed on every render instead of in an effect, so no state is written during render
 * and a corrected value clears its error immediately.
 */
export function useSchemaErrors(schema: z.ZodType, value: unknown): SchemaErrors {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [attempted, setAttempted] = useState(false);

  const parsed = schema.safeParse(value);

  const errorFor = useCallback(
    (field: string): string | undefined => {
      if (!attempted && touched[field] !== true) return undefined;
      if (parsed.success) return undefined;
      return parsed.error.issues.find((issue) => isPathOf(issue.path, field))?.message;
    },
    [attempted, touched, parsed],
  );

  const touch = useCallback((field: string) => {
    setTouched((prev) => (prev[field] === true ? prev : { ...prev, [field]: true }));
  }, []);

  const submit = useCallback(
    (onValid: () => void) => {
      setAttempted(true);
      const result = schema.safeParse(value);
      if (result.success) onValid();
    },
    [schema, value],
  );

  return { errorFor, touch, submit };
}
