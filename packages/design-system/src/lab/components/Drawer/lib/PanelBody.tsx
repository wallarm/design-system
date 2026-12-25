import { type ComponentPropsWithRef, type ReactElement, useRef } from 'react';

import { useMergedRef } from '@wallarm-org/behaviors/react';

import { useScrollEdges } from '../../../../hooks/useScrollEdges';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';

/** `ref` is the native scroller's, as DS. `className` and the rest land on it too. */
export interface PanelBodyProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/**
 * components/Drawer/DrawerBody.tsx: a native scroller (`drawer-body`) with the scroll-fade edges,
 * around the `drawer-scroll-area-content` column. Its children keep the outer test-id cascade.
 */
export function PanelBody({
  children,
  ref,
  className,
  'data-testid': testIdProp,
  ...props
}: PanelBodyProps): ReactElement {
  const testId = useTestId('body', testIdProp);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRef(scrollRef, ref);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(scrollRef, { axis: 'y' });
  return (
    <div
      {...props}
      ref={mergedRef}
      className={cn(
        'min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-none outline-none focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:ring-inset',
        className,
      )}
      data-slot='drawer-body'
      data-testid={testId}
      data-overflow={hasOverflow ? '' : undefined}
      data-at-start={atStart ? '' : undefined}
      data-at-end={atEnd ? '' : undefined}
    >
      <div
        className='flex h-auto min-h-full min-w-0 flex-col px-24 *:shrink-0'
        data-slot='drawer-scroll-area-content'
      >
        {children}
      </div>
    </div>
  );
}

PanelBody.displayName = 'PanelBody';
