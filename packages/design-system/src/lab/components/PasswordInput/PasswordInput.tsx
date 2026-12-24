import { type FC, useState } from 'react';

import {
  PasswordInputControl,
  PasswordInputRoot,
  PasswordInputToggle,
  useMergedRef,
} from '@wallarm-org/behaviors/react';

import { inputVariants } from '../../../components/Input/classes';
import { inputGroupVariants } from '../../../components/InputGroup/classes';
import { Eye, EyeOff } from '../../../icons';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';
import type { InputProps } from '../Input';
import { InputGroupAddon } from '../InputGroup';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface PasswordInputProps extends Omit<InputProps, 'type'> {}

// The primitive's value is text; a native `<input>` takes a number too and shows it as text.
const text = (value: InputProps['value']) => (value === undefined ? undefined : String(value));

/**
 * DS PasswordInput on the behaviors `passwordInput` primitive and the lab Field and Tooltip: the
 * DS group (`password-input`), a DS-styled control (`data-slot="input"`) and a reveal toggle in an
 * addon (R63). Kept from DS: the toggle out of the Tab order (`tabIndex={-1}`) and its label that
 * changes with the state ("Show password" / "Hide password"), so `pressedState={false}` drops the
 * primitive's `aria-pressed`. From the primitive: a pointer press keeps focus and the caret in the
 * field; the password hides again on submit, reset and pagehide; `autocomplete="current-password"`
 * and no spellcheck, autocorrect or autocapitalize; an agent never reads the value.
 */
export const PasswordInput: FC<PasswordInputProps> = ({
  disabled,
  size = 'default',
  invalid: invalidProp,
  className,
  readOnly,
  required,
  name,
  form,
  autoComplete,
  id,
  value,
  defaultValue,
  ref,
  'data-testid': testId,
  ...props
}) => {
  const [visible, setVisible] = useState(false);
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = invalidProp ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;
  // The Field's control attrs: its id and form states go to the primitive, the references to the field.
  const {
    id: fieldId,
    readOnly: fieldReadOnly,
    required: fieldRequired,
    disabled: _fieldDisabled,
    ...attrs
  } = control?.attrs ?? {};
  const mergedRef = useMergedRef<HTMLInputElement>(control?.ref, ref);
  const label = visible ? 'Hide password' : 'Show password';

  return (
    <TestIdProvider value={testId}>
      <PasswordInputRoot
        visible={visible}
        onVisibleChange={setVisible}
        pressedState={false}
        value={text(value)}
        defaultValue={text(defaultValue)}
        disabled={isDisabled}
        readOnly={readOnly ?? (typeof fieldReadOnly === 'boolean' ? fieldReadOnly : undefined)}
        required={required ?? (typeof fieldRequired === 'boolean' ? fieldRequired : undefined)}
        name={name}
        form={form}
        autoComplete={autoComplete}
        controlId={id ?? (typeof fieldId === 'string' ? fieldId : undefined)}
        role='group'
        data-size={size}
        data-testid={testId}
        className={cn(inputGroupVariants({ size }), className)}
      >
        <PasswordInputControl
          {...attrs}
          {...definedProps(props)}
          dataSlot='input'
          className={cn(inputVariants({ error: invalid, size }))}
          aria-invalid={invalid}
          aria-disabled={isDisabled}
          ref={mergedRef}
        />
        <InputGroupAddon align='inline-end'>
          <Tooltip>
            <TooltipTrigger asChild>
              {/* Not a Tab stop, as DS: the reveal is mouse-only (R63). */}
              <PasswordInputToggle
                tabIndex={-1}
                aria-label={label}
                className='flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-50'
              >
                {visible ? (
                  <EyeOff size='md' className='text-icon-secondary' />
                ) : (
                  <Eye size='md' className='text-icon-secondary' />
                )}
              </PasswordInputToggle>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        </InputGroupAddon>
      </PasswordInputRoot>
    </TestIdProvider>
  );
};

PasswordInput.displayName = 'PasswordInput';
