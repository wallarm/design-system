import type { FC } from 'react';

import { Badge } from '../../../../../components/Badge';
import { Checkmark } from '../../../../../components/Checkmark';
import { Text } from '../../../../../components/Text';
import { ChevronRight } from '../../../../../icons/ChevronRight';
import { DropdownMenuItem } from '../../../DropdownMenu';
import type { ValueOption } from './FilterInputValueMenu';
import { highlightMatch } from './highlightMatch';

interface ValueMenuItemProps {
  option: ValueOption;
  isChecked: boolean;
  isPending: boolean;
  multiSelect: boolean;
  onSelect: () => void;
  registerItem?: (id: string) => (el: HTMLElement | null) => void;
  /** Active search query — matched substrings in label/description are emphasized. */
  highlight?: string;
}

export const ValueMenuItem: FC<ValueMenuItemProps> = ({
  option,
  isChecked,
  isPending,
  multiSelect,
  onSelect,
  registerItem,
  highlight,
}) => (
  <DropdownMenuItem
    key={String(option.value)}
    value={String(option.value)}
    ref={registerItem?.(String(option.value))}
    onSelect={onSelect}
    className={isPending ? 'bg-states-primary-hover' : undefined}
  >
    {option.icon}
    {/* Badge */}
    {option.badge ? (
      <Badge color={option.badge.color} type='secondary' variant='default'>
        {option.badge.text}
      </Badge>
    ) : (
      <div className='min-w-0'>
        <Text size='sm' truncate>
          {highlightMatch(option.label, highlight)}
        </Text>
        {option.description && (
          <Text size='xs' color='secondary' truncate>
            {highlightMatch(option.description, highlight)}
          </Text>
        )}
      </div>
    )}

    {/* Checkbox for multi-select, checkmark for single-select */}
    <div className='ml-auto flex shrink-0 items-start justify-end'>
      <Checkmark
        checkedState={isChecked}
        className={
          !multiSelect
            ? 'transition-opacity duration-fade ease-out data-[state=unchecked]:opacity-0 motion-reduce:transition-opacity'
            : undefined
        }
      />
    </div>

    {/* Submenu arrow */}
    {/* oxlint-disable-next-line typescript/no-deprecated -- back-compat: consumers still passing `hasSubmenu` keep their arrow */}
    {option.hasSubmenu && !multiSelect && (
      <div className='ml-auto flex items-center text-text-secondary'>
        <ChevronRight />
      </div>
    )}
  </DropdownMenuItem>
);

ValueMenuItem.displayName = 'ValueMenuItem';
