import { type HTMLAttributes, type Ref, useRef } from 'react';

import { cva } from 'class-variance-authority';

import { useScrollEdges } from '../../hooks/useScrollEdges';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { useMarqueeContext } from './MarqueeContext';
import { useMarqueeLoop } from './useMarqueeLoop';

const gapVariants = cva('flex w-max', {
  variants: { gap: { sm: 'gap-16', md: 'gap-32', lg: 'gap-64' } },
});
const viewportVariants = cva('min-w-0', {
  variants: {
    isStatic: {
      true: 'overflow-x-auto overscroll-contain focus-visible:ring-2 focus-visible:ring-border-strong-primary focus-visible:outline-none',
      false: 'overflow-hidden',
    },
  },
});
export interface MarqueeContentProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

export const MarqueeContent = ({
  ref,
  className,
  children,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  'data-testid': testIdProp,
  ...props
}: MarqueeContentProps) => {
  const context = useMarqueeContext();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const testId = useTestId('content', testIdProp);
  const listId = useTestId('list');
  const isStatic = context?.isStatic ?? true;
  const { copyCount, reveal } = useMarqueeLoop({
    viewportRef,
    trackRef,
    listRef,
    speed: context?.speed ?? 40,
    gap: context?.gap ?? 'md',
    reverse: context?.reverse ?? false,
    stopped: context?.stopped ?? true,
    isStatic,
  });
  const edges = useScrollEdges(viewportRef, { axis: 'x', enabled: isStatic });
  return (
    <div
      {...props}
      ref={mergeRefs(ref, viewportRef)}
      data-slot='marquee-content'
      data-testid={testId}
      data-focused={context?.focused || undefined}
      data-overflow={(isStatic && edges.hasOverflow) || undefined}
      data-at-start={(isStatic && edges.atStart) || undefined}
      data-at-end={(isStatic && edges.atEnd) || undefined}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The reduced-motion text scroller needs a keyboard scroll target.
      tabIndex={isStatic && !context?.decorative ? 0 : props.tabIndex}
      className={cn(
        viewportVariants({ isStatic }),
        context?.fade && 'scroll-fade-x scroll-fade-48 forced-colors:mask-none',
        context?.fade && !isStatic && 'scroll-fade-always',
        context?.focused && 'mask-none',
        className,
      )}
      onPointerEnter={event => {
        onPointerEnter?.(event);
        if (!event.defaultPrevented && event.pointerType !== 'touch') context?.setHovered(true);
      }}
      onPointerLeave={event => {
        onPointerLeave?.(event);
        if (!event.defaultPrevented && event.pointerType !== 'touch') context?.setHovered(false);
      }}
      onFocus={event => {
        onFocus?.(event);
        if (!event.defaultPrevented && event.target.matches(':focus-visible')) {
          context?.setFocused(true);
          reveal(event.target);
        }
      }}
      onBlur={event => {
        onBlur?.(event);
        if (!event.defaultPrevented && !event.currentTarget.contains(event.relatedTarget)) {
          context?.setFocused(false);
        }
      }}
    >
      <div
        ref={trackRef}
        className={cn(gapVariants({ gap: context?.gap }), !isStatic && 'will-change-transform')}
      >
        <ul
          ref={listRef}
          role='list'
          data-testid={listId}
          className={cn(gapVariants({ gap: context?.gap }), 'shrink-0')}
        >
          {children}
        </ul>
        {Array.from({ length: copyCount - 1 }, (_, index) => (
          <TestIdProvider key={index} value={undefined}>
            <ul
              role='list'
              inert
              aria-hidden='true'
              className={cn(gapVariants({ gap: context?.gap }), 'shrink-0')}
            >
              {children}
            </ul>
          </TestIdProvider>
        ))}
      </div>
    </div>
  );
};
MarqueeContent.displayName = 'MarqueeContent';
