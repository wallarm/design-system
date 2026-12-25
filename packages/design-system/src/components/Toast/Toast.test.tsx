import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { MOTION_DURATION_MS } from '../../theme/motion';
import { toaster, Toaster } from './Toaster';

afterEach(() => {
  act(() => toaster.remove());
  rs.useRealTimers();
});

describe('Toast icon updates and accessible labels', () => {
  it('cross-fades once and removes the outgoing layer without a transition event', async () => {
    render(<Toaster />);
    act(() => toaster.create({ id: 'fade', title: 'Working', type: 'loading' }));
    const icon = await screen.findByTestId('fade--icon');
    expect(icon.children).toHaveLength(1);
    expect(icon.firstElementChild).not.toHaveClass('starting:opacity-0');
    rs.useFakeTimers();
    act(() => toaster.update('fade', { title: 'Saved', type: 'success' }));
    expect(icon.children).toHaveLength(2);
    expect(icon.firstElementChild).toHaveClass('starting:opacity-0');
    expect(icon.lastElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(icon.lastElementChild).toHaveAttribute('inert');
    act(() => rs.advanceTimersByTime(MOTION_DURATION_MS.fadeExit));
    expect(icon.children).toHaveLength(1);
    expect(icon.firstElementChild).not.toHaveAttribute('aria-hidden');
  });

  it('restarts cleanup on rapid updates and handles absent icons', async () => {
    render(<Toaster />);
    act(() => toaster.create({ id: 'rapid', title: 'Working', type: 'loading' }));
    const icon = await screen.findByTestId('rapid--icon');
    rs.useFakeTimers();
    act(() => toaster.update('rapid', { type: 'success' }));
    act(() => rs.advanceTimersByTime(MOTION_DURATION_MS.fadeExit / 2));
    act(() => toaster.update('rapid', { type: 'error' }));
    expect(icon.children).toHaveLength(2);
    act(() => rs.advanceTimersByTime(MOTION_DURATION_MS.fadeExit / 2));
    expect(icon.children).toHaveLength(2);
    act(() => rs.advanceTimersByTime(MOTION_DURATION_MS.fadeExit / 2));
    expect(icon.children).toHaveLength(1);
    act(() => toaster.update('rapid', { type: 'default' }));
    expect(screen.queryByTestId('rapid--icon')).toBeNull();
    act(() => toaster.update('rapid', { type: 'info' }));
    expect(screen.getByTestId('rapid--icon').children).toHaveLength(1);
    expect(screen.getByTestId('rapid--icon').firstElementChild).not.toHaveClass(
      'starting:opacity-0',
    );
  });

  it('resolves title and description ids and omits an absent description', async () => {
    render(<Toaster />);
    act(() =>
      toaster.create({
        id: 'labels',
        title: 'Saved',
        description: 'All changes saved',
        type: 'success',
      }),
    );
    const toast = await screen.findByTestId('labels');
    expect(toast).toHaveAttribute('aria-labelledby', screen.getByTestId('labels--title').id);
    expect(toast).toHaveAttribute('aria-describedby', screen.getByTestId('labels--description').id);
    expect(toast).toHaveAccessibleName('Saved');
    expect(toast).toHaveAccessibleDescription('All changes saved');
    act(() => toaster.update('labels', { description: undefined }));
    expect(toast).not.toHaveAttribute('aria-describedby');
    expect(toast).toHaveAccessibleName('Saved');
  });
});
