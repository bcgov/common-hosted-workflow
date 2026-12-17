import { z } from 'zod';

/**
 * Client-side rules for the Request Access form. Keep in step with
 * `external-hooks/src/api/schemas/access-request.ts` so the form rejects
 * exactly what the API would.
 */
export const JUSTIFICATION_MIN_LENGTH = 10;

export const accessRequestFormSchema = z.object({
  justification: z
    .string()
    .trim()
    .min(JUSTIFICATION_MIN_LENGTH, {
      message: `Justification is required and must be at least ${JUSTIFICATION_MIN_LENGTH} characters.`,
    }),
});

export type AccessRequestFormValues = z.infer<typeof accessRequestFormSchema>;
