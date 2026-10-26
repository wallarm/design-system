import type { ReactNode } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { CommandProvider } from './CommandContext/CommandProvider';
import { useCommandContext } from './CommandContext/useCommandContext';
import { CommandItem } from './CommandItem';

const List = ({ children }: { children: ReactNode }) => {
  const { listRef } = useCommandContext();
  return <div ref={listRef}>{children}</div>;
};

describe('CommandItem', () => {
  it('marks the first enabled item active immediately after mount and after reordering', () => {
    const view = (reversed: boolean) => (
      <CommandProvider onClose={() => {}}>
        <List>
          <CommandItem disabled>Disabled</CommandItem>
          {(reversed ? ['Second', 'First'] : ['First', 'Second']).map(label => (
            <CommandItem key={label}>{label}</CommandItem>
          ))}
        </List>
      </CommandProvider>
    );
    const { rerender } = render(view(false));
    expect(screen.getByRole('option', { name: 'First' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Disabled' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    rerender(view(true));
    expect(screen.getByRole('option', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'First' })).toHaveAttribute('aria-selected', 'false');
  });
});
