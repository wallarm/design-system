import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { transferListClasses } from './classes';
import { TransferListParts } from './parts';

export type TransferListProps = ComponentProps<typeof TransferListParts.Root>;

export function TransferList({ className, ...props }: TransferListProps) {
  return <TransferListParts.Root {...props} className={cn(transferListClasses, className)} />;
}
TransferList.displayName = 'TransferList';
