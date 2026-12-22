import type { FC, HTMLAttributes } from 'react';

import type { CheckboxCheckedState } from '@ark-ui/react/checkbox';

import type { TestableProps } from '../../utils/testId';
import { checkmarkClassNames } from './classes';
import { CheckIcon, IndeterminateIcon } from './icons';

type CheckmarkNativeProps = HTMLAttributes<HTMLDivElement>;

interface CheckmarkBaseProps {
  checkedState?: CheckboxCheckedState;
}

type CheckmarkProps = CheckmarkNativeProps & CheckmarkBaseProps & TestableProps;

export const Checkmark: FC<CheckmarkProps> = ({ checkedState = false, ...props }) => (
  <div
    className={checkmarkClassNames}
    data-state={
      checkedState === 'indeterminate' ? 'indeterminate' : checkedState ? 'checked' : 'unchecked'
    }
    {...props}
  >
    {checkedState === 'indeterminate' ? (
      <IndeterminateIcon />
    ) : checkedState ? (
      <CheckIcon />
    ) : (
      false
    )}
  </div>
);
