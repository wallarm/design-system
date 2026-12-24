import { type FC, type HTMLAttributes, type ReactElement, type Ref, useLayoutEffect } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, useTestId } from '../../utils/testId';
import { revealItem } from './revealItem';
import { useScrollerContext } from './ScrollerContext';
const viewportVariants = cva(
  '-m-4 scroll-fade-x [scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth p-4 scroll-fade-48 scroll-fade-clear-28 motion-reduce:scroll-auto pointer-coarse:scroll-fade-24 pointer-coarse:scroll-fade-clear-0 [&::-webkit-scrollbar]:hidden',
);
export interface ScrollerViewportProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, TestableProps {
  children: ReactElement;
  ref?: Ref<HTMLDivElement>;
}
export const ScrollerViewport: FC<ScrollerViewportProps> = ({
  ref,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const { viewportRef, hasOverflow, atStart, atEnd } = useScrollerContext();
  const testId = useTestId('viewport', testIdProp);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const selected = () =>
      viewport.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [aria-pressed="true"]',
      );
    const initial = selected();
    if (initial) revealItem(viewport, initial, 'instant');
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const item = record.target;
        if (
          item instanceof HTMLElement &&
          item.matches(
            '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [aria-pressed="true"]',
          )
        ) {
          revealItem(viewport, item);
        }
      }
    });
    observer.observe(viewport, {
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-selected', 'aria-current', 'aria-pressed'],
    });
    return () => observer.disconnect();
  }, [viewportRef]);
  return (
    <div
      {...props}
      ref={mergeRefs(ref, viewportRef)}
      data-slot='scroller-viewport'
      data-testid={testId}
      className={cn(viewportVariants(), className)}
      data-overflow={hasOverflow ? '' : undefined}
      data-at-start={atStart ? '' : undefined}
      data-at-end={atEnd ? '' : undefined}
    />
  );
};
ScrollerViewport.displayName = 'ScrollerViewport';
