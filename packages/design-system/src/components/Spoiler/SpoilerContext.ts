import { createContext, useContext, type RefObject } from 'react';

interface SpoilerContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  overflowing: boolean;
  setOverflowing: (overflowing: boolean) => void;
  maxHeight: number;
  fade: boolean;
  contentId: string;
  setContentId: (id: string) => void;
  rootRef: RefObject<HTMLDivElement | null>;
}

export const SpoilerContext = createContext<SpoilerContextValue | null>(null);
export const useSpoilerContext = () => useContext(SpoilerContext);
