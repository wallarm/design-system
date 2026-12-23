import type { RefObject } from 'react';

export interface CommandContextValue {
  query: string;
  setQuery: (query: string) => void;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  close: () => void;
  getItems: () => HTMLElement[];
  /** Enabled items in DOM order, kept current by CommandBody. */
  items: HTMLElement[];
  setItems: (items: HTMLElement[]) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  listRef: RefObject<HTMLDivElement | null>;
}
