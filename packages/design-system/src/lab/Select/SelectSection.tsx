import type { ButtonHTMLAttributes, FC, HTMLAttributes, MouseEvent, ReactNode, Ref } from 'react';
import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
} from '../../components/DropdownMenu/classes';
import { Check } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface SelectSectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/**
 * Rows at the bottom of the top level that are not part of the path — «Show organization
 * policies» — under a divider. Placed through `SelectLevels footer`. FilterCascadeSection's copy.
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
      className={cn(
        // The divider is the `DropdownMenuSeparator` line.
        'flex flex-col gap-1 before:mx-8 before:my-4 before:h-px before:bg-border-primary',
        className,
      )}
    />
  );
};

SelectSection.displayName = 'SelectSection';

export interface SelectCheckboxItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Before the label, in the options' 16px icon slot — a status dot. */
  icon?: ReactNode;
}

/**
 * A toggle row in a `SelectSection`: it never picks and never closes; ✓ at the end when on.
 * Enter and Space reach the button natively — the kernel leaves keys on a button in the content
 * alone — so it needs no FilterCascade-style stopPropagation.
 */
export const SelectCheckboxItem: FC<SelectCheckboxItemProps> = ({
  checked,
  onCheckedChange,
  onClick,
  icon,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('checkbox-item', testIdProp);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) onCheckedChange?.(!checked);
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
      className={cn(
        dropdownMenuItemVariants({ variant: 'default' }),
        'w-full text-left focus-visible:bg-states-primary-hover',
        // Figma: a row that is on reads as picked.
        'data-[state=checked]:bg-states-primary-active',
        className,
      )}
    >
      {icon && <span className='flex h-20 w-16 shrink-0 items-center justify-center'>{icon}</span>}
      <span className='min-w-0 flex-1 truncate'>{children}</span>
      <span className={dropdownMenuItemIndicatorClassName}>{checked && <Check />}</span>
    </button>
  );
};

SelectCheckboxItem.displayName = 'SelectCheckboxItem';
