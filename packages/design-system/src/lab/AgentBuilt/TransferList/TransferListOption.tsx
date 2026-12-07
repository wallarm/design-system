import type { ComponentProps } from 'react';
import {
  ListboxItem,
  ListboxItemIndicator,
  ListboxItemText,
  TestIdProvider,
  useTestId,
} from '@wallarm-org/behaviors/react';
import { Check } from '../../../icons';
import { cn } from '../../../recipes';
import {
  transferListIndicatorClasses,
  transferListOptionClasses,
  transferListOptionTextClasses,
} from './classes';
import { TransferListParts } from './parts';
import { useTransferListSide } from './TransferListList';

export type TransferListOptionProps = ComponentProps<typeof ListboxItem> & { value: string };

/** An item; render every item in both lists, and each shows only in the list that holds it. */
export function TransferListOption({ className, children, ...props }: TransferListOptionProps) {
  const side = useTransferListSide();
  const chosen = TransferListParts.useRoot(state => state.value.includes(props.value));
  const testId = useTestId(`option-${props.value}`);
  if (chosen !== (side === 'chosen')) return null;
  return (
    <ListboxItem
      data-testid={testId}
      {...props}
      className={cn(transferListOptionClasses, className)}
    >
      <TestIdProvider value={testId}>
        <ListboxItemText className={transferListOptionTextClasses}>{children}</ListboxItemText>
        <ListboxItemIndicator className={transferListIndicatorClasses}>
          <Check />
        </ListboxItemIndicator>
      </TestIdProvider>
    </ListboxItem>
  );
}
TransferListOption.displayName = 'TransferListOption';
