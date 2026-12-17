import { describe, expect, it } from 'vitest';
import {
  formatInputValue,
  isParseError,
  parseInputValue,
  pruneInputValues,
  validateInputValue,
} from '../../../../src/components/wil/trigger/workflow-input-utils';
import type { WilInputField, WilInputFieldType } from '../../../../src/services/backend/trigger-types';

function fieldOf(type: WilInputFieldType): WilInputField {
  return { name: 'field', type };
}

describe('parseInputValue', () => {
  it('treats blank text as unset', () => {
    expect(parseInputValue('string', '  ')).toBeUndefined();
  });

  it('parses typed values', () => {
    expect(parseInputValue('number', '4.5')).toBe(4.5);
    expect(parseInputValue('boolean', 'false')).toBe(false);
    expect(parseInputValue('object', '{"a":1}')).toEqual({ a: 1 });
    expect(parseInputValue('array', '[1]')).toEqual([1]);
    expect(parseInputValue('string', ' keep spaces ')).toBe(' keep spaces ');
  });

  it('reports invalid text per type', () => {
    expect(isParseError(parseInputValue('number', 'abc'))).toBe(true);
    expect(isParseError(parseInputValue('boolean', 'yes'))).toBe(true);
    expect(isParseError(parseInputValue('object', '[1]'))).toBe(true);
    expect(isParseError(parseInputValue('array', '{}'))).toBe(true);
    expect(isParseError(parseInputValue('object', '{'))).toBe(true);
  });

  it('does not mistake a parsed {"error": "x"} value for a parse error', () => {
    expect(isParseError(parseInputValue('object', '{"error":"x"}'))).toBe(false);
    expect(isParseError(parseInputValue('object', '{'))).toBe(true);
  });
});

describe('validateInputValue', () => {
  it('treats unset values as fine', () => {
    expect(validateInputValue(fieldOf('number'), undefined)).toBeUndefined();
    expect(validateInputValue(fieldOf('string'), null)).toBeUndefined();
    expect(validateInputValue(fieldOf('object'), '')).toBeUndefined();
  });

  it('accepts values of their declared type', () => {
    expect(validateInputValue(fieldOf('number'), 5)).toBeUndefined();
    expect(validateInputValue(fieldOf('boolean'), false)).toBeUndefined();
    expect(validateInputValue(fieldOf('array'), [1])).toBeUndefined();
    expect(validateInputValue(fieldOf('object'), { error: 'x' })).toBeUndefined();
    expect(validateInputValue(fieldOf('string'), 'a')).toBeUndefined();
  });

  it('reports text that is not valid for its type', () => {
    expect(validateInputValue(fieldOf('number'), 'abc')).toBe('Enter a valid number');
    expect(validateInputValue(fieldOf('object'), '{')).toBe('Enter valid JSON');
  });

  it('reports parseable text or values of the wrong type', () => {
    expect(validateInputValue(fieldOf('array'), '[1]')).toBe('Must be of type array');
    expect(validateInputValue(fieldOf('number'), '5')).toBe('Must be of type number');
    expect(validateInputValue(fieldOf('string'), 5)).toBe('Must be of type string');
    expect(validateInputValue(fieldOf('object'), [1])).toBe('Must be of type object');
  });
});

describe('formatInputValue / pruneInputValues', () => {
  it('formats structured values as JSON and empties as blank', () => {
    expect(formatInputValue('object', { a: 1 })).toBe('{\n  "a": 1\n}');
    expect(formatInputValue('number', 3)).toBe('3');
    expect(formatInputValue('string', undefined)).toBe('');
  });

  it('drops unset and undeclared values', () => {
    expect(pruneInputValues([{ name: 'a', type: 'string' }], { a: 'x', b: 1, c: undefined })).toEqual({ a: 'x' });
    expect(pruneInputValues([{ name: 'a', type: 'string' }], { a: '' })).toEqual({});
  });
});
