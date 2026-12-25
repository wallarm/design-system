import type { FC } from 'react';

import { Loader } from '../../../../../components/Loader';
import { cn } from '../../../../../utils/cn';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuFooter,
  DropdownMenuGroup,
  type DropdownMenuOpenChangeDetails,
} from '../../../DropdownMenu';
import { filterAndSort, toKernelPositioning, vetoMenuHandoff } from '../../lib';
import { MenuEmptyState } from '../MenuEmptyState';
import { useFilterInputMenuMotion } from '../menuMotion';
import type { FilterInputValueMenuProps } from './FilterInputValueMenu';
import { useValueMenuDisplayValues } from './useValueMenuDisplayValues';
import { useValueMenuState } from './useValueMenuState';
import { ValueMenuFooterHints } from './ValueMenuFooterHints';
import { ValueMenuItem } from './ValueMenuItem';
import { valueOptionSearchText } from './valueOptionSearchText';

/**
 * Flat (non-nested) value menu — the original single-list implementation.
 * Rendered by `FilterInputValueMenu` for fields whose values have no groups or
 * sections. Behavior is unchanged from before nesting was introduced.
 */
export const FlatValueMenu: FC<FilterInputValueMenuProps> = ({
  values,
  onSelect,
  onCommit,
  open = false,
  onOpenChange,
  onEscape,
  multiSelect = false,
  initialValues = [],
  highlightValue,
  width = 'standard',
  positioning,
  onBuildingValueChange,
  onItemToggle,
  inputRef,
  filterText = '',
  menuRef,
  blurCommitRef,
  className,
  loading = false,
  emptyLabel,
}) => {
  const motion = useFilterInputMenuMotion('value');
  const filteredValues = filterAndSort(values, filterText, valueOptionSearchText);

  const {
    selectedValues,
    checkedValues,
    highlightedValue,
    onHighlightChange,
    pendingIds,
    registerItem,
    handleItemSelect,
  } = useValueMenuState({
    values: filteredValues,
    open,
    multiSelect,
    initialValues,
    highlightValue,
    onSelect,
    onCommit,
    onEscape,
    onOpenChange,
    onBuildingValueChange,
    onItemToggle,
    inputRef,
    menuRef,
    blurCommitRef,
  });

  const displayValues = useValueMenuDisplayValues({
    values,
    filteredValues,
    multiSelect,
    checkedValues,
    highlightValue,
  });

  const widthClass = width === 'compact' ? 'w-[172px]' : 'w-[300px]';
  const widthStyle = typeof width === 'number' ? { width: `${width}px` } : undefined;

  // Lab DropdownMenu: DS's Ark `onRequestDismiss` hand-off guard as an `onOpenChange` veto, and
  // DS's Ark `positioning` (`getAnchorRect`) as the kernel shape plus a virtual anchor.
  const handleOpenChange = (next: boolean, details: DropdownMenuOpenChangeDetails) => {
    if (!vetoMenuHandoff(next, details)) onOpenChange?.(next);
  };
  const kernel = toKernelPositioning(positioning);

  return (
    <DropdownMenu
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
        className={cn(widthClass, 'max-h-[430px]', motion.className, className)}
        style={widthStyle}
        data-motion-handoff={motion['data-motion-handoff']}
        data-filter-input-menu='true'
      >
        {loading ? (
          <div
            className='flex items-center justify-center pt-2 pb-4 text-text-secondary'
            role='status'
            aria-live='polite'
          >
            <Loader size='sm' />
          </div>
        ) : displayValues.length > 0 ? (
          <DropdownMenuGroup className='flex flex-col gap-1'>
            {displayValues.map(option => (
              <ValueMenuItem
                key={String(option.value)}
                option={option}
                // Loose match — values may be stringified after parser round-trip
                // (e.g. pasted "1" vs canonical 1); strict .includes would miss it.
                isChecked={selectedValues.some(v => String(v) === String(option.value))}
                isPending={pendingIds.has(String(option.value))}
                multiSelect={multiSelect}
                registerItem={registerItem}
                highlight={filterText}
                onSelect={() =>
                  handleItemSelect({
                    id: String(option.value),
                    label: option.label,
                    value: option.value,
                  })
                }
              />
            ))}
          </DropdownMenuGroup>
        ) : (
          <MenuEmptyState label={emptyLabel} />
        )}
        <DropdownMenuFooter className='justify-start'>
          <ValueMenuFooterHints multiSelect={multiSelect} />
        </DropdownMenuFooter>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

FlatValueMenu.displayName = 'FlatValueMenu';
