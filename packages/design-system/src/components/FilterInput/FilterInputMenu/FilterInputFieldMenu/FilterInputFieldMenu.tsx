import { type FC, type RefObject, useCallback, useMemo, useRef } from 'react';

import { useSyncRef } from '../../../../hooks/useSyncRef';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { DropdownMenu, DropdownMenuContent, DropdownMenuFooter } from '../../../DropdownMenu';
import { Kbd } from '../../../Kbd/Kbd';
import { KbdGroup } from '../../../Kbd/KbdGroup';
import { buildFieldMenuSections, keepOpenOnMenuHandoff } from '../../lib';
import type { Condition, FieldGroup, FieldMetadata, FilterInputDropdownItem } from '../../types';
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
  const limitedRecentConditions = useMemo(() => recentConditions.slice(0, 3), [recentConditions]);
  const showRecent = limitedRecentConditions.length > 0;
  const showSuggestions = suggestedFields.length > 0;

  const sections = useMemo(
    () => buildFieldMenuSections(fields, fieldGroups, filterText),
    [fields, fieldGroups, filterText],
  );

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

  const handleItemSelect = (item: FilterInputDropdownItem) => {
    const data = item.value as { type: string; field?: FieldMetadata };
    if (data.type === 'recent' || data.type === 'field') {
      if (data.field) onSelect(data.field);
    } else if (data.type === 'and') {
      onSelectAnd?.();
    } else if (data.type === 'or') {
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
  const highlightedField = useMemo(() => {
    if (!highlightedValue) return;
    const data = flatItems.find(i => i.id === highlightedValue)?.value as
      | { type?: string; field?: FieldMetadata }
      | undefined;
    return data?.type === 'field' ? data.field : undefined;
  }, [flatItems, highlightedValue]);

  // Read the highlighted id through a ref so `getAnchorRect` keeps a stable
  // identity — zag captures it once at open, so closing over `highlightedValue`
  // directly would freeze the popover on the open-time row (see FieldMenuPopover).
  const highlightedValueRef = useRef(highlightedValue);
  useSyncRef(highlightedValueRef, highlightedValue);
  // Published after commit; FieldMenuPopover's layout-effect recompute runs earlier,
  // but floating-ui reads getAnchorRect after an await, by then this ref is current.
  // Anchor the popover vertically to the highlighted row but horizontally to the
  // menu's edge, so the gutter is measured from the menu (a fixed 4px gap) rather
  // than from the padding-inset row.
  const getPopoverAnchorRect = useCallback(() => {
    const el = getItemElement(highlightedValueRef.current);
    if (!el) return null;
    const item = el.getBoundingClientRect();
    const menu = el.closest('[data-filter-input-menu="true"]')?.getBoundingClientRect();
    return menu ? new DOMRect(menu.x, item.y, menu.width, item.height) : item;
  }, [getItemElement]);

  const popoverOpen = open && hasResults && !!highlightedField?.description;
  const menuVisible = open && hasResults;

  // Keep the highlight (and popover) on the row under the cursor when the list
  // scrolls beneath a stationary pointer.
  useMenuScrollHighlightSync(menuVisible, onHighlightChange);

  return (
    <>
      <DropdownMenu
        data-testid={testId}
        open={open && hasResults}
        onOpenChange={onOpenChange}
        onRequestDismiss={keepOpenOnMenuHandoff}
        closeOnSelect={false}
        positioning={positioning}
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
        repositionKey={highlightedValue}
      />
    </>
  );
};

FilterInputFieldMenu.displayName = 'FilterInputFieldMenu';
