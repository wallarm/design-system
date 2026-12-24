import { createContext, useContext, type RefObject } from 'react';

import type { ScrollEdges } from '../../hooks/useScrollEdges';
interface ScrollerContextValue extends ScrollEdges {
  viewportRef: RefObject<HTMLDivElement | null>;
}
export const ScrollerContext = createContext<ScrollerContextValue | null>(null);
export const useScrollerContext = () => {
  const context = useContext(ScrollerContext);
  if (!context) throw new Error('Scroller parts must be used inside Scroller');
  return context;
};
