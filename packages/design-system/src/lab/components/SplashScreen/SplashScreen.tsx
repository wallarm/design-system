import type { FC } from 'react';
import { useRef } from 'react';

import { Logo } from '../../../components/Logo';
import {
  splashContainerVariants,
  splashContentVariants,
  splashLogoVariants,
  splashProgressVariants,
} from '../../../components/SplashScreen/classes';
import { getContainerStyle, SPLASH_PHASES } from '../../../components/SplashScreen/lib';
import type { ContentPhase, SplashScreenProps } from '../../../components/SplashScreen/types';
import { useContentHeight } from '../../../components/SplashScreen/useContentHeight';
import { useSplashPhase } from '../../../components/SplashScreen/useSplashPhase';
import { cn } from '../../../utils/cn';
import { Progress } from '../Progress';

export type { SplashScreenProps };

/**
 * The DS SplashScreen with the lab Progress (behaviors `progress`) for its indeterminate bar: the
 * phases, classes, measuring and markup are the DS ones (imported, Ark-free); only the bar changes,
 * and it keeps the DS markup (`role=progressbar` named "loading...").
 */
export const SplashScreen: FC<SplashScreenProps> = ({
  ref,
  visible = true,
  shrinkTarget,
  className,
  children,
  onPhaseChange,
  ...props
}) => {
  const { phase, childrenRevealed, handleContainerTransitionEnd, handleContentTransitionEnd } =
    useSplashPhase(visible, shrinkTarget, onPhaseChange);

  // Measure content height for shrink animation (only when height is not provided)
  const contentRef = useRef<HTMLDivElement>(null);
  const isLocked = phase !== 'settled'; // Lock measurement during animation
  const shouldMeasure = Boolean(children && shrinkTarget && shrinkTarget.height === undefined);
  const measuredHeight = useContentHeight(contentRef, shouldMeasure, isLocked);

  if (phase === 'exited') return null;

  const contentPhase = phase === 'shrinking' || phase === 'settled' ? undefined : phase;

  // Keep content mounted during 'shrinking' so the DOM child removal doesn't
  // interfere with the clip-path CSS transition on the container.
  const showContent =
    (contentPhase !== undefined && SPLASH_PHASES[contentPhase]) || phase === 'shrinking';
  const effectiveContentPhase: ContentPhase | undefined =
    phase === 'shrinking' ? 'content-fading' : contentPhase;

  // Determine if children wrapper should be visible
  const shouldShowChildren = children && shrinkTarget;
  const isChildrenVisible = phase === 'shrinking' || phase === 'settled';

  return (
    <div
      {...props}
      data-slot='splash-screen'
      ref={ref}
      className={cn(splashContainerVariants({ phase }), className)}
      style={getContainerStyle(phase, shrinkTarget, measuredHeight)}
      onTransitionEnd={handleContainerTransitionEnd}
    >
      {showContent && (
        <div
          className={splashContentVariants({ phase: effectiveContentPhase })}
          onTransitionEnd={handleContentTransitionEnd}
        >
          <Logo className={splashLogoVariants({ phase: effectiveContentPhase })} />
          <Progress
            value={null}
            className={splashProgressVariants({ phase: effectiveContentPhase })}
          />
        </div>
      )}

      {shouldShowChildren && (
        <div
          ref={contentRef}
          className={cn(
            'absolute h-auto w-full transition-opacity duration-300',
            // Hidden (for measurement) until shrinking phase starts
            !isChildrenVisible && 'pointer-events-none invisible opacity-0',
            // During shrinking: visible but not interactive, opacity fades in
            phase === 'shrinking' && 'pointer-events-none visible',
            phase === 'shrinking' && (childrenRevealed ? 'opacity-100' : 'opacity-0'),
            // In settled: fully visible and interactive, height transitions enabled
            phase === 'settled' && 'pointer-events-auto visible opacity-100',
            phase === 'settled' && 'transition-[height,opacity] duration-200',
          )}
          style={shrinkTarget ? { width: shrinkTarget.width } : undefined}
        >
          {children}
        </div>
      )}
    </div>
  );
};

SplashScreen.displayName = 'SplashScreen';
