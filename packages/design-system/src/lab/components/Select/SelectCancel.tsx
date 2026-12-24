import type { FC } from 'react';

import { SelectCancelTrigger } from '@wallarm-org/behaviors/react';

import { Button, type ButtonProps } from '../../../components/Button';
import { useTestId } from '../../../utils/testId';

export type SelectCancelProps = Omit<ButtonProps, 'type' | 'asChild' | 'as'>;

/** Drops the draft and closes (Escape and an outside press do too). The DS `Button` (WithFooter's). */
export const SelectCancel: FC<SelectCancelProps> = ({
  variant = 'ghost',
  color = 'neutral',
  size = 'small',
  children = 'Cancel',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('cancel', testIdProp);

  return (
    <SelectCancelTrigger asChild>
      <Button {...props} data-testid={testId} variant={variant} color={color} size={size}>
        {children}
      </Button>
    </SelectCancelTrigger>
  );
};

SelectCancel.displayName = 'SelectCancel';
