import type {
  Condition,
  FieldMetadata,
  FilterOperator,
} from '../../../../../../components/FilterInput/types';
import type { BuildingChipData } from '../../../FilterInputContext/types';
import {
  chipIdToConditionIndex,
  collectLeaves,
  getDateDisplayLabel,
  getFieldValues,
  getOperatorLabel,
  hasStaticAllowlist,
  isMultiSelectOperator,
  isNoValueOperator,
  NO_VALUE_PLACEHOLDER,
} from '../../../lib';
import type { BuildingBase } from '../useAutocompleteState';
import { resolveMultiValues } from './valueResolution';

interface DeriveOptions {
  editingChipId: string | null;
  selectedField: FieldMetadata | null;
  selectedOperator: FilterOperator | null;
  conditions: Condition[];
  buildingMultiValue: string | undefined;
  dateRangeFromValue: string | null | undefined;
  /** Segment text when inline-editing a value — set only once the user typed. */
  segmentFilterText?: string;
  /** Which triplet is being built: 0 = base, 1 = paired second. */
  buildingSide?: 0 | 1;
  /** Stashed base triplet while building the paired second value. */
  buildingBase?: BuildingBase | null;
  /** Which triplet is being edited: 0 = base, 1 = paired second. */
  editingSide?: 0 | 1;
}

/** Resolve a scalar/array value to a display string via the field's allowlist. */
const displayBaseValue = (
  value: string | number | boolean | null | Array<string | number | boolean>,
  field: FieldMetadata,
): string => {
  // Flatten to leaves so a nested value resolves to its label, not the raw value.
  const options = collectLeaves(getFieldValues(field));
  const resolve = (v: string | number | boolean | null): string =>
    options.find(opt => String(opt.value) === String(v))?.label ?? String(v ?? '');
  return Array.isArray(value) ? value.map(resolve).join(', ') : resolve(value);
};

export interface DerivedAutocompleteValues {
  isBuilding: boolean;
  buildingChipData: BuildingChipData | null;
  editingMultiValues: Array<string | number | boolean>;
  editingSingleValue: string | number | boolean | undefined;
  /** [from, to] ISO strings when editing a "between" date condition */
  editingDateRange: [string, string] | undefined;
}

/** Resolve chip ID → Condition from the conditions array */
const getEditingCondition = (
  editingChipId: string | null,
  conditions: Condition[],
): Condition | null => {
  if (!editingChipId) return null;
  const idx = chipIdToConditionIndex(editingChipId);
  return idx !== null ? (conditions[idx] ?? null) : null;
};

export const deriveAutocompleteValues = ({
  editingChipId,
  selectedField,
  selectedOperator,
  conditions,
  buildingMultiValue,
  dateRangeFromValue,
  segmentFilterText,
  buildingSide,
  buildingBase,
  editingSide,
}: DeriveOptions): DerivedAutocompleteValues => {
  const isBuilding = selectedField !== null && !editingChipId;
  const rawEditingCondition = getEditingCondition(editingChipId, conditions);
  // Editing the paired second triplet: source the editing value/dateOrigin from
  // the `pair` slot so the value menu pre-selects the pair's value, not the base.
  const editingCondition =
    rawEditingCondition && editingSide === 1 && rawEditingCondition.pair
      ? {
          ...rawEditingCondition,
          value: rawEditingCondition.pair.value,
          dateOrigin: rawEditingCondition.pair.dateOrigin,
        }
      : rawEditingCondition;

  const editingMultiValues = (() => {
    if (!editingCondition || !selectedOperator || !isMultiSelectOperator(selectedOperator)) {
      return [];
    }

    // Once the user has typed in the value segment the text owns the selection:
    // the menu's checked set follows it, so a value erased from the text is
    // erased from what gets committed. Only the typed case reads the text — the
    // reverse mirror (checked set → segment text) is suppressed while typing, so
    // the two never feed each other.
    if (segmentFilterText !== undefined && selectedField) {
      return resolveMultiValues(selectedField, segmentFilterText.trim()).resolved;
    }

    // Otherwise derive from the committed condition values.
    const values = Array.isArray(editingCondition.value)
      ? editingCondition.value
      : editingCondition.value != null
        ? [editingCondition.value]
        : [];
    if (editingCondition.error && selectedField && hasStaticAllowlist(selectedField)) {
      // Flatten to leaves so re-editing an errored nested multi-value condition
      // keeps its valid nested selections instead of dropping them (WDS-156).
      const fieldValues = collectLeaves(getFieldValues(selectedField));
      if (fieldValues.length > 0) {
        return values.filter(v => fieldValues.some(opt => opt.value === v));
      }
    }
    return values;
  })();

  const editingSingleValue = (() => {
    if (!editingCondition || !selectedOperator || isMultiSelectOperator(selectedOperator)) {
      return undefined;
    }
    if (editingCondition.value != null && !Array.isArray(editingCondition.value)) {
      return editingCondition.value;
    }
    return;
  })();

  const editingDateRange: [string, string] | undefined = (() => {
    if (
      !editingCondition ||
      selectedOperator !== 'between' ||
      selectedField?.type !== 'date' ||
      !Array.isArray(editingCondition.value) ||
      editingCondition.value.length < 2
    ) {
      return undefined;
    }
    return [String(editingCondition.value[0]), String(editingCondition.value[1])];
  })();

  const buildingValue = (() => {
    if (buildingMultiValue) return buildingMultiValue;
    if (dateRangeFromValue && selectedOperator === 'between') {
      return `${getDateDisplayLabel(dateRangeFromValue)} – ...`;
    }
    // Placeholder makes no-value chip look complete before auto-commit.
    if (selectedOperator && isNoValueOperator(selectedOperator)) return NO_VALUE_PLACEHOLDER;
    return;
  })();

  // While building the paired second value, the base triplet is stashed and the
  // active field/operator drive the *pair* segment — so render base from the
  // stash and pair from the live selection. Keeps it one building chip.
  const buildingChipData: BuildingChipData | null =
    !isBuilding || !selectedField
      ? null
      : buildingSide === 1 && buildingBase
        ? {
            attribute: buildingBase.field.label,
            operator: buildingBase.operator
              ? getOperatorLabel(buildingBase.operator, buildingBase.field.type)
              : undefined,
            value: displayBaseValue(buildingBase.value, buildingBase.field),
            pair: {
              attribute: selectedField.label,
              operator: selectedOperator
                ? getOperatorLabel(selectedOperator, selectedField.type)
                : undefined,
              value: buildingValue,
            },
          }
        : {
            attribute: selectedField.label,
            operator: selectedOperator
              ? getOperatorLabel(selectedOperator, selectedField.type)
              : undefined,
            value: buildingValue,
          };

  return {
    isBuilding,
    buildingChipData,
    editingMultiValues,
    editingSingleValue,
    editingDateRange,
  };
};
