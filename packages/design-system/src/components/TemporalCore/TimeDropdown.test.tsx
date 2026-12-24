import { expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { MOTION_DURATION_MS } from '../../theme/motion';
import { TimeDropdown } from './TimeDropdown';

it('retains the inline time list through exit and reuses it when reopened', async () => {
  // Presence caches this object. Model the live browser animation name rather
  // than jsdom's snapshot, which would make the close unmount immediately.
  const getComputedStyle = window.getComputedStyle.bind(window);
  const styleSpy = rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    if (element.classList.contains('motion-popup')) {
      Object.defineProperties(style, {
        animationName: {
          get: () =>
            element.getAttribute('data-state') === 'closed' ? 'ds-presence-hold' : 'none',
        },
        animationDuration: { value: `${MOTION_DURATION_MS.popupExit}ms` },
      });
    }
    return style;
  });
  rs.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  const onSelect = rs.fn();
  const onClose = rs.fn();
  const { container, rerender, unmount } = render(
    <TimeDropdown isOpen onSelect={onSelect} onClose={onClose} />,
  );
  try {
    const list = screen.getByRole('listbox', { name: 'Time selection' });
    expect(container).toContainElement(list);
    await act(async () => {
      rerender(<TimeDropdown isOpen={false} onSelect={onSelect} onClose={onClose} />);
    });
    // Flush Presence's close frame before asserting retention or finishing the exit.
    await act(async () => {
      rs.advanceTimersToNextFrame();
    });
    expect(list).toBeInTheDocument();
    expect(list).toHaveAttribute('data-state', 'closed');
    expect(list).toHaveAttribute('inert');
    await act(async () => {
      rerender(<TimeDropdown isOpen onSelect={onSelect} onClose={onClose} />);
    });
    await act(async () => {
      rs.advanceTimersToNextFrame();
    });
    expect(screen.getByRole('listbox')).toBe(list);
    expect(list).not.toHaveAttribute('inert');
    await act(async () => {
      rerender(<TimeDropdown isOpen={false} onSelect={onSelect} onClose={onClose} />);
    });
    await act(async () => {
      rs.advanceTimersToNextFrame();
    });
    expect(list).toBeInTheDocument();
    await act(async () => {
      fireEvent.animationEnd(list, { animationName: 'ds-presence-hold' });
    });
    expect(list).not.toBeInTheDocument();
  } finally {
    unmount();
    rs.useRealTimers();
    styleSpy.mockRestore();
  }
});
