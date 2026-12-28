import { type ComponentPropsWithRef, type ReactElement, useContext } from 'react';

import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { ScrollAreaPartsContext } from './ScrollAreaRoot';

export interface ScrollAreaViewportProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/** The scroller: its `ref` is the scroll element (a virtualizer's). */
export const ScrollAreaViewport = ({
  className,
  ...props
}: ScrollAreaViewportProps): ReactElement => {
  const { Viewport } = useContext(ScrollAreaPartsContext).parts;
  return (
    <Viewport
      {...props}
      className={cn(
        // Zag's inline `overflow: auto`; theme/index.css hides the native bar by data-scope.
        '[scrollbar-width:none] overflow-auto [&::-webkit-scrollbar]:hidden',
        'h-full outline-none',
        className,
      )}
    />
  );
};

ScrollAreaViewport.displayName = 'ScrollAreaViewport';
