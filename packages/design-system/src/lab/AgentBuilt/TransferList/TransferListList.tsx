import type { ComponentProps, ReactNode } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { transferListListClasses } from './classes';
import { TransferListParts } from './parts';
import type { TransferListSide } from './transferListPrimitive';

export type TransferListListProps = Omit<
  ComponentProps<typeof TransferListParts.List>,
  'children' | 'value'
> & {
  /** Which list this is, a key of the value. */
  side: TransferListSide;
  /**
   * The list's options, or a function of its item keys in order: it works without a controlled
   * value, and shows a move's draft, the moving item where it would land.
   */
  children?: ReactNode | ((items: string[]) => ReactNode);
};

/** One of the two lists: a listbox of `TransferListOption`s with its own tab stop. */
export function TransferListList({ side, className, children, ...props }: TransferListListProps) {
  const testId = useTestId(`list-${side}`);
  const items = TransferListParts.useRoot((state, api) => api.transfer.lists(state)[side]) ?? [];
  return (
    <TransferListParts.List
      data-testid={testId}
      {...props}
      value={side}
      className={cn(transferListListClasses, className)}
    >
      <TestIdProvider value={testId}>
        {typeof children === 'function' ? children(items) : children}
      </TestIdProvider>
    </TransferListParts.List>
  );
}
TransferListList.displayName = 'TransferListList';
