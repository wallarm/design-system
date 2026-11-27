import { type FC, useState } from 'react';
import { InputGroup } from '../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../components/InputGroup/InputGroupAddon';
import type { PasswordInputProps } from '../../components/PasswordInput/PasswordInput';
import { Eye, EyeOff } from '../../icons';
import { useField } from '../Field/FieldContext';
import { Input } from '../Input';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export type { PasswordInputProps };

/** DS PasswordInput on the lab Input and Tooltip: a reveal toggle beside a password input (R63). */
export const PasswordInput: FC<PasswordInputProps> = ({
  disabled,
  size = 'default',
  error,
  className,
  ref,
  'data-testid': testId,
  ...props
}) => {
  const [visible, setVisible] = useState(false);
  // Input resolves Field state itself; the toggle needs the same disabled value (R56).
  const field = useField();
  const isDisabled = disabled ?? field?.disabled ?? false;

  const toggle = () => setVisible(prev => !prev);

  return (
    <InputGroup size={size} className={className} data-slot='password-input' data-testid={testId}>
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        size={size}
        error={error}
        ref={ref}
      />
      <InputGroupAddon align='inline-end'>
        <Tooltip>
          <TooltipTrigger asChild>
            {/* Not a Tab stop, as DS: the reveal is mouse-only (R63). */}
            <button
              type='button'
              tabIndex={-1}
              disabled={isDisabled}
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={toggle}
              className='cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 flex'
            >
              {visible ? (
                <EyeOff size='md' className='text-icon-secondary' />
              ) : (
                <Eye size='md' className='text-icon-secondary' />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>{visible ? 'Hide password' : 'Show password'}</TooltipContent>
        </Tooltip>
      </InputGroupAddon>
    </InputGroup>
  );
};

PasswordInput.displayName = 'PasswordInput';
