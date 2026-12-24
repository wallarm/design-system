import { createContext, type ReactElement } from 'react';

import { createScrollAreaParts, useTestId as useKernelTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import type { ScrollAreaProps } from './ScrollArea';

/** The root `data-slot`s the DS keys CSS on: its own, DrawerBody's and the Select list's. */
export type ScrollAreaRootSlot = 'scroll-area' | 'drawer-body' | 'select-list';

const partsFor = (slot: ScrollAreaRootSlot) =>
  createScrollAreaParts({
    root: { as: 'div', slot },
    viewport: 'div',
    // DrawerBody's content keeps its DS slot: the panel CSS pads it by that slot.
    content: slot === 'drawer-body' ? { as: 'div', slot: 'drawer-scroll-area-content' } : 'div',
    scrollbar: 'div',
    thumb: 'div',
    corner: 'div',
  });

// One parts set per root slot, built once: the root picks one, the other parts render from it.
const SETS = {
  'scroll-area': partsFor('scroll-area'),
  'drawer-body': partsFor('drawer-body'),
  'select-list': partsFor('select-list'),
};

/**
 * The root's parts set, and the kernel cascade around the root: the kernel root resets it to its
 * own test id (its parts derive from it), so `ScrollAreaContent` gives it back to the children.
 */
export const ScrollAreaPartsContext = createContext<{
  parts: (typeof SETS)['scroll-area'];
  outer: string | undefined;
}>({ parts: SETS['scroll-area'], outer: undefined });

/**
 * components/ScrollArea/ScrollArea.tsx's visibility rules, on the root's own overflow flags and
 * child combinators: an inner area's or another widget's parts never match (O6). Order: the x and
 * y thumb, then the x and y bar, as the DS writes them. Written out whole: Tailwind reads classes
 * from the source text.
 */
export const VISIBILITY = [
  '[&[data-overflow-x]>[data-slot=scroll-area-scrollbar][data-orientation=horizontal]>[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
  '[&[data-overflow-y]>[data-slot=scroll-area-scrollbar][data-orientation=vertical]>[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
  '[&:not([data-overflow-x])>[data-slot=scroll-area-scrollbar][data-orientation=horizontal]]:opacity-0',
  '[&:not([data-overflow-y])>[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:opacity-0',
];

export interface ScrollAreaRootProps extends ScrollAreaProps {
  /** The root's `data-slot` (DS CSS keys on `drawer-body` and `select-list`). Internal. */
  slot?: ScrollAreaRootSlot;
  /** `false` for active-descendant lists: the viewport never becomes a tab stop (O2). */
  tabStop?: boolean;
}

/**
 * The lab ScrollArea root, also what DrawerBody, SelectContent and DropdownMenuContent render
 * (not in `index.ts`). Its own test id is the base of its parts' (a private cascade, #4).
 */
export const ScrollAreaRoot = ({
  slot = 'scroll-area',
  tabStop,
  className,
  ...props
}: ScrollAreaRootProps): ReactElement => {
  const parts = SETS[slot];
  const outer = useKernelTestId();
  return (
    <ScrollAreaPartsContext value={{ parts, outer }}>
      <parts.Root
        {...props}
        tabStop={tabStop}
        // Zag's inline `position: relative`, then components/ScrollArea/ScrollArea.tsx.
        className={cn('relative', 'h-full outline-none', VISIBILITY, className)}
      />
    </ScrollAreaPartsContext>
  );
};

ScrollAreaRoot.displayName = 'ScrollAreaRoot';
