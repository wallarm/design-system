import type { FC, HTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { BreadcrumbsEllipsis } from './BreadcrumbsEllipsis';
import { BreadcrumbsFold } from './BreadcrumbsFold';
import { BreadcrumbsItem, type BreadcrumbsItemProps } from './BreadcrumbsItem';
import { BreadcrumbsSeparator } from './BreadcrumbsSeparator';

export type BreadcrumbsProps = HTMLAttributes<HTMLElement> &
  TestableProps & {
    ref?: Ref<HTMLElement>;
    /** Additional CSS classes */
    className?: string;
    /** Child breadcrumb items and separators */
    children?: ReactNode;
  };

/** What one `<li>` of the rendered trail is: a child by its index, the fold, or a chevron. */
type Slot = number | 'fold' | 'separator';

// Rounded widths can be a pixel off each; unfold only with this much room to spare, so a level
// that almost fits is not shown and folded again in a loop.
const UNFOLD_SLACK = 2;

/**
 * Breadcrumbs component for showing navigation hierarchy.
 *
 * Used to show the user's location within a website or application and allow
 * easy navigation back to parent pages.
 *
 * A trail wider than its container folds by itself: the middle levels, starting from the one
 * after the first, move into a "…" menu until the rest fits. The first level and the current
 * page always stay. Place a `BreadcrumbsEllipsis` yourself to fold by hand instead.
 *
 * @example
 * ```tsx
 * <Breadcrumbs>
 *   <BreadcrumbsItem href="/home">
 *     <Home size="md" />
 *     Home
 *   </BreadcrumbsItem>
 *   <BreadcrumbsItem href="/products">Products</BreadcrumbsItem>
 *   <BreadcrumbsItem current>Current Page</BreadcrumbsItem>
 * </Breadcrumbs>
 * ```
 */
export const Breadcrumbs: FC<BreadcrumbsProps> = ({
  ref,
  className,
  children,
  'data-testid': testId,
  ...props
}) => {
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  // Widths of the levels, by child index, as last seen in the trail: what unfolding one costs.
  const widthsRef = useRef(new Map<number, number>());
  const [folded, setFolded] = useState(0);
  // Bumped on resize: a render re-runs the fit check below.
  const [, setResized] = useState(0);

  const childrenArray = Children.toArray(children);
  const lastIndex = childrenArray.length - 1;

  // A trail the consumer folds by hand is left alone. Otherwise the middle levels can fold;
  // anything that is not a plain item (a scope switcher) stays in the trail.
  const foldedByHand = childrenArray.some(
    child => isValidElement(child) && child.type === BreadcrumbsEllipsis,
  );
  const foldable = foldedByHand
    ? []
    : childrenArray.flatMap((child, index) =>
        index > 0 && index < lastIndex && isValidElement(child) && child.type === BreadcrumbsItem
          ? [index]
          : [],
      );
  const foldedCount = Math.min(folded, foldable.length);
  const hidden = foldable.slice(0, foldedCount);

  const slots: Slot[] = [];
  const rendered: ReactNode[] = [];
  const push = (slot: Slot, node: ReactNode) => {
    if (slots.length > 0) {
      slots.push('separator');
      // Keyed by position: separators have no identity besides it.
      rendered.push(<BreadcrumbsSeparator key={`separator-${slots.length}`} />);
    }
    slots.push(slot);
    rendered.push(node);
  };

  childrenArray.forEach((child, index) => {
    if (hidden.includes(index)) {
      if (index === hidden[0]) {
        push(
          'fold',
          <BreadcrumbsFold
            key='breadcrumbs-fold'
            items={hidden.map(i => childrenArray[i] as ReactElement<BreadcrumbsItemProps>)}
          />,
        );
      }
      return;
    }

    push(
      index,
      // The "…" is never a level, so it is not told whether it is the current one.
      isValidElement(child) && child.type !== BreadcrumbsEllipsis
        ? cloneElement(child, { isCurrent: index === lastIndex } as Record<string, unknown>)
        : child,
    );
  });

  // After every render: fold one more level while the trail overflows, bring one back when
  // there is room for it. Runs before paint, so the steps in between are never seen.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const list = listRef.current;
    if (!nav || !list) return;

    const elements = Array.from(list.children) as HTMLElement[];
    // Every child is expected to render one <li>; if not, the widths cannot be told apart.
    const known = elements.length === slots.length;
    let foldWidth = 0;
    let separatorWidth = 0;
    if (known) {
      slots.forEach((slot, i) => {
        const width = elements[i]?.offsetWidth ?? 0;
        if (slot === 'fold') foldWidth = width;
        else if (slot === 'separator') separatorWidth = width;
        else widthsRef.current.set(slot, width);
      });
    }

    const free = nav.clientWidth - list.scrollWidth;
    if (free < 0) {
      if (foldedCount < foldable.length) setFolded(foldedCount + 1);
      return;
    }
    if (foldedCount === 0 || !known) return;

    const back = foldable[foldedCount - 1];
    const backWidth = back === undefined ? undefined : widthsRef.current.get(back);
    if (backWidth === undefined) return;
    // The level returns with its chevron; the last one to return takes the "…" and its chevron away.
    const cost = foldedCount === 1 ? backWidth - foldWidth : backWidth + separatorWidth;
    if (cost + UNFOLD_SLACK <= free) setFolded(foldedCount - 1);
  });

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setResized(count => count + 1));
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return (
    <TestIdProvider value={testId}>
      <nav
        // `min-w-0` lets the trail get narrower than its levels, which is what tells it to fold.
        // Folded, it takes the room there is, so it can tell when a level fits again.
        className={cn('flex min-w-0 items-center', foldedCount > 0 && 'grow', className)}
        aria-label='Breadcrumb'
        data-testid={testId}
        {...props}
        ref={mergeRefs(ref, navRef)}
      >
        <ol ref={listRef} className='flex items-center gap-0'>
          {rendered}
        </ol>
      </nav>
    </TestIdProvider>
  );
};

Breadcrumbs.displayName = 'Breadcrumbs';
