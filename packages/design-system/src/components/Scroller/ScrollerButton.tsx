import type { FC, MouseEvent } from 'react';

import { cva } from 'class-variance-authority';

import { ChevronLeft, ChevronRight } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { useScrollerContext } from './ScrollerContext';
export type ScrollerButtonProps = Omit<
  ButtonProps,
  'variant' | 'color' | 'size' | 'loading' | 'asChild' | 'as'
>;
const buttonVariants = cva(
  'absolute inset-y-0 z-10 my-auto disabled:invisible disabled:opacity-0 pointer-coarse:hidden',
  { variants: { side: { start: 'start-0', end: 'end-0' } } },
);
export const ScrollerButton: FC<ScrollerButtonProps & { side: 'start' | 'end' }> = ({
  side,
  children,
  disabled,
  className,
  onClick,
  onMouseDown,
  'data-testid': testIdProp,
  ...props
}) => {
  const { viewportRef, atStart, atEnd } = useScrollerContext();
  const previous = side === 'start';
  const testId = useTestId(previous ? 'previous' : 'next', testIdProp);
  return (
    <Button
      type='button'
      variant='ghost'
      color='neutral'
      size='small'
      tabIndex={-1}
      aria-label={previous ? 'Scroll back' : 'Scroll forward'}
      {...props}
      data-slot={previous ? 'scroller-previous' : 'scroller-next'}
      data-testid={testId}
      disabled={disabled ?? (previous ? atStart : atEnd)}
      className={cn(buttonVariants({ side }), className)}
      onMouseDown={(event: MouseEvent<HTMLButtonElement>) => {
        onMouseDown?.(event);
        event.preventDefault();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        const viewport = viewportRef.current;
        if (event.defaultPrevented || !viewport) return;
        const direction = getComputedStyle(viewport).direction === 'rtl' ? -1 : 1;
        viewport.scrollBy({ left: viewport.clientWidth * 0.8 * (previous ? -1 : 1) * direction });
      }}
    >
      {children ??
        (previous ? (
          <ChevronLeft className='rtl:-scale-x-100' />
        ) : (
          <ChevronRight className='rtl:-scale-x-100' />
        ))}
    </Button>
  );
};
ScrollerButton.displayName = 'ScrollerButton';
