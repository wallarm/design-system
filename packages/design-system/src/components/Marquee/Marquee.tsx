import { type HTMLAttributes, type Ref, useState } from 'react';

import { cva } from 'class-variance-authority';

import { useControlled } from '../../hooks/useControlled';
import type { AccessibleName } from '../../utils/accessibleName';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { MarqueeContext } from './MarqueeContext';
import { useMarqueeStatic } from './useMarqueeLoop';

const marqueeVariants = cva('flex min-w-0 flex-col gap-8');
export type MarqueeProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'aria-label' | 'aria-labelledby' | 'aria-hidden'
> &
  TestableProps &
  (AccessibleName | { 'aria-hidden': true }) & {
    ref?: Ref<HTMLDivElement>;
    /** Pixels per second; non-positive or non-finite values stop movement. */
    speed?: number;
    reverse?: boolean;
    pauseOnHover?: boolean;
    paused?: boolean;
    defaultPaused?: boolean;
    onPausedChange?: (paused: boolean) => void;
    gap?: 'sm' | 'md' | 'lg';
    fade?: boolean;
  };

/** Decorative, non-critical content moving at a constant speed. Include MarqueeToggle beside other content. */
export const Marquee = ({
  ref,
  speed = 40,
  reverse = false,
  pauseOnHover = true,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  gap = 'md',
  fade = true,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}: MarqueeProps) => {
  const testId = useTestId('marquee', testIdProp);
  const decorative = 'aria-hidden' in props && props['aria-hidden'] === true;
  const isStatic = useMarqueeStatic();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pausedValue, setPausedValue] = useControlled({
    controlled: pausedProp,
    default: defaultPaused,
  });
  const paused = pausedValue ?? false;
  const stopped =
    isStatic ||
    paused ||
    (pauseOnHover && hovered) ||
    focused ||
    !Number.isFinite(speed) ||
    speed <= 0;
  const setPaused = (value: boolean) => {
    setPausedValue(value);
    onPausedChange?.(value);
  };
  return (
    <div
      role='group'
      {...props}
      ref={ref}
      data-slot='marquee'
      data-testid={testId}
      data-paused={paused || undefined}
      data-stopped={stopped || undefined}
      data-static={isStatic || undefined}
      className={cn(marqueeVariants(), className)}
    >
      <TestIdProvider value={testId}>
        <MarqueeContext
          value={{
            gap,
            decorative,
            fade,
            speed,
            reverse,
            pauseOnHover,
            paused,
            setPaused,
            stopped,
            isStatic,
            focused,
            setFocused,
            setHovered,
          }}
        >
          {children}
        </MarqueeContext>
      </TestIdProvider>
    </div>
  );
};
Marquee.displayName = 'Marquee';
