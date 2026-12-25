import type { MouseEvent } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { useMarqueeContext } from './MarqueeContext';

export type MarqueeToggleProps = Omit<ButtonProps, 'as' | 'asChild' | 'loading' | 'type'> & {
  pauseLabel?: string;
  playLabel?: string;
};
export const MarqueeToggle = ({
  pauseLabel = 'Pause',
  playLabel = 'Play',
  variant = 'ghost',
  color = 'neutral',
  size = 'small',
  children,
  className,
  onClick,
  'data-testid': testIdProp,
  ...props
}: MarqueeToggleProps) => {
  const context = useMarqueeContext();
  const testId = useTestId('toggle', testIdProp);
  if (!context || context.isStatic) return null;
  return (
    <Button
      aria-label={context.paused ? playLabel : pauseLabel}
      {...props}
      type='button'
      variant={variant}
      color={color}
      size={size}
      className={cn('self-end', className)}
      data-slot='marquee-toggle'
      data-testid={testId}
      data-state={context.paused ? 'paused' : 'playing'}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) context.setPaused(!context.paused);
      }}
    >
      {children ?? (context.paused ? playLabel : pauseLabel)}
    </Button>
  );
};
MarqueeToggle.displayName = 'MarqueeToggle';
