import { expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { TimeDropdown } from './TimeDropdown';

it('retains the inline time list through exit and reuses it when reopened', async () => {
  // jsdom cannot run transitions; supply only the animation names Presence observes.
  const sheet = document.createElement('style');
  sheet.textContent = `
    .motion-popup { animation-name: none; }
    .motion-popup[data-state='closed'] { animation-name: ds-presence-hold; }
  `;
  document.head.append(sheet);
  try {
    const onSelect = rs.fn();
    const onClose = rs.fn();
    const { container, rerender } = render(
      <TimeDropdown isOpen onSelect={onSelect} onClose={onClose} />,
    );
    const list = await screen.findByRole('listbox', { name: 'Time selection' });
    expect(container).toContainElement(list);
    await act(async () => {
      rerender(<TimeDropdown isOpen={false} onSelect={onSelect} onClose={onClose} />);
    });
    expect(list).toBeInTheDocument();
    expect(list).toHaveAttribute('data-state', 'closed');
    expect(list).toHaveAttribute('inert');
    rerender(<TimeDropdown isOpen onSelect={onSelect} onClose={onClose} />);
    expect(screen.getByRole('listbox')).toBe(list);
    expect(list).not.toHaveAttribute('inert');
    await act(async () => {
      rerender(<TimeDropdown isOpen={false} onSelect={onSelect} onClose={onClose} />);
    });
    fireEvent.animationEnd(list, { animationName: 'ds-presence-hold' });
    await waitFor(() => expect(list).not.toBeInTheDocument());
  } finally {
    sheet.remove();
  }
});
