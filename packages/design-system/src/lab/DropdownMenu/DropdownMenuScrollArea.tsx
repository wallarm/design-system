import {
  type ComponentPropsWithRef,
  type FC,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
} from 'react';
import { useMergedRef } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import type { TestableProps } from '../../utils/testId';

// Zag's (scroll-area machine) smallest thumb.
const MIN_THUMB = 20;

const flag = (el: Element, name: string, on: boolean) => el.toggleAttribute(name, on);

interface DropdownMenuScrollAreaProps
  extends Omit<ComponentPropsWithRef<'div'>, 'className' | 'children'>,
    TestableProps {
  children: ReactNode;
  /** The root's `data-slot`. Default `scroll-area`; the Select list is Ark's `select-list`. */
  slot?: string;
  className?: string;
  viewportClassName?: string;
  contentClassName?: string;
  /**
   * The scroller (the viewport): a virtualizer's `connect` binds here. A ref callback's cleanup
   * runs when the viewport detaches.
   */
  viewportRef?: Ref<HTMLDivElement>;
  /** Marks the viewport `data-load-more`: the lab Select's paged list scrolls there (R103). */
  loadMore?: boolean;
}

const partTestId = (testId: string | undefined, part: string) => testId && `${testId}--${part}`;

/**
 * The DS `ScrollArea` as `DropdownMenuContent` uses it (an Ark part, so not importable here): the
 * same parts and classes, a native scroller with its bar hidden, and Zag's hover-shown thumb,
 * sized and moved from the scroll metrics. `[data-part=…]` selectors are the `data-slot` ones.
 * The lab Select draws its list with it too, under its own root slot and classes.
 * ponytail: no thumb drag or track press (Ark has both); add them with a scroll-area behavior.
 */
export const DropdownMenuScrollArea: FC<DropdownMenuScrollAreaProps> = ({
  children,
  slot = 'scroll-area',
  className,
  viewportClassName,
  contentClassName,
  viewportRef: viewportRefProp,
  loadMore,
  'data-testid': testId,
  ref,
  ...props
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  // The behaviors merge: stable, and it keeps a ref callback's cleanup (a virtualizer's `connect`).
  const viewportRefs = useMergedRef(viewportRef, viewportRefProp);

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
    root.addEventListener('pointerleave', leave);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', measure);
      root.removeEventListener('pointerenter', enter);
      root.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div
      // The consumer's attributes (the lab SelectContent's), as the DS list root takes them.
      {...props}
      ref={mergeRefs(rootRef, ref)}
      data-slot={slot}
      data-testid={testId}
      role='presentation'
      className={cn(
        // components/ScrollArea/ScrollArea.tsx
        'h-full outline-none',
        '[&:has([data-overflow-x])_[data-orientation=horizontal]_[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
        '[&:has([data-overflow-y])_[data-orientation=vertical]_[data-slot=scroll-area-thumb][data-hover]]:opacity-50',
        '[&:not(:has([data-overflow-x]))_[data-slot=scroll-area-scrollbar][data-orientation=horizontal]]:opacity-0',
        '[&:not(:has([data-overflow-y]))_[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:opacity-0',
        className,
      )}
    >
      <div
        ref={viewportRefs}
        data-slot='scroll-area-viewport'
        data-testid={partTestId(testId, 'viewport')}
        data-load-more={loadMore ? '' : undefined}
        role='presentation'
        className={cn(
          'h-full outline-none',
          viewportClassName,
          // Ark's inline `overflow: auto` and theme/index.css's `[data-scope=scroll-area]` rule.
          'overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        )}
      >
        <div
          data-slot='scroll-area-content'
          data-testid={partTestId(testId, 'content')}
          role='presentation'
          className={cn('h-full outline-none', contentClassName)}
        >
          {children}
        </div>
      </div>
      {/* components/ScrollArea/ScrollAreaScrollbar.tsx, vertical; Ark's inline placement as classes */}
      <div
        ref={barRef}
        data-slot='scroll-area-scrollbar'
        data-testid={partTestId(testId, 'scrollbar')}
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
