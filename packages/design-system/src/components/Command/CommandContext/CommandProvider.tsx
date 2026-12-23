import { type FC, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useSyncRef } from '../../../hooks/useSyncRef';
import { CommandContext } from './CommandContext';
import type { CommandContextValue } from './types';

interface CommandProviderProps {
  children: ReactNode;
  open?: boolean;
  onQueryChange?: (query: string) => void;
  onClose: () => void;
}

export const CommandProvider: FC<CommandProviderProps> = ({
  children,
  open,
  onQueryChange,
  onClose,
}) => {
  const [query, setQueryState] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<HTMLElement[]>([]);

  const onQueryChangeRef = useRef(onQueryChange);
  useSyncRef(onQueryChangeRef, onQueryChange);

  const onCloseRef = useRef(onClose);
  useSyncRef(onCloseRef, onClose);

  useEffect(() => {
    if (open) {
      // oxlint-disable-next-line react/set-state-in-effect -- reset the query and highlight each time the palette opens.
      setQueryState('');
      setActiveIndex(0);
    }
  }, [open]);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
    setActiveIndex(0);
    onQueryChangeRef.current?.(value);
  }, []);

  const close = useCallback(() => {
    onCloseRef.current();
  }, []);

  const getItems = useCallback(
    () =>
      listRef.current
        ? Array.from(
            listRef.current.querySelectorAll<HTMLElement>('[data-search-item]:not([disabled])'),
          )
        : [],
    [],
  );

  const contextValue = useMemo<CommandContextValue>(
    () => ({
      query,
      setQuery,
      activeIndex,
      setActiveIndex,
      close,
      getItems,
      items,
      setItems,
      inputRef,
      listRef,
    }),
    [query, activeIndex, setQuery, close, getItems, items],
  );

  return <CommandContext.Provider value={contextValue}>{children}</CommandContext.Provider>;
};
