import { useState } from 'react';
import type { SelectionProps } from '../../../components/Selection';
import {
  SelectionContext,
  type SelectionContextValue,
} from '../../../components/Selection/SelectionContext';
import { useIsKeyPressed } from '../../../hooks';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';
import { useSelectionState } from './useSelectionState';

export type { SelectionProps };

/**
 * DS `Selection` on the behaviors `createKeySelection` (`useSelectionState`): the same props,
 * context and markup. Items register their `disabled` through the context, as in DS.
 */
export const Selection = <T,>({
  items,
  getItemId,
  value,
  onChange,
  className,
  'data-testid': testId,
  children,
}: SelectionProps<T>) => {
  const [disabledIds, setDisabledIds] = useState<ReadonlySet<string>>(() => new Set());
  const registerDisabled: SelectionContextValue['registerDisabled'] = (id, disabled) => {
    setDisabledIds(was => {
      if (was.has(id) === disabled) return was;
      const next = new Set(was);
      if (disabled) next.add(id);
      else next.delete(id);
      return next;
    });
    return () =>
      setDisabledIds(was => {
        if (!was.has(id)) return was;
        const next = new Set(was);
        next.delete(id);
        return next;
      });
  };
  const shiftKeyRef = useIsKeyPressed('Shift');
  const state = useSelectionState({
    items,
    getItemId,
    value,
    onChange,
    disabledIds: disabledIds as Set<string>,
  });
  const context: SelectionContextValue = {
    ...state,
    toggleItem: (id, opts) =>
      state.toggleItem(id, { shiftKey: opts?.shiftKey ?? shiftKeyRef.current }),
    registerDisabled,
  };

  return (
    <SelectionContext.Provider value={context}>
      <TestIdProvider value={testId}>
        <div
          data-slot='selection'
          data-testid={testId}
          className={cn('relative outline-none', className)}
        >
          {children}
        </div>
      </TestIdProvider>
    </SelectionContext.Provider>
  );
};

Selection.displayName = 'Selection';
