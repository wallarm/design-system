import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { transferListActionsClasses } from './classes';
import { TransferListParts } from './parts';

export type TransferListActionsProps = ComponentProps<typeof TransferListParts.Actions>;

/** The column between the lists that holds the move buttons. */
export function TransferListActions({ className, ...props }: TransferListActionsProps) {
  return (
    <TransferListParts.Actions
      data-testid={useTestId('actions')}
      {...props}
      className={cn(transferListActionsClasses, className)}
    />
  );
}
TransferListActions.displayName = 'TransferListActions';
