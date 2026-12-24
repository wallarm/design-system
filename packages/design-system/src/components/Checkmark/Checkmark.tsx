import type { FC, HTMLAttributes } from 'react';

import type { CheckboxCheckedState } from '@ark-ui/react/checkbox';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { checkmarkClassNames, choiceIndicatorVariants } from './classes';
import { CheckIcon, IndeterminateIcon } from './icons';

type CheckmarkNativeProps = HTMLAttributes<HTMLDivElement>;

interface CheckmarkBaseProps {
  checkedState?: CheckboxCheckedState;
}

type CheckmarkProps = CheckmarkNativeProps & CheckmarkBaseProps & TestableProps;

export const Checkmark: FC<CheckmarkProps> = ({ checkedState = false, className, ...props }) => (
  <div
    data-slot='checkmark'
    className={cn(checkmarkClassNames, className)}
    data-state={
      checkedState === 'indeterminate' ? 'indeterminate' : checkedState ? 'checked' : 'unchecked'
    }
    {...props}
  >
    <CheckIcon className={cn('absolute inset-0 m-auto', choiceIndicatorVariants())} />
    <IndeterminateIcon
      className={cn('absolute inset-0 m-auto', choiceIndicatorVariants({ state: 'indeterminate' }))}
    />
  </div>
);

Checkmark.displayName = 'Checkmark';
