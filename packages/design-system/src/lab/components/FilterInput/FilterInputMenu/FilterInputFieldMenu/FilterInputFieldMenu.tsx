import { type FC, type RefObject, useLayoutEffect, useRef } from 'react';

import type {
  Condition,
  FieldGroup,
  FieldMetadata,
  FilterInputDropdownItem,
} from '../../../../../components/FilterInput/types';
import { Kbd } from '../../../../../components/Kbd/Kbd';
import { KbdGroup } from '../../../../../components/Kbd/KbdGroup';
import { cn } from '../../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../../utils/testId';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuFooter,
  type DropdownMenuOpenChangeDetails,
} from '../../../DropdownMenu';
import { buildFieldMenuSections, toKernelPositioning, vetoMenuHandoff } from '../../lib';
import { useFieldMenuNavItems } from '../hooks/useFieldMenuNavItems';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import { useMenuScrollHighlightSync } from '../hooks/useMenuScrollHighlightSync';
import { MenuEmptyState } from '../MenuEmptyState';
import { useFilterInputMenuMotion } from '../menuMotion';
import { FieldMenuPopover } from './FieldMenuPopover';
import {
  FieldSections,
  OperatorsSection,
  RecentSection,
  SuggestionsSection,
} from './FieldMenuSections';

export interface FilterInputFieldMenuProps extends TestableProps {
  fields: FieldMetadata[];
  /** Text from the input to filter displayed fields */
  filterText?: string;
  onSelect: (field: FieldMetadata) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  recentConditions?: Condition[];
  suggestedFields?: FieldMetadata[];
  /** Optional grouping for the field list. When omitted, fields render flat. */
  fieldGroups?: FieldGroup[];
  onSelectAnd?: () => void;
  onSelectOr?: () => void;
  onEscape?: () => void;
  positioning?: Record<string, unknown>;
  /** Ref to the query bar input — ArrowUp on first item returns focus here */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Ref to the menu content (shared across menus for focus management). */
  menuRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}

/** The `type` of a nav item's value (`useFieldMenuNavItems` builds `{ type, field? }`). */
const itemType = (value: unknown): unknown =>
  typeof value === 'object' && value !== null && 'type' in value ? value.type : undefined;

/** The field of a nav item's value, found among the fields the menu was given. */
const itemField = (value: unknown, known: FieldMetadata[]): FieldMetadata | undefined => {
  const field =
    typeof value === 'object' && value !== null && 'field' in value ? value.field : undefined;
  return field === undefined ? undefined : known.find(f => f === field);
};

export const FilterInputFieldMenu: FC<FilterInputFieldMenuProps> = ({
  fields,
  filterText = '',
  onSelect,
  open = false,
  onOpenChange,
  recentConditions = [],
  suggestedFields = [],
  fieldGroups,
  onSelectAnd,
  onSelectOr,
  onEscape,
  positioning,
  inputRef,
  menuRef,
  className,
  'data-testid': testIdProp,
}) => {
  const motion = useFilterInputMenuMotion('field');
  const testId = useTestId('field-menu', testIdProp);
  const limitedRecentConditions = recentConditions.slice(0, 3);
  const showRecent = limitedRecentConditions.length > 0;
  const showSuggestions = suggestedFields.length > 0;

  const sections = buildFieldMenuSections(fields, fieldGroups, filterText);

  const flatItems = useFieldMenuNavItems({
    sections,
    fields,
    filterText,
    limitedRecentConditions,
    showRecent,
    suggestedFields,
    showSuggestions,
    onSelectAnd,
    onSelectOr,
  });

  // Every field a nav item can carry: recent ones come from `fields`.
  const knownFields = [...fields, ...suggestedFields, ...sections.flatMap(s => s.fields)];

  const handleItemSelect = (item: FilterInputDropdownItem) => {
    const type = itemType(item.value);
    if (type === 'recent' || type === 'field') {
      const field = itemField(item.value, knownFields);
      if (field) onSelect(field);
    } else if (type === 'and') {
      onSelectAnd?.();
    } else if (type === 'or') {
      onSelectOr?.();
    }
  };

  const { highlightedValue, onHighlightChange, registerItem, getItemElement } = useKeyboardNav({
    items: flatItems,
    open,
    onSelect: handleItemSelect,
    onClose: onEscape ?? (() => onOpenChange?.(false)),
    onArrowRight: () => {},
    arrowRightSelectsActive: true,
    inputRef,
    menuRef,
  });

  // Hide menu when filter text matches nothing (e.g. pasted invalid text).
  const hasResults = sections.length > 0 || !filterText;

  // The highlighted field row drives the description popover. Only true field
  // rows (grouped sections + suggestions) qualify — recent/AND/OR items and the
  // non-navigable group headers never surface it.
  const highlightedField = (() => {
    if (!highlightedValue) return;
    const value = flatItems.find(i => i.id === highlightedValue)?.value;
    return itemType(value) === 'field' ? itemField(value, knownFields) : undefined;
  })();

  // Read the highlighted id through a ref so `getAnchorRect` keeps a stable
  // identity — zag captures it once at open, so closing over `highlightedValue`
  // directly would freeze the popover on the open-time row (see FieldMenuPopover).
  const highlightedValueRef = useRef(highlightedValue);
  useLayoutEffect(() => {
    highlightedValueRef.current = highlightedValue;
  });
  // Anchor the popover vertically to the highlighted row but horizontally to the
  // menu's edge, so the gutter is measured from the menu (a fixed 4px gap) rather
  // than from the padding-inset row.
  const getPopoverAnchorRect = () => {
    const el = getItemElement(highlightedValueRef.current ?? '');
    if (!el) return null;
    const item = el.getBoundingClientRect();
    const menu = el.closest('[data-filter-input-menu="true"]')?.getBoundingClientRect();
    return menu ? new DOMRect(menu.x, item.y, menu.width, item.height) : item;
  };

  const popoverOpen = open && hasResults && !!highlightedField?.description;
  const menuVisible = open && hasResults;

  // Keep the highlight (and popover) on the row under the cursor when the list
  // scrolls beneath a stationary pointer.
  useMenuScrollHighlightSync(menuVisible, onHighlightChange);

  // Lab DropdownMenu: DS's Ark `onRequestDismiss` hand-off guard as an `onOpenChange` veto, and
  // DS's Ark `positioning` (`getAnchorRect`) as the kernel shape plus a virtual anchor.
  const handleOpenChange = (next: boolean, details: DropdownMenuOpenChangeDetails) => {
    if (!vetoMenuHandoff(next, details)) onOpenChange?.(next);
  };
  const kernel = toKernelPositioning(positioning);

  return (
    <>
      <DropdownMenu
        data-testid={testId}
        open={open && hasResults}
        onOpenChange={handleOpenChange}
        closeOnSelect={false}
        positioning={kernel.positioning}
        anchor={kernel.anchor}
        highlightedValue={highlightedValue}
        onHighlightChange={onHighlightChange}
      >
        <DropdownMenuContent
          ref={menuRef}
          className={cn('max-h-[430px] w-[300px]', motion.className, className)}
          data-slot='filter-input-field-menu'
          data-testid={testId}
          data-motion-handoff={motion['data-motion-handoff']}
          data-filter-input-menu='true'
        >
          {!filterText && showRecent && (
            <RecentSection
              conditions={limitedRecentConditions}
              fields={fields}
              onSelect={onSelect}
              registerItem={registerItem}
            />
          )}

          {!filterText && showSuggestions && !showRecent && (
            <SuggestionsSection
              fields={suggestedFields}
              onSelect={onSelect}
              registerItem={registerItem}
            />
          )}

          {sections.length > 0 ? (
            <FieldSections sections={sections} onSelect={onSelect} registerItem={registerItem} />
          ) : (
            <MenuEmptyState />
          )}

          {!filterText && (onSelectAnd || onSelectOr) && (
            <OperatorsSection
              onSelectAnd={onSelectAnd}
              onSelectOr={onSelectOr}
              registerItem={registerItem}
            />
          )}

          <DropdownMenuFooter className='justify-start'>
            <span className='flex items-center gap-4'>
              <KbdGroup>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
              </KbdGroup>
              to navigate
            </span>
            <span className='flex items-center gap-4'>
              <KbdGroup>
                <Kbd>↵</Kbd>
              </KbdGroup>
              to select
            </span>
          </DropdownMenuFooter>
        </DropdownMenuContent>
      </DropdownMenu>

      <FieldMenuPopover
        open={popoverOpen}
        title={highlightedField?.label ?? ''}
        description={highlightedField?.description ?? ''}
        example={highlightedField?.example}
        getAnchorRect={getPopoverAnchorRect}
        repositionKey={highlightedValue ?? ''}
      />
    </>
  );
};

FilterInputFieldMenu.displayName = 'FilterInputFieldMenu';
