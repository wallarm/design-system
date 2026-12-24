import type { ComponentPropsWithRef, FC, ReactNode } from 'react';

import type { ChangeDetails, SwitchReason } from '@wallarm-org/behaviors';
import { SwitchInput, SwitchRoot, useMergedRef } from '@wallarm-org/behaviors/react';
import { cva } from 'class-variance-authority';

import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { definedProps, fieldInputAttrs, useField, useFieldControl } from '../Field/FieldContext';

export type SwitchCheckedChangeReason = SwitchReason;
export type SwitchCheckedChangeDetails = ChangeDetails<SwitchCheckedChangeReason>;

export interface SwitchProps
  extends
    Omit<
      ComponentPropsWithRef<'input'>,
      'type' | 'role' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'
    >,
    TestableProps {
  checked?: boolean;
  defaultChecked?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: boolean, details: SwitchCheckedChangeDetails) => void;
  /** Sent as `name=value` while on (default "on"). */
  value?: string;
  /** `aria-invalid` on the input, `data-invalid` on the parts. Default: the enclosing Field's. */
  invalid?: boolean;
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
  'data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
]);

/**
 * A switch: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="checkbox" role="switch">`, which takes `ref` and every other
 * prop. In a Field the input is the Field's control, as Ark's (R66).
 */
export const Switch: FC<SwitchProps> = ({
  checked,
  defaultChecked,
  onCheckedChange,
  value,
  name,
  disabled,
  required,
  invalid,
  readOnly,
  className,
  style,
  children,
  'data-testid': testId,
  ref,
  ...props
}) => {
  const field = useField();
  const control = useFieldControl();
  const mergedRef = useMergedRef<HTMLInputElement>(control?.ref, ref);

  return (
    <TestIdProvider value={testId}>
      <SwitchRoot
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        value={value}
        name={name}
        disabled={disabled ?? field?.disabled}
        required={required ?? field?.required}
        invalid={invalid ?? field?.invalid}
        readOnly={readOnly ?? field?.readOnly}
        style={style}
        data-testid={testId}
        className={cn(switchVariants(), className)}
      >
        {children}
        <SwitchInput
          {...fieldInputAttrs(control)}
          {...definedProps(props)}
          ref={mergedRef}
          data-testid={testId && `${testId}--input`}
          className='sr-only'
        />
      </SwitchRoot>
    </TestIdProvider>
  );
};

Switch.displayName = 'Switch';
