import { type FC, type HTMLAttributes, type Ref, useRef } from 'react';

import { cva } from 'class-variance-authority';

import { useScrollEdges } from '../../hooks/useScrollEdges';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { ScrollerContext } from './ScrollerContext';
const scrollerVariants = cva('relative min-w-0');
export interface ScrollerProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}
export const Scroller: FC<ScrollerProps> = ({
  children,
  className,
  'data-testid': testId,
  ...props
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(viewportRef);
  return (
    <ScrollerContext.Provider value={{ viewportRef, ...edges }}>
      <div
        {...props}
        data-slot='scroller'
        data-testid={testId}
        className={cn(scrollerVariants(), className)}
        data-overflow={edges.hasOverflow ? '' : undefined}
        data-at-start={edges.atStart ? '' : undefined}
        data-at-end={edges.atEnd ? '' : undefined}
      >
        {testId !== undefined ? (
          <TestIdProvider value={testId}>{children}</TestIdProvider>
        ) : (
          children
        )}
      </div>
    </ScrollerContext.Provider>
  );
};
Scroller.displayName = 'Scroller';
