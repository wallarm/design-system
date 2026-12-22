import type {
  ChipErrorSegment,
  Condition,
  FieldMetadata,
  FilterInputChipData,
} from '../../../../../components/FilterInput/types';
import { SEGMENT_VARIANT } from '../../FilterInputField/FilterInputChip';
import {
  canBorrowCrossFieldLabel,
  collapseValues,
  findOptionByValue,
  findValueLabelInFields,
  getDateDisplayLabel,
  getInvalidValueIndices,
  getOperatorLabel,
  incompleteTripletError,
  isEmptyFilterValue,
  isNoValueOperator,
  NO_VALUE_PLACEHOLDER,
} from '../../lib';

const INVALID_DATE = 'Invalid Date';
const DATE_RANGE_SEPARATOR = ' – ';
const MULTI_VALUE_SEPARATOR = ', ';
const DEFAULT_FIELD_TYPE = 'string';
const DEFAULT_CONNECTOR = 'and';

const chipId = (i: number) => `chip-${i}`;
const connectorChip = (i: number, variant: 'and' | 'or'): FilterInputChipData =>
  ({ id: `connector-${i}`, variant }) as FilterInputChipData;
const parenChip = (type: 'open' | 'close', counter: number): FilterInputChipData =>
  ({ id: `paren-${type}-${counter}`, variant: type === 'open' ? '(' : ')' }) as FilterInputChipData;

const makeEmptyChip = (i: number, error: boolean): FilterInputChipData =>
  ({
    id: chipId(i),
    variant: 'chip',
    attribute: '',
    operator: '',
    value: '',
    error: error || undefined,
  }) as FilterInputChipData;

/**
 * Resolve a value's display label: prefer the current field's option, otherwise
 * fall back to any other field that defines this value. After changing a chip's
 * field — across data types too (e.g. `application_id = API Console` → field
 * changed to `IP Address`) — the value no longer matches the new field, but its
 * human-readable label still lives on the field it came from, so the chip keeps
 * showing the label instead of the raw value. The fallback returns undefined
 * when no field defines the value, so genuinely freeform values stay raw.
 *
 * The cross-field fallback is gated by `canBorrowCrossFieldLabel`: it only fires
 * for a value that is *foreign* to the current field (fails its type/allowlist).
 * A value that is valid for the current field — e.g. `1` typed into the freeform
 * `total_requests` field — is a genuine entry and is never relabelled from an
 * unrelated field that happens to define the same value (AS-1171).
 */
const resolveValueLabel = (
  value: string | number | boolean | null,
  field: FieldMetadata | undefined,
  fields: FieldMetadata[],
): string | undefined => {
  const own = findOptionByValue(field, value)?.label;
  if (own !== undefined) return own;
  if (!canBorrowCrossFieldLabel(field, value)) return undefined;
  return findValueLabelInFields(value, fields);
};

/** Resolve display value for a single-value condition */
const resolveDisplayValue = (
  condition: Condition,
  field: FieldMetadata | undefined,
  fields: FieldMetadata[],
): string => {
  const raw = String(condition.value ?? '');
  return (
    resolveValueLabel(condition.value as string | number | boolean | null, field, fields) ?? raw
  );
};

/** Build base chip data shared by all condition types */
const buildBaseChip = (i: number, condition: Condition, field: FieldMetadata | undefined) => ({
  id: chipId(i),
  variant: 'chip' as const,
  attribute: field?.label || condition.field,
  ...(field?.description && { attributeDescription: field.description }),
  ...(field?.valueMaxWidth && { valueMaxWidth: field.valueMaxWidth }),
  ...(field?.caretMode && { caretMode: field.caretMode }),
  operator: condition.operator
    ? getOperatorLabel(condition.operator, field?.type || DEFAULT_FIELD_TYPE)
    : undefined,
  ...(condition.disabled && { disabled: true }),
});

/** Build chip for a date range condition (between) */
const buildDateRangeChip = (
  baseChip: ReturnType<typeof buildBaseChip>,
  condition: Condition,
  chipError: ChipErrorSegment | undefined,
): FilterInputChipData => {
  const values = condition.value as Array<string | number | boolean>;
  const parts = values.map(v => getDateDisplayLabel(String(v)));
  const invalidIndices = parts.reduce<number[]>((acc, p, idx) => {
    if (p === INVALID_DATE) acc.push(idx);
    return acc;
  }, []);
  return {
    ...baseChip,
    value: parts.join(DATE_RANGE_SEPARATOR),
    error: chipError || (invalidIndices.length > 0 ? SEGMENT_VARIANT.value : undefined),
    ...(invalidIndices.length > 0 && {
      valueParts: parts,
      valueSeparator: DATE_RANGE_SEPARATOR,
      errorValueIndices: invalidIndices,
    }),
  };
};

/** Build chip for a single date condition */
const buildDateChip = (
  baseChip: ReturnType<typeof buildBaseChip>,
  condition: Condition,
  chipError: ChipErrorSegment | undefined,
): FilterInputChipData => {
  const displayValue = getDateDisplayLabel(String(condition.value ?? ''));
  return {
    ...baseChip,
    value: displayValue,
    error: chipError || (displayValue === INVALID_DATE ? SEGMENT_VARIANT.value : undefined),
  };
};

/** Build chip for a multi-value condition (in, not_in) */
const buildMultiValueChip = (
  baseChip: ReturnType<typeof buildBaseChip>,
  condition: Condition,
  field: FieldMetadata | undefined,
  fields: FieldMetadata[],
  chipError: ChipErrorSegment | undefined,
): FilterInputChipData => {
  const values = condition.value as Array<string | number | boolean>;
  const invalidIndices = field ? getInvalidValueIndices(field, values) : [];
  // When every value is valid, collapse a fully-selected group into its label
  // ("SQL injection", "Input-based attacks"); a partial selection enumerates its
  // leaves. Display-only — the stored value array still holds leaves. With
  // invalid values present we skip the collapse so `errorValueIndices` stays
  // aligned to the raw value array.
  const valueParts =
    field && invalidIndices.length === 0
      ? collapseValues(field, values).map(token =>
          token.kind === 'group'
            ? token.label
            : (resolveValueLabel(token.value, field, fields) ?? String(token.value)),
        )
      : values.map(v => resolveValueLabel(v, field, fields) ?? String(v));
  return {
    ...baseChip,
    value: valueParts.join(MULTI_VALUE_SEPARATOR),
    error: chipError || (invalidIndices.length > 0 ? SEGMENT_VARIANT.value : undefined),
    ...(valueParts.length > 1 && { valueParts }),
    ...(invalidIndices.length > 0 && { errorValueIndices: invalidIndices }),
  };
};

/** Build the paired display triplet (second key-value) when present. */
const buildPairChip = (
  condition: Condition,
  field: FieldMetadata | undefined,
  fields: FieldMetadata[],
): FilterInputChipData['pair'] => {
  if (!field?.pairedField) return undefined;
  // No-value base operator ("is not set") → single-value filter, no second triplet.
  if (condition.operator != null && isNoValueOperator(condition.operator)) return undefined;
  const pf = field.pairedField;

  // No pair stored yet: once the base is complete, surface a required (errored)
  // Value segment so the chip reads red and matches the "Value is required" banner.
  if (!condition.pair) {
    const baseComplete = condition.operator != null && !isEmptyFilterValue(condition.value);
    if (!baseComplete) return undefined;
    return { attribute: pf.label || pf.name, value: '', error: SEGMENT_VARIANT.value };
  }

  const { operator, value, error } = condition.pair;
  // No-value operators ("is set"/"is not set") render the placeholder so the
  // paired triplet keeps its three segments without a real value.
  const displayValue =
    operator && isNoValueOperator(operator)
      ? NO_VALUE_PLACEHOLDER
      : (resolveValueLabel(value as string | number | boolean | null, pf, fields) ??
        String(value ?? ''));
  // Flag a missing required paired value so the chip stays red after a no-op edit,
  // matching the "Value is required" banner (AS-1179).
  const valueRequiredButMissing =
    !(operator && isNoValueOperator(operator)) && isEmptyFilterValue(value);
  const pairError = error || (valueRequiredButMissing ? SEGMENT_VARIANT.value : undefined);
  return {
    attribute: pf.label || pf.name,
    operator: operator ? getOperatorLabel(operator, pf.type || DEFAULT_FIELD_TYPE) : undefined,
    value: displayValue,
    ...(pairError && { error: pairError }),
  };
};

/** Build a display chip for a single condition (without the paired triplet) */
const makeConditionChipBase = (
  i: number,
  conditions: Condition[],
  fields: FieldMetadata[],
  error: boolean,
): FilterInputChipData => {
  const condition = conditions[i];
  if (!condition) return makeEmptyChip(i, error);

  // An incomplete committed chip reads as errored so it renders red while not
  // being edited (FilterInputChip suppresses the red during editing).
  const chipError: ChipErrorSegment | undefined =
    condition.error ||
    (error ? true : undefined) ||
    incompleteTripletError(condition.operator, condition.value);
  const field = fields.find(f => f.name === condition.field);
  const baseChip = buildBaseChip(i, condition, field);

  // No-value operators (is_null/is_not_null) render a placeholder so the chip
  // still has three segments; type-specific branches below assume a real value.
  if (condition.operator && isNoValueOperator(condition.operator)) {
    return { ...baseChip, value: NO_VALUE_PLACEHOLDER, error: chipError };
  }

  if (field?.type === 'date') {
    return Array.isArray(condition.value)
      ? buildDateRangeChip(baseChip, condition, chipError)
      : buildDateChip(baseChip, condition, chipError);
  }

  if (Array.isArray(condition.value)) {
    return buildMultiValueChip(baseChip, condition, field, fields, chipError);
  }

  return {
    ...baseChip,
    value: resolveDisplayValue(condition, field, fields),
    error: chipError,
  };
};

/** Build a display chip for a single condition, including the paired triplet. */
const makeConditionChip = (
  i: number,
  conditions: Condition[],
  fields: FieldMetadata[],
  error: boolean,
): FilterInputChipData => {
  const base = makeConditionChipBase(i, conditions, fields, error);
  const condition = conditions[i];
  if (!condition) return base;
  const field = fields.find(f => f.name === condition.field);
  const pair = buildPairChip(condition, field, fields);
  return pair ? { ...base, pair } : base;
};

/**
 * Derive display chips from conditions + connectors.
 * When AND and OR are mixed, AND-groups of 2+ conditions get wrapped in parentheses.
 */
export const buildChips = (
  conditions: Condition[],
  connectors: Array<'and' | 'or'>,
  fields: FieldMetadata[],
  error: boolean,
): FilterInputChipData[] => {
  if (conditions.length === 0) return [];

  const hasMixed = connectors.includes('and') && connectors.includes('or');

  if (!hasMixed) {
    return conditions.flatMap((_, i) => {
      const chip = makeConditionChip(i, conditions, fields, error);
      return i > 0 ? [connectorChip(i, connectors[i - 1] ?? DEFAULT_CONNECTOR), chip] : [chip];
    });
  }

  // Mixed AND/OR — split into AND-groups, wrap groups of 2+ in parens.
  const groups = connectors.reduce<number[][]>(
    (acc, conn, i) => {
      if (conn === 'or') {
        acc.push([i + 1]);
      } else {
        acc.at(-1)?.push(i + 1);
      }
      return acc;
    },
    [[0]],
  );

  return groups.reduce<{ chips: FilterInputChipData[]; parenCounter: number }>(
    (acc, group, g) => {
      if (g > 0) {
        acc.chips.push(connectorChip(group[0]!, 'or'));
      }

      const needsParens = group.length > 1;

      if (needsParens) {
        acc.chips.push(parenChip('open', acc.parenCounter));
      }

      for (const [j, condIdx] of group.entries()) {
        if (j > 0) {
          acc.chips.push(connectorChip(condIdx, 'and'));
        }
        acc.chips.push(makeConditionChip(condIdx, conditions, fields, error));
      }

      if (needsParens) {
        acc.chips.push(parenChip('close', acc.parenCounter));
        acc.parenCounter++;
      }

      return acc;
    },
    { chips: [], parenCounter: 0 },
  ).chips;
};
