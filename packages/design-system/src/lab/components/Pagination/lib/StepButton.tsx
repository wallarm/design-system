import type { FC } from 'react';

import { Button, type ButtonProps } from '../../../../components/Button';

/**
 * The DS step: the kernel leaves a step at its end focusable (`aria-disabled`, as UI SDK); the DS
 * (Ark) disables it natively, which the twin keeps.
 */
export const StepButton: FC<ButtonProps> = ({
  'aria-disabled': ariaDisabled,
  disabled,
  ...props
}) => <Button {...props} disabled={disabled || ariaDisabled === 'true' || ariaDisabled === true} />;
