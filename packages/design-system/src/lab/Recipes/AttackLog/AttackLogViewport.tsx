import { type ComponentProps, type CSSProperties, type ReactNode, useLayoutEffect } from 'react';

import { useMergedRef, useTestId, useVirtualizer } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { AttackLogRowContext, useAttackLog } from './AttackLogContext';
import { listClasses, viewportClasses } from './classes';

/** A row's height, as `rowClasses` sets it. */
const ROW = 32;

export interface AttackLogViewportProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How many rows the log holds. */
  count: number;
  /** Renders the row at `index`, an `AttackLogRow`; only the rows in view render. */
  children: (index: number) => ReactNode;
}

/** The scroller: renders only the rows in view (`useVirtualizer`). */
export function AttackLogViewport({
  count,
  children,
  className,
  ref,
  ...props
}: AttackLogViewportProps) {
  const log = useAttackLog('AttackLogViewport');
  const testId = useTestId('scroller');
  const { items, size, virtualizer } = useVirtualizer({ count: () => count, estimate: () => ROW });
  const scrollerRef = useMergedRef(
    useMergedRef<HTMLDivElement>(log.viewport, log.stickRef),
    useMergedRef(virtualizer.connect, ref),
  );

  // The rows grow without a scroll, so the virtualizer reads them again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for each new count
  useLayoutEffect(() => virtualizer.refresh(), [count, virtualizer]);
  const listStyle: CSSProperties & Record<`--${string}`, string> = { '--log-height': `${size}px` };

  return (
    <div
      ref={scrollerRef}
      role='region'
      data-slot='attack-log-viewport'
      data-testid={testId}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys
      tabIndex={0}
      {...props}
      className={cn(viewportClasses, className)}
    >
      <div role='list' className={listClasses} style={listStyle}>
        {items.map(({ key, index, start }) => (
          <AttackLogRowContext key={key} value={{ index, start, count }}>
            {children(index)}
          </AttackLogRowContext>
        ))}
      </div>
    </div>
  );
}
