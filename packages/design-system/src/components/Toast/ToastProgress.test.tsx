import { Profiler } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { MOTION_DURATION_MS } from '../../theme/motion';
import { TestIdProvider } from '../../utils/testId';
import { toaster, Toaster } from './Toaster';
import { ToastProgress } from './ToastProgress';

afterEach(() => {
  act(() => toaster.remove());
  rs.useRealTimers();
});

describe('Toast progress motion', () => {
  it('binds the full duration without scheduling frames or committing while time passes', () => {
    rs.useFakeTimers();
    const onRender = rs.fn();
    const frames = rs.spyOn(window, 'requestAnimationFrame');
    render(
      <Profiler id='progress' onRender={onRender}>
        <TestIdProvider value='toast'>
          <ToastProgress duration={5000} />
        </TestIdProvider>
      </Profiler>,
    );
    const progress = screen.getByTestId('toast--progress');
    expect(progress.style.getPropertyValue('--progress-duration')).toBe('5000ms');
    expect(Array.from(progress.style)).toEqual(['--progress-duration']);
    expect(progress).not.toHaveAttribute('data-duration');
    expect(progress.firstElementChild).not.toHaveAttribute('style');
    expect(progress.firstElementChild).toHaveClass('motion-reduce:animate-none');
    const commits = onRender.mock.calls.length;
    act(() => rs.advanceTimersByTime(2500));
    expect(frames).not.toHaveBeenCalled();
    expect(onRender).toHaveBeenCalledTimes(commits);
    frames.mockRestore();
  });

  it('finishes the exit before the actual Zag removal delay', async () => {
    render(<Toaster />);
    act(() => toaster.create({ id: 'retention', title: 'Saved', type: 'success' }));
    const toast = await screen.findByTestId('retention');
    const removeDelay = Number.parseFloat(toast.style.getPropertyValue('--remove-delay'));
    expect(removeDelay).toBe(200);
    expect(MOTION_DURATION_MS.toastExit).toBeLessThan(removeDelay);
  });

  it('restarts on timer updates but preserves elapsed progress on content-only updates', async () => {
    render(<Toaster />);
    act(() => toaster.create({ id: 'update', title: 'Working', type: 'loading', duration: 5000 }));
    await screen.findByTestId('update');
    expect(screen.queryByTestId('update--progress')).toBeNull();

    act(() => toaster.update('update', { title: 'Saved', type: 'success' }));
    const progress = await screen.findByTestId('update--progress');
    act(() => toaster.update('update', { title: 'Saved again' }));
    expect(screen.getByTestId('update--progress')).toBe(progress);

    act(() => toaster.update('update', { type: 'info' }));
    const next = screen.getByTestId('update--progress');
    expect(next).not.toBe(progress);
    act(() => toaster.update('update', { duration: 10000 }));
    expect(screen.getByTestId('update--progress')).not.toBe(next);
    expect(
      screen.getByTestId('update--progress').style.getPropertyValue('--progress-duration'),
    ).toBe('10000ms');
  });
});
