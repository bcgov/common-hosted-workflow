import type { WilInputField, WilInputFieldType } from '../../../services/backend/trigger-types';

/** Text shown in the editor for a stored value. */
export function formatInputValue(type: WilInputFieldType, value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (type === 'object' || type === 'array' || typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}

/** Editor text that is not valid for the field's declared type. */
export class ParseError {
  error: string;

  constructor(error: string) {
    this.error = error;
  }
}

/** An unset value, a parse error, or the parsed value. */
export type ParsedInputValue = undefined | ParseError | string | number | boolean | object;

function parseNumberValue(text: string): number | ParseError {
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : new ParseError('Enter a valid number');
}

function parseBooleanValue(text: string): boolean | ParseError {
  if (text === 'true') return true;
  if (text === 'false') return false;
  return new ParseError('Choose true or false');
}

function parseJsonValue(type: 'object' | 'array', text: string): object | ParseError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return new ParseError('Enter valid JSON');
  }
  if (type === 'array') {
    return Array.isArray(parsed) ? parsed : new ParseError('Enter a JSON array');
  }
  const isPlainObject = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  return isPlainObject ? (parsed as object) : new ParseError('Enter a JSON object');
}

/**
 * Converts editor text to the typed value the backend validates.
 * Returns `undefined` for "unset" and `{ error }` for text that is not valid for the type.
 */
export function parseInputValue(type: WilInputFieldType, raw: string): ParsedInputValue {
  const text = raw.trim();
  if (text === '') return undefined;
  switch (type) {
    case 'number':
      return parseNumberValue(text);
    case 'boolean':
      return parseBooleanValue(text);
    case 'object':
    case 'array':
      return parseJsonValue(type, text);
    default:
      return raw;
  }
}

export function isParseError(value: unknown): value is ParseError {
  return value instanceof ParseError;
}

/** Mirrors the server's type check in `external-hooks/src/api/helpers/wil-trigger-node.ts`. */
function matchesType(type: WilInputFieldType, value: unknown): boolean {
  switch (type) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'array':
      return Array.isArray(value);
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    default:
      return typeof value === 'string';
  }
}

/**
 * Error for a stored input value, or `undefined` when it is unset or matches the declared type.
 * Text that does not parse for its type reports why; parseable text is still the wrong type.
 */
export function validateInputValue(field: WilInputField, value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') {
    if (field.type === 'string') return undefined;
    const parsed = parseInputValue(field.type, value);
    return isParseError(parsed) ? parsed.error : `Must be of type ${field.type}`;
  }
  return matchesType(field.type, value) ? undefined : `Must be of type ${field.type}`;
}

/** Drops unset values and values for fields the node no longer declares. */
export function pruneInputValues(schema: WilInputField[], values: Record<string, unknown>): Record<string, unknown> {
  const declared = new Set(schema.map((field) => field.name));
  return Object.fromEntries(
    Object.entries(values).filter(([key, value]) => declared.has(key) && value !== undefined && value !== ''),
  );
}
