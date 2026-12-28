import { type RefObject, type FC, Fragment } from 'react';

import type { FieldType, FilterOperator } from '../../../../components/FilterInput/types';
import { Kbd } from '../../../../components/Kbd/Kbd';
import { KbdGroup } from '../../../../components/Kbd/KbdGroup';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuFooter,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemText,
  type DropdownMenuOpenChangeDetails,
  DropdownMenuSeparator,
} from '../../DropdownMenu';
import {
  getOperatorLabel,
  OPERATOR_SYMBOLS,
  OPERATORS_BY_TYPE,
  toKernelPositioning,
  vetoMenuHandoff,
} from '../lib';
import { type NavItem, useKeyboardNav } from './hooks/useKeyboardNav';
import { MenuEmptyState } from './MenuEmptyState';
import { useFilterInputMenuMotion } from './menuMotion';

/**
 * Build operator groups for a custom operators list. The list is authoritative
 * (per the `operators` prop contract): OPERATORS_BY_TYPE only provides grouping
 * and order for the operators it knows; operators outside the type's default
 * groups are appended as a trailing group instead of being dropped.
 */
const filterOperatorGroups = (
  groups: FilterOperator[][],
  operators: FilterOperator[],
): FilterOperator[][] => {
  const allowed = new Set(operators);
  const filtered = groups
    .map(group => group.filter(op => allowed.has(op)))
    .filter(group => group.length > 0);
  const known = new Set(groups.flat());
  const extras = operators.filter(op => !known.has(op));
  return extras.length > 0 ? [...filtered, extras] : filtered;
};

/** Field types where operator symbols are hidden (per Figma spec) */
const HIDE_SYMBOLS_FOR: ReadonlySet<FieldType> = new Set(['boolean']);

export interface FilterInputOperatorMenuProps extends TestableProps {
  /**
   * The field type to determine which operators to show
   */
  fieldType: FieldType;
  /**
   * Optional list of operators from field config.
   * When provided, only these operators are shown (preserving type-based grouping).
   * Falls back to OPERATORS_BY_TYPE[fieldType] when not set.
   */
  operators?: FilterOperator[];
  /**
   * Callback when an operator is selected
   */
  onSelect: (operator: FilterOperator) => void;
  /**
   * Whether the menu is open
   */
  open?: boolean;
  /**
   * Callback when open state should change
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Callback when Escape is pressed (discard)
   */
  onEscape?: () => void;
  /**
   * Override positioning config for the dropdown
   */
  positioning?: Record<string, unknown>;
  /** Ref to the query bar input — ArrowUp on first item returns focus here */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Text to filter operators by label */
  filterText?: string;
  /** Ref to the menu content element — shared across menus for focus management */
  menuRef?: RefObject<HTMLDivElement | null>;
  /**
   * Optional custom class name
   */
  className?: string;
}

/**
 * FilterInputOperatorMenu component
 * Dropdown menu for selecting filter operators based on field type
 */
export const FilterInputOperatorMenu: FC<FilterInputOperatorMenuProps> = ({
  fieldType,
  operators,
  onSelect,
  open = false,
  onOpenChange,
  onEscape,
  positioning,
  inputRef,
  filterText = '',
  menuRef,
  className,
  'data-testid': testIdProp,
}) => {
  const motion = useFilterInputMenuMotion('operator');
  const testId = useTestId('operator-menu', testIdProp);
  const query = filterText.toLowerCase();

  const operatorGroups = (() => {
    const allGroups = OPERATORS_BY_TYPE[fieldType] || [];
    return operators ? filterOperatorGroups(allGroups, operators) : allGroups;
  })();

  const filteredGroups = query
    ? operatorGroups
        .map(group =>
          group.filter(
            op =>
              getOperatorLabel(op, fieldType).toLowerCase().includes(query) ||
              OPERATOR_SYMBOLS[op].toLowerCase().includes(query) ||
              op.toLowerCase().includes(query),
          ),
        )
        .filter(group => group.length > 0)
    : operatorGroups;

  const flatItems: NavItem<FilterOperator>[] = filteredGroups.flat().map(op => ({
    id: op,
    label: getOperatorLabel(op, fieldType),
    value: op,
  }));

  const { highlightedValue, onHighlightChange, registerItem } = useKeyboardNav({
    items: flatItems,
    open,
    onSelect: item => onSelect(item.value),
    onClose: onEscape ?? (() => onOpenChange?.(false)),
    onArrowRight: () => {},
    arrowRightSelectsActive: true,
    inputRef,
    menuRef,
  });

  // Lab DropdownMenu: DS's Ark `onRequestDismiss` hand-off guard as an `onOpenChange` veto, and
  // DS's Ark `positioning` (`getAnchorRect`) as the kernel shape plus a virtual anchor.
  const handleOpenChange = (next: boolean, details: DropdownMenuOpenChangeDetails) => {
    if (!vetoMenuHandoff(next, details)) onOpenChange?.(next);
  };
  const kernel = toKernelPositioning(positioning);

  return (
    <DropdownMenu
      data-testid={testId}
      open={open}
      onOpenChange={handleOpenChange}
      closeOnSelect={false}
      positioning={kernel.positioning}
      anchor={kernel.anchor}
      highlightedValue={highlightedValue}
      onHighlightChange={onHighlightChange}
    >
      <DropdownMenuContent
        ref={menuRef}
        className={cn('max-h-[430px] w-256', motion.className, className)}
        data-motion-handoff={motion['data-motion-handoff']}
        data-filter-input-menu='true'
        data-testid={testId}
      >
        {filteredGroups.length > 0 ? (
          filteredGroups.map((group, groupIdx) => (
            <Fragment key={`group-${groupIdx}`}>
              <DropdownMenuGroup>
                {group.map(operator => (
                  <DropdownMenuItem
                    key={operator}
                    value={operator}
                    ref={registerItem(operator)}
                    onSelect={() => onSelect(operator)}
                  >
                    <DropdownMenuItemText>
                      {getOperatorLabel(operator, fieldType)}
                    </DropdownMenuItemText>
                    {!HIDE_SYMBOLS_FOR.has(fieldType) && (
                      <span className='ml-auto inline-flex items-center'>
                        <Kbd className='font-mono'>{OPERATOR_SYMBOLS[operator]}</Kbd>
                      </span>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              {groupIdx < filteredGroups.length - 1 && <DropdownMenuSeparator />}
            </Fragment>
          ))
        ) : (
          <MenuEmptyState />
        )}
        <DropdownMenuFooter className='justify-start'>
          <span className='flex items-center gap-4'>
            <KbdGroup>
              <Kbd>↵</Kbd>
            </KbdGroup>
            to select
          </span>
        </DropdownMenuFooter>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

FilterInputOperatorMenu.displayName = 'FilterInputOperatorMenu';
