import { type ComponentPropsWithRef, type ReactElement, useContext } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { ScrollAreaPartsContext } from './ScrollAreaRoot';

// components/ScrollArea/ScrollAreaScrollbar.tsx, then Zag's inline placement and the DS inline
// `top/bottom/left/right: 4px` as classes.
const scrollbarVariants = cva(
  'z-30 bg-transparent rounded-8 transition-opacity overflow-hidden absolute touch-none select-none',
  {
    variants: {
      orientation: {
        vertical: 'w-4 mr-3 my-auto end-0 top-4 bottom-4',
        horizontal: 'h-4 mb-3 mx-auto start-0 left-4 right-4 bottom-4',
      },
    },
  },
);

const thumbVariants = cva('bg-badge-slate-dark-alt opacity-0 transition-opacity', {
  variants: {
    orientation: {
      vertical: 'w-4 h-(--thumb-height)',
      horizontal: 'h-4 w-(--thumb-width)',
    },
  },
});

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
      className={cn(scrollbarVariants({ orientation }), className)}
    >
      <Thumb className={cn(thumbVariants({ orientation }))} />
    </Scrollbar>
  );
};

ScrollAreaScrollbar.displayName = 'ScrollAreaScrollbar';
