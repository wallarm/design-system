import { type FC, type ReactNode, useLayoutEffect, useRef } from 'react';
import { cn } from '../../utils/cn';

// Zag's (scroll-area machine) smallest thumb.
const MIN_THUMB = 20;

const flag = (el: Element, name: string, on: boolean) => el.toggleAttribute(name, on);

/**
 * The DS `ScrollArea` as `DropdownMenuContent` uses it (an Ark part, so not importable here): the
 * same parts and classes, a native scroller with its bar hidden, and Zag's hover-shown thumb,
 * sized and moved from the scroll metrics. `[data-part=…]` selectors are the `data-slot` ones.
 * ponytail: no thumb drag or track press (Ark has both); add them with a scroll-area behavior.
 */
export const DropdownMenuScrollArea: FC<{ children: ReactNode }> = ({ children }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const viewport = viewportRef.current;
    const bar = barRef.current;
    const thumb = thumbRef.current;
    if (!root || !viewport || !bar || !thumb) return;
    // Zag `setThumbSize`, vertical only (the content takes `!min-w-0`, so nothing overflows across).
    const measure = () => {
      const { scrollHeight, clientHeight, scrollTop } = viewport;
      if (scrollHeight === 0) return;
      const overflow = clientHeight < scrollHeight;
      for (const el of root.querySelectorAll('[data-slot^=scroll-area]'))
        flag(el, 'data-overflow-y', overflow);
      flag(root, 'data-overflow-y', overflow);
      const height = Math.max(
        MIN_THUMB,
        (overflow ? Math.min(bar.offsetHeight, clientHeight) : 0) * (clientHeight / scrollHeight),
      );
      const room = bar.offsetHeight - height;
      const y = Math.min(room, Math.max(0, (scrollTop / (scrollHeight - clientHeight)) * room));
      root.style.setProperty('--thumb-height', `${height}px`);
      root.style.setProperty('--thumb-y', `${Number.isFinite(y) ? y : 0}px`);
    };
    // Zag's hover: the pointer over the area shows the thumb (`data-hover`).
    const hover = (on: boolean) => () => {
      for (const el of [bar, thumb]) flag(el, 'data-hover', on);
    };
    const enter = hover(true);
    const leave = hover(false);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    viewport.addEventListener('scroll', measure);
    root.addEventListener('pointerenter', enter);
    root.addEventListener('pointermove', enter);
    root.addEventListener('pointerleave', leave);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', measure);
      root.removeEventListener('pointerenter', enter);
      root.removeEventListener('pointermove', enter);
      root.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-slot='scroll-area'
      role='presentation'
      className={cn(
        // components/ScrollArea/ScrollArea.tsx
        'h-full outline-none',
        '[&:has([data-overflow-x])_[data-orientation=horizontal]_[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
        '[&:has([data-overflow-y])_[data-orientation=vertical]_[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
        '[&:not(:has([data-overflow-x]))_[data-slot=scroll-area-scrollbar][data-orientation=horizontal]]:opacity-0',
        '[&:not(:has([data-overflow-y]))_[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:opacity-0',
        // components/DropdownMenu/DropdownMenuContent.tsx (Ark's `position: static` is the default here)
        'flex flex-col min-h-0',
      )}
    >
      <div
        ref={viewportRef}
        data-slot='scroll-area-viewport'
        role='presentation'
        className={cn(
          'h-full outline-none',
          // dropdownMenuClassNames' `[&_[data-part=viewport]]:overscroll-none`, on the viewport itself.
          'overscroll-none',
          // Ark's inline `overflow: auto` and theme/index.css's `[data-scope=scroll-area]` rule.
          'overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        )}
      >
        {/* !min-w-0 overrides the fit-content min-width of the DS ScrollArea content */}
        <div
          data-slot='scroll-area-content'
          role='presentation'
          className={cn('h-full outline-none', 'flex flex-col gap-1 !min-w-0')}
        >
          {children}
        </div>
      </div>
      {/* components/ScrollArea/ScrollAreaScrollbar.tsx, vertical; Ark's inline placement as classes */}
      <div
        ref={barRef}
        data-slot='scroll-area-scrollbar'
        data-orientation='vertical'
        className={cn(
          'z-30 bg-transparent rounded-8 transition-opacity overflow-hidden',
          'w-4 mr-3 my-auto',
          'absolute end-0 top-4 bottom-4 touch-none select-none',
        )}
      >
        <div
          ref={thumbRef}
          data-slot='scroll-area-thumb'
          data-orientation='vertical'
          className={cn(
            'bg-badge-slate-dark-alt opacity-0 transition-opacity',
            'w-4',
            'h-(--thumb-height) translate-y-(--thumb-y)',
          )}
        />
      </div>
    </div>
  );
};

DropdownMenuScrollArea.displayName = 'DropdownMenuScrollArea';
