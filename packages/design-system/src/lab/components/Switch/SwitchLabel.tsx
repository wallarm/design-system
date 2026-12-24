import type { ComponentPropsWithRef, FC } from 'react';

import { SwitchLabel as LabelPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface SwitchLabelProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/** The switch's name: the input is labelled by it. */
export const SwitchLabel: FC<SwitchLabelProps> = ({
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
        'flex items-center gap-4',
        'font-sans text-sm font-normal text-text-primary',
        className,
      )}
    />
  );
};

SwitchLabel.displayName = 'SwitchLabel';
