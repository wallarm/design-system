import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { mockReducedMotion } from '../../testUtils/mockReducedMotion';
import { transitionEnd } from '../../testUtils/transitionEnd';
import type { SplashScreenShrinkTarget } from './types';
import { useSplashPhase } from './useSplashPhase';

const Harness = ({ visible, target }: { visible: boolean; target?: SplashScreenShrinkTarget }) => {
  const phase = useSplashPhase(visible, target);
  return (
    <div
      data-testid='container'
      data-phase={phase.phase}
      data-revealed={phase.childrenRevealed}
      onTransitionEnd={phase.handleContainerTransitionEnd}
    >
      <div data-testid='content' onTransitionEnd={phase.handleContentTransitionEnd}>
        <span data-testid='child' />
      </div>
    </div>
  );
};

beforeEach(() => {
  rs.useFakeTimers();
});
afterEach(() => {
  rs.useRealTimers();
  rs.restoreAllMocks();
});

describe('useSplashPhase', () => {
  it.each([undefined, { width: 240, height: 120 }])(
    'settles immediately with reduced motion and target %j',
    target => {
      mockReducedMotion(true);
      const raf = rs.spyOn(window, 'requestAnimationFrame');
      const { rerender } = render(<Harness visible target={target} />);
      expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'entered');
      rerender(<Harness visible={false} target={target} />);
      expect(screen.getByTestId('container')).toHaveAttribute(
        'data-phase',
        target ? 'settled' : 'exited',
      );
      expect(screen.getByTestId('container')).toHaveAttribute('data-revealed', String(!!target));
      expect(raf).not.toHaveBeenCalled();
      rerender(<Harness visible target={target} />);
      expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'entered');
    },
  );

  it('waits for its own opacity and clip-path transitions in normal motion', () => {
    mockReducedMotion(false);
    const target = { width: 240, height: 120 };
    const { rerender } = render(<Harness visible target={target} />);
    act(() => rs.advanceTimersByTime(40));
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'entered');
    rerender(<Harness visible={false} target={target} />);
    transitionEnd(screen.getByTestId('child'), 'opacity');
    transitionEnd(screen.getByTestId('content'), 'transform');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'content-fading');
    transitionEnd(screen.getByTestId('content'), 'opacity');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'shrinking');
    transitionEnd(screen.getByTestId('child'), 'clip-path');
    transitionEnd(screen.getByTestId('container'), 'opacity');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'shrinking');
    transitionEnd(screen.getByTestId('container'), 'clip-path');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'settled');
  });

  it('exits only on its own opacity transition without a shrink target', () => {
    mockReducedMotion(false);
    const { rerender } = render(<Harness visible />);
    act(() => rs.advanceTimersByTime(40));
    rerender(<Harness visible={false} />);
    transitionEnd(screen.getByTestId('child'), 'opacity');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'exiting');
    transitionEnd(screen.getByTestId('content'), 'opacity');
    expect(screen.getByTestId('container')).toHaveAttribute('data-phase', 'exited');
  });
});
