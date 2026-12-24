import type { ComponentPropsWithRef, FC } from 'react';

import { CheckboxLabel as LabelPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface CheckboxLabelProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/** The checkbox's name: the input is labelled by it. */
export const CheckboxLabel: FC<CheckboxLabelProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('label', ownTestId);

  return (
    <LabelPart
      {...props}
      data-testid={testId}
      className={cn(
        // Layout
        'flex gap-4',
        // Text
        'font-sans text-sm font-normal text-text-primary',
        className,
      )}
    />
  );
};

CheckboxLabel.displayName = 'CheckboxLabel';
