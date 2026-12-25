import { type FC, type ReactNode, type Ref, useRef } from 'react';

import { useScrollEdges } from '../../hooks/useScrollEdges';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { useTestId } from '../../utils/testId';

export interface DrawerBodyProps {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The drawer's vertically scrolling body. Its content must fit the drawer's width: a long value
 * truncates, and anything genuinely wider (a chart, a fixed-width block) brings its own
 * `overflow-x-auto` container — Table, CodeSnippet and CodeEditor already do.
 */
export const DrawerBody: FC<DrawerBodyProps> = ({ children, ref }) => {
  const testId = useTestId('body');
  const scrollRef = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(scrollRef, { axis: 'y' });

  return (
    <div
      ref={mergeRefs(scrollRef, ref)}
      className={cn(
        'min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-contain outline-none scroll-fade-36 focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:ring-inset',
      )}
      data-slot='drawer-body'
      data-testid={testId}
      data-overflow={hasOverflow ? '' : undefined}
      data-at-start={atStart ? '' : undefined}
      data-at-end={atEnd ? '' : undefined}
    >
      <div
        className={cn('flex h-auto min-h-full min-w-0 flex-col px-24 *:shrink-0')}
        data-slot='drawer-scroll-area-content'
      >
        {children}
      </div>
    </div>
  );
};

DrawerBody.displayName = 'DrawerBody';
