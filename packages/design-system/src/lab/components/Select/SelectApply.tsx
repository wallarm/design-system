import type { FC } from 'react';

import { SelectApplyTrigger } from '@wallarm-org/behaviors/react';

import { Button, type ButtonProps } from '../../../components/Button';
import { useTestId } from '../../../utils/testId';

export type SelectApplyProps = Omit<ButtonProps, 'type' | 'asChild' | 'as'>;

/** Commits the draft and closes. Rendering one turns apply mode on: picks edit a draft that the options show, while the trigger and the form keep the committed value. The DS `Button` (WithFooter's). */
export const SelectApply: FC<SelectApplyProps> = ({
  variant = 'primary',
  color = 'brand',
  size = 'small',
  children = 'Apply',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('apply', testIdProp);

  return (
    <SelectApplyTrigger asChild>
      <Button {...props} data-testid={testId} variant={variant} color={color} size={size}>
        {children}
      </Button>
    </SelectApplyTrigger>
  );
};

SelectApply.displayName = 'SelectApply';
