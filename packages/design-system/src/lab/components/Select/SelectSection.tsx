import type {
  ButtonHTMLAttributes,
  FC,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  Ref,
} from 'react';

import { type ChangeDetails, changeDetails } from '@wallarm-org/behaviors';

import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
} from '../../../components/DropdownMenu/classes';
import {
  filterCascadeCheckboxItemClassNames,
  filterCascadeSectionClassNames,
} from '../../../components/FilterCascade/classes';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface SelectSectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/**
 * Rows at the bottom of the top level that are not part of the path — «Show organization
 * policies» — under a divider. Placed through `SelectLevels footer`. FilterCascadeSection's look.
 */
export const SelectSection: FC<SelectSectionProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('section', testIdProp);
  return (
    <div
      role='group'
      {...props}
      data-slot='select-section'
      data-testid={testId}
      className={cn(filterCascadeSectionClassNames, className)}
    />
  );
};

SelectSection.displayName = 'SelectSection';

// The keys the list keymap moves the highlight or the level with. FilterCascade's row ignores
// them (X2); the kernel skips a prevented keydown, so preventing them keeps the list as it was.
const LIST_MOVE_KEYS = new Set(['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** A click on the row (Enter and Space click the button natively). */
export type SelectCheckboxItemCheckedChangeReason = 'press';
export type SelectCheckboxItemCheckedChangeDetails =
  ChangeDetails<SelectCheckboxItemCheckedChangeReason>;

export interface SelectCheckboxItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'>, TestableProps {
  ref?: Ref<HTMLButtonElement>;
  checked: boolean;
  onCheckedChange?: (checked: boolean, details: SelectCheckboxItemCheckedChangeDetails) => void;
  /** Before the label, in the options' 16px icon slot — a status dot. */
  icon?: ReactNode;
}

/**
 * A toggle row in a `SelectSection`: it never picks and never closes; ✓ at the end when on.
 * Enter and Space reach the button natively — the kernel leaves them on a button in the content
 * alone — so it needs no FilterCascade-style stopPropagation. The arrows, Home and End do nothing.
 */
export const SelectCheckboxItem: FC<SelectCheckboxItemProps> = ({
  checked,
  onCheckedChange,
  onClick,
  onKeyDown,
  icon,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('checkbox-item', testIdProp);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      onCheckedChange?.(!checked, changeDetails('press', event.nativeEvent));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (LIST_MOVE_KEYS.has(event.key)) event.preventDefault();
  };

  return (
    <button
      type='button'
      role='menuitemcheckbox'
      aria-checked={checked}
      {...props}
      data-slot='select-checkbox-item'
      data-testid={testId}
      data-state={checked ? 'checked' : 'unchecked'}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        dropdownMenuItemVariants({ variant: 'default' }),
        filterCascadeCheckboxItemClassNames,
        className,
      )}
    >
      {icon && <span className='flex h-20 w-16 shrink-0 items-center justify-center'>{icon}</span>}
      <span className='min-w-0 flex-1 truncate'>{children}</span>
      <span
        className={cn(
          dropdownMenuItemIndicatorClassName,
          'transition-opacity duration-fade ease-out',
          !checked && 'opacity-0',
        )}
      >
        <Check />
      </span>
    </button>
  );
};

SelectCheckboxItem.displayName = 'SelectCheckboxItem';
