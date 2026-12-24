import type { ComponentPropsWithRef, FC } from 'react';

import { RadioGroupItemText } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useRadioGroupItemContext } from './RadioGroupContext';

export interface RadioGroupLabelProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/** The radio's name: the input is labelled by it. */
export const RadioGroupLabel: FC<RadioGroupLabelProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { value, disabled } = useRadioGroupItemContext();
  const testId = useTestId('label', ownTestId);

  return (
    <RadioGroupItemText
      {...props}
      value={value}
      disabled={disabled}
      data-testid={testId}
      className={cn('flex gap-4 font-sans text-sm font-normal text-text-primary', className)}
    />
  );
};

RadioGroupLabel.displayName = 'RadioGroupLabel';
