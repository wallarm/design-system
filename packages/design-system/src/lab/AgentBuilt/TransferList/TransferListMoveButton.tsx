import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { transferListMoveButtonClasses } from './classes';
import { TransferListParts } from './parts';

export type TransferListMoveButtonProps = ComponentProps<typeof TransferListParts.MoveButton>;

/** Moves the selection out of the list `from`. Name it (`aria-label="Add selected"`). */
export function TransferListMoveButton({ className, ...props }: TransferListMoveButtonProps) {
  const testId = useTestId(`move-${props.from}`);
  return (
    <TransferListParts.MoveButton
      data-testid={testId}
      {...props}
      className={cn(transferListMoveButtonClasses, className)}
    />
  );
}
TransferListMoveButton.displayName = 'TransferListMoveButton';
