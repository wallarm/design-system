import type { ComponentPropsWithRef, FC, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, CheckboxReason, CheckedState } from '@wallarm-org/behaviors';
import { CheckboxInput, CheckboxRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { useCheckboxGroupVariant } from './CheckboxContext';

export type CheckboxCheckedState = CheckedState;
export type CheckboxChangeDetails = ChangeDetails<CheckboxReason>;

export interface CheckboxProps
  extends Omit<
      ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'
    >,
    TestableProps {
  checked?: CheckboxCheckedState;
  defaultChecked?: CheckboxCheckedState;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: CheckboxCheckedState, details: CheckboxChangeDetails) => void;
  /** Sent as `name=value` while checked (default "on"); inside a CheckboxGroup, its key. */
  value?: string;
  children?: ReactNode;
}

// components/Checkbox's root, with its `[data-part=description]` selectors on the data-slot.
export const checkboxVariants = cva(
  [
    // Layout ---- basic
    'items-center gap-x-8',
    // Layout ---- no Description
    '[&:not(:has([data-slot=checkbox-description]))]:flex',
    // Layout ---- with Description
    '[&:has([data-slot=checkbox-description])]:grid',
    '[&:has([data-slot=checkbox-description])]:grid-cols-[16px_auto]',
    '*:data-[slot=checkbox-description]:col-start-2 *:data-[slot=checkbox-description]:col-end-3',
    // Active
    '[&:not([data-disabled])]:cursor-pointer',
    // Disabled
    'data-disabled:pointer-none data-disabled:cursor-not-allowed',
  ],
  {
    variants: {
      // The box a card group draws around each checkbox (components/CheckboxGroup's
      // `[&_[data-part=root]]:…` classes, on the checkbox itself).
      card: {
        true: 'py-12 pl-12 pr-16 rounded-8 border bg-bg-surface-2 transition-colors overlay',
        false: '',
      },
    },
  },
);

/**
 * A checkbox: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="checkbox">`, which takes `ref` and every other prop.
 */
export const Checkbox: FC<CheckboxProps> = ({
  checked,
  defaultChecked,
  onCheckedChange,
  value,
  name,
  disabled,
  required,
  className,
  style,
  children,
  'data-testid': testId,
  ...props
}) => {
  const variant = useCheckboxGroupVariant();

  return (
    <TestIdProvider value={testId}>
      <CheckboxRoot
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        value={value}
        name={name}
        disabled={disabled}
        required={required}
        style={style}
        data-testid={testId}
        className={cn(checkboxVariants({ card: variant === 'card' }), className)}
      >
        {children}
        <CheckboxInput {...props} data-testid={testId && `${testId}--input`} className='sr-only' />
      </CheckboxRoot>
    </TestIdProvider>
  );
};

Checkbox.displayName = 'Checkbox';
