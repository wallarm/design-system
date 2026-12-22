import { type ComponentPropsWithRef, type ReactElement, useContext } from 'react';
import {
  scrollAreaScrollbarThumbVariants,
  scrollAreaScrollbarVariants,
} from '../../../components/ScrollArea/classes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { ScrollAreaPartsContext } from './ScrollAreaRoot';

// The DS recipes, plus Zag's inline placement and the DS inline `top/bottom/left/right: 4px` as classes.
const placement = {
  vertical: 'absolute touch-none select-none end-0 top-4 bottom-4',
  horizontal: 'absolute touch-none select-none start-0 left-4 right-4 bottom-4',
};
const thumbSize = { vertical: 'h-(--thumb-height)', horizontal: 'w-(--thumb-width)' };

export interface ScrollAreaScrollbarProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children'>,
    TestableProps {
  /** Default `'vertical'`. */
  orientation?: 'vertical' | 'horizontal';
}

/** One bar and its thumb (test id `--thumb`), shown while the pointer is over the area. */
export const ScrollAreaScrollbar = ({
  orientation = 'vertical',
  className,
  ...props
}: ScrollAreaScrollbarProps): ReactElement => {
  const { Scrollbar, Thumb } = useContext(ScrollAreaPartsContext).parts;
  return (
    <Scrollbar
      {...props}
      orientation={orientation}
      className={cn(
        scrollAreaScrollbarVariants({ orientation }),
        placement[orientation],
        className,
      )}
    >
      <Thumb
        className={cn(scrollAreaScrollbarThumbVariants({ orientation }), thumbSize[orientation])}
      />
    </Scrollbar>
  );
};

ScrollAreaScrollbar.displayName = 'ScrollAreaScrollbar';
