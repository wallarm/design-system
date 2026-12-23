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
import { levelId, type ParentAxis, paddingX, parentAxis } from './Breadcrumbs.helpers';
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
 * page always stay; only the first run of plain levels folds, so a scope switcher keeps its
 * place in the hierarchy. Place a `BreadcrumbsEllipsis` yourself to fold by hand instead: the
 * root then folds nothing, also after you take the "…" away to show every level.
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
  style,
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
  // The width of the whole trail, every level shown, with the nav's padding: what it asks for in a row.
  const [trailBasis, setTrailBasis] = useState<number>();
  // Bumped on resize: a render re-runs the fit check below.
  const [, setResized] = useState(0);

  const childrenArray = Children.toArray(children);
  const lastIndex = childrenArray.length - 1;

  // A trail the consumer folds by hand is left alone, and stays so once they take the "…" away
  // to show every level: folding it again would undo the click.
  const hasEllipsis = childrenArray.some(
    child => isValidElement(child) && child.type === BreadcrumbsEllipsis,
  );
  const [foldedByHand, setFoldedByHand] = useState(hasEllipsis);
  if (hasEllipsis && !foldedByHand) setFoldedByHand(true);

  // Otherwise the first run of plain middle levels can fold. It stops at anything else (a scope
  // switcher), so the "…" never holds levels from both sides of it.
  const isPlainLevel = (child: ReactNode, index: number) =>
    index > 0 && index < lastIndex && isValidElement(child) && child.type === BreadcrumbsItem;
  const runStart = childrenArray.findIndex(isPlainLevel);
  const foldable: number[] = [];
  if (!foldedByHand && runStart > 0) {
    for (let index = runStart; isPlainLevel(childrenArray[index], index); index++) {
      foldable.push(index);
    }
  }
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
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- measures the DOM after every render; each setState is guarded (changed value only, folded within 0..foldable.length), so it converges.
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

    // The trail unfolded: the levels in the "…" and their chevrons in place of it and its own.
    let nextTrailWidth: number | undefined = list.scrollWidth;
    if (foldedCount > 0) {
      const hiddenWidths = hidden.map(index =>
        widthsRef.current.get(levelId(childrenArray[index])),
      );
      nextTrailWidth = hiddenWidths.every(levelWidth => levelWidth !== undefined)
        ? list.scrollWidth -
          foldWidth +
          hiddenWidths.reduce<number>((sum, levelWidth) => sum + (levelWidth ?? 0), 0) +
          (foldedCount - 1) * separatorWidth
        : undefined;
    }
    // The nav's padding is not room for the levels, but it is part of what the trail asks for. So
    // is the slack an unfold needs: asking for the bare width would leave the last level 2px short.
    const padding = paddingX(nav);
    const nextBasis =
      nextTrailWidth === undefined ? undefined : nextTrailWidth + padding + UNFOLD_SLACK;
    if (known && nextBasis !== undefined && nextBasis !== trailBasis) setTrailBasis(nextBasis);

    const free = nav.clientWidth - padding - list.scrollWidth;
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
        // Folded, it still has the room it could use, so it can tell when a level fits again. In a
        // row it asks for its unfolded width (`flex-basis`) and gives up only what the row lacks,
        // so a growing neighbour never takes the room it needs; in a column it stretches across;
        // in a block it has the width already.
        className={cn(
          'flex items-center',
          foldable.length > 0 && 'max-w-full min-w-0',
          foldedCount > 0 && axis === 'column' && 'self-stretch',
          className,
        )}
        style={
          foldable.length > 0 && axis === 'row' && trailBasis !== undefined
            ? // A measured width: no class can hold it.
              { flexBasis: trailBasis, ...style }
            : style
        }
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
