import {
  useLayoutEffect,
  type FC,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';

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

  const onQueryChangeRef = useRef(onQueryChange);
  useLayoutEffect(() => {
    onQueryChangeRef.current = onQueryChange;
  });

  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setQueryState('');
      setActiveIndex(0);
    }
  }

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
      inputRef,
      listRef,
    }),
    [query, activeIndex, setQuery, close, getItems],
  );

  return <CommandContext.Provider value={contextValue}>{children}</CommandContext.Provider>;
};
