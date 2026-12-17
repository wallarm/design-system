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

/** Who a level is, across renders and routes: its key, and its link when it has one. */
const levelId = (child: ReactNode) =>
  isValidElement<BreadcrumbsItemProps>(child) ? `${child.key}|${child.props.href ?? ''}` : '';

/** How the parent lays the trail out: in a flex row, a flex column, or anything else. */
type ParentAxis = 'row' | 'column' | 'other';

const parentAxis = (element: HTMLElement): ParentAxis => {
  const parent = element.parentElement;
  if (!parent) return 'other';
  const { display, flexDirection } = getComputedStyle(parent);
  if (!display.endsWith('flex')) return 'other';
  return flexDirection.startsWith('column') ? 'column' : 'row';
};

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
  // Widths of the levels, by `levelId`, as last seen in the trail: what unfolding one costs.
  // Keyed by identity, not position, so a new trail never inherits the widths of the old one.
  const widthsRef = useRef(new Map<string, number>());
  const [folded, setFolded] = useState(0);
  const [axis, setAxis] = useState<ParentAxis>('other');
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

    // The levels lie between the chevrons. A level that renders no <li> (a permission gate) or
    // several (a fragment) still has its place, so widths are told apart by the chevrons alone.
    const levels = slots.filter(slot => slot !== 'separator');
    const levelWidths: number[] = [];
    let width = 0;
    let separatorWidth = 0;
    for (const element of Array.from(list.children) as HTMLElement[]) {
      if (element.dataset.slot === 'breadcrumbs-separator') {
        separatorWidth = element.offsetWidth;
        levelWidths.push(width);
        width = 0;
      } else {
        width += element.offsetWidth;
      }
    }
    levelWidths.push(width);
    // A chevron the consumer placed among the levels: the places cannot be told apart.
    const known = levelWidths.length === levels.length;
    let foldWidth = 0;
    if (known) {
      levels.forEach((slot, i) => {
        const levelWidth = levelWidths[i] ?? 0;
        if (slot === 'fold') foldWidth = levelWidth;
        else widthsRef.current.set(levelId(childrenArray[slot]), levelWidth);
      });
    }

    const nextAxis = parentAxis(nav);
    if (nextAxis !== axis) setAxis(nextAxis);

    const free = nav.clientWidth - list.scrollWidth;
    if (free < 0) {
      if (foldedCount < foldable.length) setFolded(foldedCount + 1);
      return;
    }
    if (foldedCount === 0 || !known) return;

    const back = foldable[foldedCount - 1];
    if (back === undefined) return;
    const backWidth = widthsRef.current.get(levelId(childrenArray[back]));
    // Never seen in the trail: show it to measure it. If it does not fit, the next check folds it
    // again, now with its width known, so this runs once per level.
    if (backWidth === undefined) {
      setFolded(foldedCount - 1);
      return;
    }
    // The level returns with its chevron; the last one to return takes the "…" and its chevron away.
    const cost = foldedCount === 1 ? backWidth - foldWidth : backWidth + separatorWidth;
    if (cost + UNFOLD_SLACK <= free) setFolded(foldedCount - 1);
  });

  useEffect(() => {
    const nav = navRef.current;
    const list = listRef.current;
    if (!nav || !list || typeof ResizeObserver === 'undefined') return;
    // The list too: its levels can change width with the nav staying put (a web font loading).
    const observer = new ResizeObserver(() => setResized(count => count + 1));
    observer.observe(nav);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <TestIdProvider value={testId}>
      <nav
        // A trail that can fold is never wider than its parent (`min-w-0` in a row, `max-w-full`
        // in a centred column), which is what tells it to fold; one that cannot keeps its width.
        // Folded, it takes the room there is, so it can tell when a level fits again: `grow` in a
        // row, `self-stretch` in a column. In a block it has the width already.
        className={cn(
          'flex items-center',
          foldable.length > 0 && 'min-w-0 max-w-full',
          foldedCount > 0 && axis === 'row' && 'grow',
          foldedCount > 0 && axis === 'column' && 'self-stretch',
          className,
        )}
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
