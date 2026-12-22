import { VISIBILITY } from '../components/ScrollArea/ScrollAreaRoot';

const vertical = (el: Element) => el.getAttribute('data-orientation') !== 'horizontal';

/**
 * lookParity options for a lab ScrollArea against the DS one. `scope` is the Ark scope the DS
 * root's `[data-part=…]` selectors read as (`select` for the Select list, whose root is Ark's
 * `Select.List`); `root` the lab root slot; `position` the root's position class (DropdownMenu
 * overrides Zag's `relative` with `static`, as the DS does inline).
 *
 * - `classAliases`: the DS visibility rules (`:has()` and descendant selectors) read as the lab's
 *   (the root's own overflow flags and child combinators, O6);
 * - `labOnlyClasses`: Zag's inline geometry and the theme's hidden native bar, as lab classes.
 */
export function scrollAreaParity({
  scope = 'scroll-area',
  root = 'scroll-area',
  position = 'relative',
}: {
  scope?: string;
  root?: string;
  position?: 'relative' | 'static';
} = {}) {
  const thumb = `[data-slot=${scope}-thumb]`;
  const bar = `[data-slot=${scope}-scrollbar]`;
  // components/ScrollArea/ScrollArea.tsx, its `[data-part=…]` read as data-slot by lookParity.
  const ds = [
    `[&:has([data-overflow-x])_[data-orientation=horizontal]_${thumb}[data-hover]]:opacity-50`,
    `[&:has([data-overflow-y])_[data-orientation=vertical]_${thumb}[data-hover]]:opacity-50`,
    `[&:not(:has([data-overflow-x]))_${bar}[data-orientation=horizontal]]:opacity-0`,
    `[&:not(:has([data-overflow-y]))_${bar}[data-orientation=vertical]]:opacity-0`,
  ];
  return {
    classAliases: Object.fromEntries(ds.map((token, index) => [token, VISIBILITY[index] ?? ''])),
    labOnlyClasses: {
      [root]: position,
      'scroll-area-viewport': 'overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      'scroll-area-content': 'min-w-fit',
      'scroll-area-scrollbar': (el: Element) =>
        vertical(el)
          ? 'absolute touch-none select-none end-0 top-4 bottom-4'
          : 'absolute touch-none select-none start-0 left-4 right-4 bottom-4',
      'scroll-area-thumb': (el: Element) =>
        vertical(el) ? 'h-(--thumb-height)' : 'w-(--thumb-width)',
      'scroll-area-corner': 'absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)',
    },
  };
}
