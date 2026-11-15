import type { ComponentPropsWithRef, FC, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, SwitchReason } from '@wallarm-org/behaviors';
import { SwitchInput, SwitchRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';

export type SwitchChangeDetails = ChangeDetails<SwitchReason>;

export interface SwitchProps
  extends Omit<
      ComponentPropsWithRef<'input'>,
      'type' | 'role' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'
    >,
    TestableProps {
  checked?: boolean;
  defaultChecked?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: boolean, details: SwitchChangeDetails) => void;
  /** Sent as `name=value` while on (default "on"). */
  value?: string;
  children?: ReactNode;
}

// components/Switch's root, with its `[data-part=description]` selectors on the data-slot.
const switchVariants = cva([
  // Layout ---- basic
  'items-center gap-x-8',
  // Layout ---- no Description
  '[&:not(:has([data-slot=switch-description]))]:flex',
  // Layout ---- with Description
  '[&:has([data-slot=switch-description])]:grid',
  '[&:has([data-slot=switch-description])]:grid-cols-[40px_auto]',
  '*:data-[slot=switch-description]:col-start-2 *:data-[slot=switch-description]:col-end-3',
  // Active
  '[&:not([data-disabled])]:cursor-pointer',
  // Disabled
  'data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed',
]);

/**
 * A switch: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="checkbox" role="switch">`, which takes `ref` and every other
 * prop.
 */
export const Switch: FC<SwitchProps> = ({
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
}) => (
  <TestIdProvider value={testId}>
    <SwitchRoot
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange}
      value={value}
      name={name}
      disabled={disabled}
      required={required}
      style={style}
      data-testid={testId}
      className={cn(switchVariants(), className)}
    >
      {children}
      <SwitchInput {...props} data-testid={testId && `${testId}--input`} className='sr-only' />
    </SwitchRoot>
  </TestIdProvider>
);

Switch.displayName = 'Switch';
