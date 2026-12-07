import { type ComponentProps, createContext, use } from 'react';
import { ListboxRoot, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { transferListListClasses } from './classes';
import { TransferListParts } from './parts';
import type { TransferListSide } from './transferListPrimitive';

const SideContext = createContext<TransferListSide>('available');
export const useTransferListSide = () => use(SideContext);

export type TransferListListProps = Omit<
  ComponentProps<typeof ListboxRoot>,
  'multiple' | 'value' | 'defaultValue' | 'onValueChange' | 'deselectable'
> & { side: TransferListSide };

export function TransferListList({ side, className, ...props }: TransferListListProps) {
  const testId = useTestId(`list-${side}`);
  const selected = TransferListParts.useRoot(state => state.selected[side]) ?? [];
  const disabled = TransferListParts.useRoot(state => state.disabled);
  const select = TransferListParts.useRoot((_state, api) => api.select);
  return (
    <SideContext value={side}>
      <ListboxRoot
        data-testid={testId}
        disabled={disabled}
        {...props}
        multiple
        value={selected}
        onValueChange={value => select?.(side, value)}
        className={cn(transferListListClasses, className)}
      />
    </SideContext>
  );
}
TransferListList.displayName = 'TransferListList';
