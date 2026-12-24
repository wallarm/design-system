import type { ComponentPropsWithRef, FC } from 'react';

import { CheckboxControl, useCheckboxState } from '@wallarm-org/behaviors/react';

import { Checkmark } from '../../../components/Checkmark';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface CheckboxIndicatorProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/** The box (`aria-hidden`), drawn by `Checkmark` from the checkbox state. */
export const CheckboxIndicator: FC<CheckboxIndicatorProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('indicator', ownTestId);
  const checked = useCheckboxState(state => state.checked) ?? false;

  return (
    <div
      {...props}
      data-testid={testId}
      className={cn('flex items-center justify-center self-start', className)}
    >
      <CheckboxControl asChild>
        <Checkmark checkedState={checked} />
      </CheckboxControl>
    </div>
  );
};

CheckboxIndicator.displayName = 'CheckboxIndicator';
