import { act } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render } from '@testing-library/react';

import { FeedbackPulseProgress } from './FeedbackPulseProgress';

// Fake timers also mock performance.now, used to preserve remaining time on pause.
// Block bodies: Rstest treats a value returned from a hook as its cleanup function.
beforeEach(() => {
  rs.useFakeTimers();
});
afterEach(() => {
  rs.useRealTimers();
});

describe('FeedbackPulseProgress', () => {
  it('calls onComplete after the duration elapses', () => {
    const onComplete = rs.fn();
    render(<FeedbackPulseProgress duration={1000} onComplete={onComplete} />);
    act(() => rs.advanceTimersByTime(1100));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not advance while paused', () => {
    const onComplete = rs.fn();
    const { rerender } = render(
      <FeedbackPulseProgress duration={1000} paused onComplete={onComplete} />,
    );
    act(() => rs.advanceTimersByTime(2000));
    expect(onComplete).not.toHaveBeenCalled();
    rerender(<FeedbackPulseProgress duration={1000} paused={false} onComplete={onComplete} />);
    act(() => rs.advanceTimersByTime(1100));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('keeps an infinite duration open instead of overflowing the timeout', () => {
    const onComplete = rs.fn();
    render(<FeedbackPulseProgress duration={Infinity} onComplete={onComplete} />);
    act(() => rs.advanceTimersByTime(60000));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('keeps the remaining timeout across pauses and uses the latest callback', () => {
    const first = rs.fn();
    const latest = rs.fn();
    const { rerender, getByTestId } = render(
      <FeedbackPulseProgress duration={1000} onComplete={first} data-testid='progress' />,
    );
    act(() => rs.advanceTimersByTime(400));
    rerender(
      <FeedbackPulseProgress duration={1000} paused onComplete={latest} data-testid='progress' />,
    );
    expect(getByTestId('progress')).toHaveAttribute('data-paused');
    act(() => rs.advanceTimersByTime(2000));
    rerender(<FeedbackPulseProgress duration={1000} onComplete={latest} data-testid='progress' />);
    act(() => rs.advanceTimersByTime(599));
    expect(latest).not.toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(1));
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    rerender(<FeedbackPulseProgress duration={1000} paused onComplete={latest} />);
    rerender(<FeedbackPulseProgress duration={1000} onComplete={latest} />);
    act(() => rs.advanceTimersByTime(2000));
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('restarts the timeout and CSS bar when the duration changes', () => {
    const onComplete = rs.fn();
    const { rerender, getByTestId, unmount } = render(
      <FeedbackPulseProgress duration={1000} onComplete={onComplete} data-testid='progress' />,
    );
    const bar = getByTestId('progress').firstElementChild;
    act(() => rs.advanceTimersByTime(600));
    rerender(
      <FeedbackPulseProgress duration={2000} onComplete={onComplete} data-testid='progress' />,
    );
    expect(getByTestId('progress').firstElementChild).not.toBe(bar);
    expect(getByTestId('progress').style.getPropertyValue('--progress-duration')).toBe('2000ms');
    expect(Array.from(getByTestId('progress').style)).toEqual(['--progress-duration']);
    expect(getByTestId('progress')).not.toHaveAttribute('data-duration');
    act(() => rs.advanceTimersByTime(1999));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledTimes(1);
    unmount();
    act(() => rs.advanceTimersByTime(5000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not request animation frames and cancels completion on unmount', () => {
    const frames = rs.spyOn(window, 'requestAnimationFrame');
    const onComplete = rs.fn();
    const { unmount } = render(<FeedbackPulseProgress duration={1000} onComplete={onComplete} />);
    act(() => rs.advanceTimersByTime(500));
    expect(frames).not.toHaveBeenCalled();
    unmount();
    act(() => rs.advanceTimersByTime(1000));
    expect(onComplete).not.toHaveBeenCalled();
    frames.mockRestore();
  });
});
