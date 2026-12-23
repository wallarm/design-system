// Typed filter tokens. Ours (R341): a `filter` token carries `[field, operator, value]`
// as JSON, checked against fields shaped like the DS FilterInput's `FieldMetadata`.
import { isISODate } from '../../date/plainDate';
import type { Token } from '../../text/textEditor';
import {
  defaultCodec,
  normalizeValue,
  type TokenCodec,
  type TokenInputValue,
} from './tokenInputModel';

/**
 * A filter field's value type, as DS FilterInput's `FieldType`.
 * @experimental
 */
type FieldType = 'string' | 'integer' | 'float' | 'boolean' | 'date' | 'enum';

/**
 * A field filter tokens may name. A DS FilterInput `FieldMetadata` is one.
 * @experimental
 */
type FilterField = {
  name: string;
  label: string;
  type: FieldType;
  /** The operators it takes. Defaults to `['=']`. */
  operators?: readonly string[];
  /** Its allowed values (case-insensitive), or only suggestions with `strictValues: false`. */
  options?: readonly string[];
  strictValues?: boolean;
  /** Returns `true` when a value is invalid (DS's contract). Replaces the type and options checks. */
  validate?: (value: string) => boolean;
};

/**
 * A filter token's field, scalar operator and value.
 * @experimental
 */
type FilterTokenParts = { field: string; operator: string; value: string };

// The grammar's operators, longest first; `:` is written for `=`.
const OPERATORS = ['!=', '>=', '<=', ':', '>', '<'] as const;
const STOP = new Set([':', '!', '<', '>', '=', '"']);
const isSpace = (char: string | undefined) => char !== undefined && /\s/.test(char);

/**
 * Why a filter doesn't fit its fields; empty when it does.
 * @experimental
 */
function filterTokenProblems(parts: FilterTokenParts, fields: readonly FilterField[]): string[] {
  const { field: name, operator, value } = parts;
  const field = fields.find(f => f.name === name);
  if (!field) {
    return [`unknown field "${name}"`];
  }
  const problems: string[] = [];
  if (!(field.operators ?? ['=']).includes(operator)) {
    problems.push(`"${operator}" is not an operator of ${field.label}`);
  }
  // DS validation order: a custom validator replaces the type and options checks.
  if (field.validate) {
    if (field.validate(value)) {
      problems.push(`"${value}" is not valid for ${field.label}`);
    }
    return problems;
  }
  const v = value.trim();
  if (field.type === 'integer' && !/^-?\d+$/.test(v)) {
    problems.push(`"${value}" is not a whole number`);
  } else if (field.type === 'float' && (v === '' || !Number.isFinite(Number(v)))) {
    problems.push(`"${value}" is not a number`);
  } else if (field.type === 'boolean' && !/^(true|false)$/i.test(v)) {
    problems.push(`"${value}" is not true or false`);
  } else if (field.type === 'date' && !isISODate(v)) {
    problems.push(`"${value}" is not a date (YYYY-MM-DD)`);
  } else if (
    field.strictValues !== false &&
    field.options?.length &&
    !field.options.some(option => option.toLowerCase() === v.toLowerCase())
  ) {
    problems.push(`"${value}" is not one of ${field.label}'s values`);
  }
  return problems;
}

/**
 * A filter as a token labelled `Field operator value`, `unresolved` when it doesn't fit its fields.
 * @experimental
 */
function filterToken(parts: FilterTokenParts, fields: readonly FilterField[]): Token {
  const { field, operator, value } = parts;
  const label = fields.find(f => f.name === field)?.label ?? field;
  const token: Token = {
    type: 'filter',
    value: JSON.stringify([field, operator, value]),
    label: `${label} ${operator} ${value}`,
  };
  return filterTokenProblems(parts, fields).length ? { ...token, status: 'unresolved' } : token;
}

/**
 * A filter token's parts, or `null` for any other token.
 * @experimental
 */
function filterTokenParts(token: Token): FilterTokenParts | null {
  if (token.type !== 'filter') {
    return null;
  }
  try {
    const parts: unknown = JSON.parse(token.value);
    const [field, operator, value]: unknown[] = Array.isArray(parts) ? parts : [];
    if (
      Array.isArray(parts) &&
      parts.length === 3 &&
      typeof field === 'string' &&
      typeof operator === 'string' &&
      typeof value === 'string'
    ) {
      return { field, operator, value };
    }
  } catch {
    // Not JSON: not a filter token.
  }
  return null;
}

// A trailing backslash is quoted too, or it would escape a link right after the filter.
const quoted = (value: string) =>
  value === '' || /[\s"]|\\$/.test(value) || value.startsWith('=')
    ? `"${value.replace(/[\\"]/g, '\\$&')}"`
    : value;

// Reads one `field<op>value` word at `start`; one forward scan, no backtracking.
// `scan.unclosed` is where a quoted value last ran off the end: a later quote starts in step with
// that scan, so it can't close either, and skipping it keeps the whole parse linear (c0373e43).
function readFilter(
  text: string,
  start: number,
  fields: readonly FilterField[],
  scan: { unclosed: number },
) {
  let index = start;
  while (index < text.length && !STOP.has(text.charAt(index)) && !isSpace(text[index])) {
    index++;
  }
  const name = text.slice(start, index);
  const op = OPERATORS.find(o => text.startsWith(o, index));
  const field = fields.find(f => f.name === name);
  if (!op || !field) {
    return null;
  }
  const operator = op === ':' ? '=' : op;
  if (!(field.operators ?? ['=']).includes(operator)) {
    return null;
  }
  index += op.length;
  let value = '';
  if (text[index] === '"') {
    index++;
    if (index > scan.unclosed) {
      return null;
    }
    const open = index;
    while (index < text.length && text[index] !== '"') {
      if (text[index] === '\\' && index + 1 < text.length) {
        index++;
      }
      value += text[index];
      index++;
    }
    if (index >= text.length) {
      scan.unclosed = open;
      return null;
    }
    index++;
    if (index < text.length && !isSpace(text[index])) {
      return null;
    }
  } else {
    const begin = index;
    while (index < text.length && !isSpace(text[index])) {
      index++;
    }
    value = text.slice(begin, index);
    if (!value) {
      return null;
    }
  }
  return { token: filterToken({ field: name, operator, value }, fields), end: index };
}

/**
 * A codec for filter tokens: `field:value`, `field!=value`, `field>=value`, `field<=value`, `field>value`, `field<value`; a value with a space or quote is `"…"` with `\"`. Only listed fields with an operator they take tokenize; other tokens use `defaultCodec`.
 * @experimental
 */
function filterCodec(fields: readonly FilterField[]): TokenCodec {
  return {
    format(token) {
      const parts = filterTokenParts(token);
      if (!parts) {
        return defaultCodec.format(token);
      }
      const op = parts.operator === '=' ? ':' : parts.operator;
      // Escaped as text, since `parse` reads links first: one in the value isn't a token.
      const text = `${parts.field}${op}${quoted(parts.value)}`;
      return defaultCodec.escape?.(text, undefined) ?? text;
    },
    escape: defaultCodec.escape,
    // Filters are read in the text between links only, so a link whose label holds one stays whole.
    parse(text) {
      const value: TokenInputValue = [];
      for (const segment of defaultCodec.parse(text)) {
        if (typeof segment !== 'string') {
          value.push(segment);
          continue;
        }
        let plain = '';
        let index = 0;
        const scan = { unclosed: Number.POSITIVE_INFINITY };
        while (index < segment.length) {
          const found =
            index === 0 || isSpace(segment[index - 1])
              ? readFilter(segment, index, fields, scan)
              : null;
          if (found) {
            value.push(plain, found.token);
            plain = '';
            index = found.end;
            continue;
          }
          plain += segment[index];
          index++;
        }
        value.push(plain);
      }
      return normalizeValue(value);
    },
  };
}

export {
  type FieldType,
  type FilterField,
  type FilterTokenParts,
  filterCodec,
  filterToken,
  filterTokenParts,
  filterTokenProblems,
};
