import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { Check } from '../../../icons';
import { cn } from '../../../recipes';
import {
  transferListIndicatorClasses,
  transferListOptionClasses,
  transferListOptionTextClasses,
} from './classes';
import { TransferListParts } from './parts';

export type TransferListOptionProps = ComponentProps<typeof TransferListParts.Option>;

/** An item. Render it in the list its key is in: `TransferListList`'s function children give them. */
export function TransferListOption({ className, children, ...props }: TransferListOptionProps) {
  const testId = useTestId(`option-${props.value}`);
  return (
    <TransferListParts.Option
      data-testid={testId}
      {...props}
      className={cn(transferListOptionClasses, className)}
    >
      <span className={transferListOptionTextClasses}>{children}</span>
      <Check aria-hidden className={transferListIndicatorClasses} />
    </TransferListParts.Option>
  );
}
TransferListOption.displayName = 'TransferListOption';
