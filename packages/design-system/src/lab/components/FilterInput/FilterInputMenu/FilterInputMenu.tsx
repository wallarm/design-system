import { type FC, type RefObject, useState } from 'react';

import type {
  FieldGroup,
  FieldMetadata,
  FilterOperator,
  MenuState,
} from '../../../../components/FilterInput/types';
import { type ChipSegment, SEGMENT_VARIANT } from '../FilterInputField/FilterInputChip';
import {
  canBorrowCrossFieldLabel,
  findValueLabelInFields,
  getCurrentValueTokenText,
  getFieldValues,
  getValueFilterText,
  isBetweenOperator,
  isMultiSelectOperator,
} from '../lib';
import { FilterInputDateValueMenu } from './FilterInputDateValueMenu';
import { FilterInputFieldMenu } from './FilterInputFieldMenu';
import { FilterInputOperatorMenu } from './FilterInputOperatorMenu';
import type { ValueOption } from './FilterInputValueMenu';
import { FilterInputValueMenu } from './FilterInputValueMenu';
import { FilterInputMenuMotionContext } from './menuMotion';

export interface FilterInputAutocompleteState {
  inputText: string;
  menuState: MenuState;
  selectedField: FieldMetadata | null;
  selectedOperator: FilterOperator | null;
  menuPositioning: Record<string, unknown>;
  editingMultiValues: Array<string | number | boolean>;
  editingSingleValue: string | number | boolean | undefined;
  editingDateRange: [string, string] | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  handleFieldSelect: (field: FieldMetadata) => void;
  handleOperatorSelect: (operator: FilterOperator) => void;
  handleValueSelect: (val: string | number | boolean) => void;
  handleMultiCommit: (values: Array<string | number | boolean>) => void;
  handleRangeSelect: (from: string, to: string) => void;
  handleMenuClose: () => void;
  handleMenuDiscard: () => void;
  handleBuildingValueChange: (preview: string | undefined) => void;
  handleMultiSelectToggle: () => void;
  // Inline segment editing
  segmentFilterText: string;
  segmentMenuFilterText: string;
  editingSegment: ChipSegment | null;
  /** Multi-select blur commit; set by value menu, called by blur handler. */
  blurCommitRef: RefObject<(() => boolean) | null>;
}

export interface FilterInputMenuProps {
  fields: FieldMetadata[];
  fieldGroups?: FieldGroup[];
  autocomplete: FilterInputAutocompleteState;
}

export const FilterInputMenu: FC<FilterInputMenuProps> = ({
  fields,
  fieldGroups,
  autocomplete,
}) => {
  // Preserve the last menu's payload when committing/discarding clears the builder.
  // Its dropdown must remain mounted long enough for Presence to finish the final exit.
  const [lastOpen, setLastOpen] = useState(autocomplete);
  if (autocomplete.menuState !== 'closed' && lastOpen !== autocomplete) {
    setLastOpen(autocomplete);
  }
  const displayed = autocomplete.menuState === 'closed' ? lastOpen : autocomplete;
  const { menuState } = autocomplete;
  const {
    inputText,
    selectedField,
    selectedOperator,
    menuPositioning,
    editingMultiValues,
    editingSingleValue,
    editingDateRange,
    inputRef,
    menuRef,
    handleFieldSelect,
    handleOperatorSelect,
    handleValueSelect,
    handleMultiCommit,
    handleRangeSelect,
    handleMenuClose,
    handleMenuDiscard,
    handleBuildingValueChange,
    handleMultiSelectToggle,
    segmentMenuFilterText,
    editingSegment,
    blurCommitRef,
  } = displayed;

  // Route filter text: segment input when editing, main input otherwise.
  const fieldFilterText =
    editingSegment === SEGMENT_VARIANT.attribute ? segmentMenuFilterText : inputText;
  const operatorFilterText =
    editingSegment === SEGMENT_VARIANT.operator ? segmentMenuFilterText : inputText;

  // Active token: for multi-select operators, strips prior comma-committed
  // values so getSuggestions and dropdown filter see only the in-progress one.
  const currentTokenText = getCurrentValueTokenText(
    editingSegment,
    inputText,
    segmentMenuFilterText,
    selectedOperator,
  );

  // Pass committed chip values to getSuggestions so value-styling helpers
  // (e.g. status-code badges) stay branded even when suggestions narrow.
  const selectedContext = {
    selectedValues: [
      ...editingMultiValues,
      ...(editingSingleValue != null ? [editingSingleValue] : []),
    ],
  };
  // `selectedField` is a snapshot captured when the field was picked. Re-resolve
  // it against the current `fields` so asynchronous field updates — e.g. a lazy
  // `getSuggestions` whose options land after selection — reach the value menu
  // instead of being frozen at the (empty) state they had at selection time.
  const liveSelectedField = selectedField
    ? (fields.find(f => f.name === selectedField.name) ?? selectedField)
    : null;
  const selectedFieldValues = liveSelectedField
    ? getFieldValues(liveSelectedField, currentTokenText, selectedContext)
    : [];

  // A selected value that the current field doesn't define (e.g. left over after
  // a field change) renders with its raw value as label. Borrow its real label
  // from the field it came from so the menu matches the chip.
  const menuValues = ((): ValueOption[] => {
    const selected = [
      ...editingMultiValues,
      ...(editingSingleValue != null ? [editingSingleValue] : []),
    ];
    if (selected.length === 0) return selectedFieldValues;

    const result = [...selectedFieldValues];
    const indexByKey = new Map(result.map((o, i) => [String(o.value), i]));
    for (const v of selected) {
      const key = String(v);
      const i = indexByKey.get(key);
      const present = i == null ? undefined : result[i];
      // Already present with a real (non-raw) label — leave it.
      if (present && present.label !== key) continue;
      // A type-conforming value of a typed field is a genuine entry — don't
      // relabel it from an unrelated field (AS-1171).
      if (!canBorrowCrossFieldLabel(selectedField, v)) continue;
      const label = findValueLabelInFields(v, fields);
      if (label === undefined) continue;
      if (i != null && present) result[i] = { ...present, value: v, label };
      else {
        result.push({ value: v, label });
        indexByKey.set(key, result.length - 1);
      }
    }
    return result;
  })();

  const valueFilterText = getValueFilterText(currentTokenText, selectedOperator, menuValues);

  const showOperatorMenu = !!selectedField;
  const showValueMenu = !!selectedField && !!selectedOperator;
  const isDateField = selectedField?.type === 'date';
  // An options-less field is freeform and skips the dropdown entirely — except
  // when the field has something to say about the emptiness: a fetch still in
  // flight (the loading indicator) or an `emptyOptionsLabel` explaining why the
  // list came back empty. Without this the two states render as no menu at all.
  const hasValueOptions =
    selectedFieldValues.length > 0 ||
    !!liveSelectedField?.loadingOptions ||
    !!liveSelectedField?.emptyOptionsLabel;

  const active: MenuState =
    menuState === 'value' && !isDateField && !hasValueOptions ? 'closed' : menuState;
  const [motion, setMotion] = useState({ active, handoff: false });
  if (motion.active !== active) {
    setMotion({ active, handoff: motion.active !== 'closed' && active !== 'closed' });
  }

  return (
    <FilterInputMenuMotionContext.Provider value={motion}>
      <FilterInputFieldMenu
        fields={fields}
        fieldGroups={fieldGroups}
        filterText={fieldFilterText}
        open={menuState === 'field'}
        onSelect={handleFieldSelect}
        onOpenChange={handleMenuClose}
        onEscape={handleMenuDiscard}
        positioning={menuPositioning}
        inputRef={inputRef}
        menuRef={menuRef}
      />

      {showOperatorMenu && (
        <FilterInputOperatorMenu
          fieldType={selectedField.type}
          operators={selectedField.operators}
          open={menuState === 'operator'}
          onSelect={handleOperatorSelect}
          onOpenChange={handleMenuClose}
          onEscape={handleMenuDiscard}
          positioning={menuPositioning}
          inputRef={inputRef}
          menuRef={menuRef}
          filterText={operatorFilterText}
        />
      )}

      {showValueMenu &&
        (isDateField ? (
          <FilterInputDateValueMenu
            open={menuState === 'value'}
            onSelect={handleValueSelect}
            onRangeSelect={handleRangeSelect}
            onOpenChange={handleMenuClose}
            onEscape={handleMenuDiscard}
            positioning={menuPositioning}
            range={isBetweenOperator(selectedOperator)}
            menuRef={menuRef}
            initialValue={editingSingleValue != null ? String(editingSingleValue) : undefined}
            initialRangeValue={editingDateRange}
            filterText={valueFilterText}
          />
        ) : (
          // Freeform fields (no options) skip the dropdown — Enter to commit.
          hasValueOptions && (
            <FilterInputValueMenu
              values={menuValues}
              open={menuState === 'value'}
              onSelect={handleValueSelect}
              onCommit={handleMultiCommit}
              onOpenChange={handleMenuClose}
              onEscape={handleMenuDiscard}
              multiSelect={isMultiSelectOperator(selectedOperator)}
              initialValues={editingMultiValues}
              highlightValue={editingSingleValue}
              positioning={menuPositioning}
              onBuildingValueChange={handleBuildingValueChange}
              onItemToggle={handleMultiSelectToggle}
              inputRef={inputRef}
              menuRef={menuRef}
              filterText={valueFilterText}
              blurCommitRef={blurCommitRef}
              loading={liveSelectedField?.loadingOptions ?? false}
              emptyLabel={liveSelectedField?.emptyOptionsLabel}
            />
          )
        ))}
    </FilterInputMenuMotionContext.Provider>
  );
};

FilterInputMenu.displayName = 'FilterInputMenu';
