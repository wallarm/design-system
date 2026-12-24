import { StrictMode, useRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { mockReducedMotion } from '../../testUtils/mockReducedMotion';
import { transitionEnd } from '../../testUtils/transitionEnd';
import type { AppShellExpandFrom } from './AppShell';
import { EXPAND_BORDER_MS, MORPH_MS } from './constants';
import { useShellAnimation } from './useShellAnimation';

const Harness = ({
  expandFrom,
  onRevealed,
}: {
  expandFrom?: AppShellExpandFrom;
  onRevealed: () => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const animation = useShellAnimation(ref, { reveal: true, expandFrom, onRevealed });
  return (
    <div
      ref={ref}
      data-testid='shell'
      data-phase={animation.phase}
      data-appeared={animation.appeared}
      onTransitionEnd={animation.handleExpandTransitionEnd}
    >
      <div data-slot='app-shell-remote' />
      <div data-testid='overlay' onTransitionEnd={animation.handleRevealOverlayTransitionEnd}>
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

describe('useShellAnimation', () => {
  it.each([undefined, { width: 240, height: 120 }])(
    'skips boot and reveal delay with reduced motion: %j',
    expandFrom => {
      mockReducedMotion(true);
      const onRevealed = rs.fn();
      const raf = rs.spyOn(window, 'requestAnimationFrame');
      render(
        <StrictMode>
          <Harness expandFrom={expandFrom} onRevealed={onRevealed} />
        </StrictMode>,
      );
      expect(screen.getByTestId('shell')).toHaveAttribute('data-phase', 'done');
      expect(screen.getByTestId('shell')).toHaveAttribute('data-appeared', 'true');
      expect(onRevealed).toHaveBeenCalledTimes(1);
      expect(raf).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, { width: 240, height: 120 }])(
    'filters events and completes once in normal motion: %j',
    expandFrom => {
      mockReducedMotion(false);
      const onRevealed = rs.fn();
      render(<Harness expandFrom={expandFrom} onRevealed={onRevealed} />);
      act(() => rs.advanceTimersByTime(40));
      const property = expandFrom ? 'clip-path' : 'top';
      const element = screen.getByTestId(expandFrom ? 'shell' : 'overlay');
      transitionEnd(screen.getByTestId('child'), property);
      transitionEnd(element, 'opacity');
      expect(onRevealed).not.toHaveBeenCalled();
      expect(screen.getByTestId('shell')).toHaveAttribute(
        'data-phase',
        expandFrom ? 'expanding' : 'revealing',
      );
      transitionEnd(element, property);
      transitionEnd(element, property);
      act(() => rs.advanceTimersByTime(1000));
      expect(screen.getByTestId('shell')).toHaveAttribute('data-phase', 'done');
      expect(onRevealed).toHaveBeenCalledTimes(1);
    },
  );

  it.each([undefined, { width: 240, height: 120 }])(
    'finishes without transitionend: %j',
    expandFrom => {
      mockReducedMotion(false);
      const onRevealed = rs.fn();
      render(<Harness expandFrom={expandFrom} onRevealed={onRevealed} />);
      act(() => rs.advanceTimersByTime(40));
      act(() => rs.advanceTimersByTime((expandFrom ? EXPAND_BORDER_MS : MORPH_MS) + 100));
      expect(screen.getByTestId('shell')).toHaveAttribute('data-phase', 'done');
      expect(onRevealed).toHaveBeenCalledTimes(1);
    },
  );

  it('cleans up the completion timer on unmount', () => {
    mockReducedMotion(false);
    const onRevealed = rs.fn();
    const { unmount } = render(<Harness onRevealed={onRevealed} />);
    act(() => rs.advanceTimersByTime(40));
    unmount();
    act(() => rs.advanceTimersByTime(1000));
    expect(onRevealed).not.toHaveBeenCalled();
  });
});
