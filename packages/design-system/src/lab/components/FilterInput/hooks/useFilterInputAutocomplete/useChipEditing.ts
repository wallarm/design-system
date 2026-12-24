import { useLayoutEffect, useRef, useState } from 'react';

import type {
  Condition,
  FieldMetadata,
  FilterInputChipData,
  FilterOperator,
  MenuState,
  UpsertCondition,
} from '../../../../../components/FilterInput/types';
import { type ChipSegment, SEGMENT_VARIANT } from '../../FilterInputField/FilterInputChip';
import {
  chipIdToConditionIndex,
  getOperatorFromLabel,
  isNoValueOperator,
  SEGMENT_TO_MENU,
} from '../../lib';

interface UseChipEditingOptions {
  conditions: Condition[];
  chips: FilterInputChipData[];
  fields: FieldMetadata[];
  setMenuAnchor: (el: HTMLElement | null) => void;
  setSelectedField: (field: FieldMetadata | null) => void;
  setSelectedOperator: (op: FilterOperator | null) => void;
  setMenuState: (state: MenuState) => void;
  upsertCondition: UpsertCondition;
}

/** Resolve chip ID → Condition */
const getConditionByChipId = (chipId: string, conditions: Condition[]): Condition | null => {
  const idx = chipIdToConditionIndex(chipId);
  return idx !== null ? (conditions[idx] ?? null) : null;
};

/**
 * Returns the first incomplete/errored segment to resume building, or null
 * if the chip is complete (attribute → operator → value).
 */
const getFirstIncompleteSegment = (
  condition: Condition,
  fields: FieldMetadata[],
): ChipSegment | null => {
  const field = fields.find(f => f.name === condition.field);
  if (!field || condition.error === SEGMENT_VARIANT.attribute) return SEGMENT_VARIANT.attribute;
  if (!condition.operator) return SEGMENT_VARIANT.operator;
  if (
    condition.value === null ||
    condition.value === '' ||
    condition.error === SEGMENT_VARIANT.value
  ) {
    return SEGMENT_VARIANT.value;
  }
  return null;
};

/**
 * Manages editing of existing filter chips. Chip click opens the appropriate
 * menu based on segment, then advances through field → operator → value.
 */
export const useChipEditing = ({
  conditions,
  chips,
  fields,
  setMenuAnchor,
  setSelectedField,
  setSelectedOperator,
  setMenuState,
  upsertCondition,
}: UseChipEditingOptions) => {
  const [editingChipId, setEditingChipId] = useState<string | null>(null);
  const [editingSegment, setEditingSegment] = useState<ChipSegment | null>(null);
  // Which triplet is being edited: 0 = base, 1 = paired second.
  const [editingSide, setEditingSide] = useState<0 | 1>(0);
  const [segmentFilterText, setSegmentFilterText] = useState('');
  // Suppresses filtering until first keystroke after edit opens.
  const [userHasTyped, setUserHasTyped] = useState(false);

  // Refs keep data fresh in callbacks without recreating them. Mirroring runs
  // in a layout effect so callbacks fired between commit and paint still read
  // the latest values (event handlers are scheduled after, so they see them).
  const conditionsRef = useRef(conditions);
  const chipsRef = useRef(chips);
  const fieldsRef = useRef(fields);
  useLayoutEffect(() => {
    conditionsRef.current = conditions;
    chipsRef.current = chips;
    fieldsRef.current = fields;
  });

  /** Handle chip segment click — receives pre-computed segment and anchor element from FilterInputChip */
  const handleChipClick = (chipId: string, segment: ChipSegment, anchorEl: HTMLElement) => {
    const condition = getConditionByChipId(chipId, conditionsRef.current);
    if (!condition) return;

    const field = fieldsRef.current.find(f => f.name === condition.field);

    const chip = chipsRef.current.find(c => c.id === chipId);
    if (!chip || chip.variant !== 'chip') return;

    // Errored chips redirect to the first missing segment.
    const incompleteSegment = condition.error
      ? getFirstIncompleteSegment(condition, fieldsRef.current)
      : null;
    // No-value operator's placeholder value segment reroutes to operator
    // (user most likely wants to switch to a value-bearing operator).
    const isPlaceholderValueClick =
      segment === SEGMENT_VARIANT.value &&
      condition.operator != null &&
      isNoValueOperator(condition.operator);
    const targetSegment =
      incompleteSegment ?? (isPlaceholderValueClick ? SEGMENT_VARIANT.operator : segment);

    // For unknown fields, only attribute editing is allowed
    if (!field && targetSegment !== SEGMENT_VARIANT.attribute) return;

    // Clear error when resuming editing of an incomplete chip
    if (incompleteSegment && field) {
      upsertCondition(field, condition.operator, condition.value, chipId);
    }

    setMenuAnchor(anchorEl);
    setEditingChipId(chipId);
    setSelectedField(field ?? null);

    // Split into steps: React Compiler can't lower DS's one nested `||` / `??` ternary.
    const readsOperator =
      targetSegment === SEGMENT_VARIANT.value || targetSegment === SEGMENT_VARIANT.operator;
    const operatorLabel = chip.operator || '';
    const fieldType = field?.type ?? 'string';
    const parsedOperator = readsOperator ? getOperatorFromLabel(operatorLabel, fieldType) : null;
    const rawOperator = readsOperator ? (parsedOperator ?? condition.operator) : null;

    if (targetSegment === SEGMENT_VARIANT.value) {
      setSelectedOperator(rawOperator ?? null);
    } else {
      setSelectedOperator(null);
    }

    setEditingSegment(targetSegment);
    const segmentText: Record<ChipSegment, string> = {
      attribute: chip.attribute ?? '',
      operator: chip.operator ?? '',
      value: chip.value ?? '',
    };
    setSegmentFilterText(segmentText[targetSegment]);
    setUserHasTyped(false);

    setEditingSide(0);
    setMenuState(SEGMENT_TO_MENU[targetSegment]);
  };

  /**
   * Edit an editable segment (operator/value) of a committed paired chip's
   * second triplet. Seeds the paired field and (for value edits) the pair's
   * current operator, then opens the matching menu anchored to the chip.
   *
   * The pair need not exist yet: when the base is complete but the pair operator
   * was never chosen (`condition.pair` is null), the chip still renders a
   * clickable label that routes here with `segment === 'operator'` so the user
   * can pick the pair operator (AS-1192).
   */
  const handlePairChipClick = (chipId: string, segment: ChipSegment, anchorEl: HTMLElement) => {
    const condition = getConditionByChipId(chipId, conditionsRef.current);
    const field = condition && fieldsRef.current.find(f => f.name === condition.field);
    const pairedField = field ? field.pairedField : undefined;
    const chip = chipsRef.current.find(c => c.id === chipId);
    if (!condition || !pairedField || !chip?.pair) return;

    const rawOperator =
      getOperatorFromLabel(chip.pair.operator || '', pairedField.type) ??
      condition.pair?.operator ??
      null;

    // Can't fill the value before its operator: a value click while the pair
    // operator is unset redirects to the operator (mirrors the label routing
    // and the single-chip first-incomplete-segment behaviour) (AS-1192).
    const targetSegment =
      segment === SEGMENT_VARIANT.value && !rawOperator ? SEGMENT_VARIANT.operator : segment;

    setMenuAnchor(anchorEl);
    setEditingChipId(chipId);
    setEditingSide(1);
    setSelectedField(pairedField);
    setSelectedOperator(targetSegment === SEGMENT_VARIANT.value ? rawOperator : null);

    setEditingSegment(targetSegment);
    setSegmentFilterText(
      targetSegment === SEGMENT_VARIANT.operator
        ? (chip.pair.operator ?? '')
        : (chip.pair.value ?? ''),
    );
    setUserHasTyped(false);
    setMenuState(SEGMENT_TO_MENU[targetSegment]);
  };

  const clearEditing = () => {
    setEditingChipId(null);
    setEditingSegment(null);
    setEditingSide(0);
    setSegmentFilterText('');
    setUserHasTyped(false);
  };

  /**
   * Enter inline-edit on a building chip segment. The (chipId null, segment
   * set) pair is the building-edit marker downstream consumers branch on.
   */
  const startBuildingEdit = (segment: ChipSegment, currentText: string) => {
    // Pin chipId to null explicitly — the marker is load-bearing downstream.
    setEditingChipId(null);
    setEditingSegment(segment);
    setEditingSide(0);
    setSegmentFilterText(currentText);
    setUserHasTyped(false);
  };

  /**
   * Switch inline-edit to a different segment of the *same* committed chip.
   * For building-chip switches use `startBuildingEdit` (clears editingChipId).
   */
  const switchEditSegment = (segment: ChipSegment, currentText: string) => {
    setEditingSegment(segment);
    setEditingSide(0);
    setSegmentFilterText(currentText);
    setUserHasTyped(false);
  };

  /** Wraps setSegmentFilterText to track user typing */
  const handleSegmentFilterChange = (text: string) => {
    setSegmentFilterText(text);
    setUserHasTyped(true);
  };

  /** Resets userHasTyped so the dropdown widens back to all options while
   *  segment text stays visible — used by multi-select to prevent flicker. */
  const resetSegmentTyping = () => {
    setUserHasTyped(false);
  };

  const segmentDisplayText = segmentFilterText;
  // Dropdown filter text — empty until user types.
  const segmentMenuFilterText = userHasTyped ? segmentFilterText : '';
  // Inline-edit of a building chip segment (chipId null + segment set). Used by
  // consumers to branch on building-vs-committed flow without recomputing.
  const isBuildingEdit = editingChipId === null && editingSegment !== null;

  return {
    editingChipId,
    editingSegment,
    editingSide,
    isBuildingEdit,
    userHasTyped,
    setEditingSegment,
    segmentFilterText: segmentDisplayText,
    segmentMenuFilterText,
    setSegmentFilterText: handleSegmentFilterChange,
    resetSegmentTyping,
    handleChipClick,
    handlePairChipClick,
    startBuildingEdit,
    switchEditSegment,
    clearEditing,
  };
};
