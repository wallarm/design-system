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
    {multiSelect ? (
      <div className='flex shrink-0 items-start justify-end ml-auto'>
        <Checkmark checkedState={isChecked} />
      </div>
    ) : isChecked ? (
      <div className='flex shrink-0 items-start justify-end ml-auto'>
        <Checkmark checkedState={true} />
      </div>
    ) : null}

    {/* Submenu arrow */}
    {option.hasSubmenu && !multiSelect && (
      <div className='flex items-center text-text-secondary ml-auto'>
        <ChevronRight />
      </div>
    )}
  </DropdownMenuItem>
);

ValueMenuItem.displayName = 'ValueMenuItem';
