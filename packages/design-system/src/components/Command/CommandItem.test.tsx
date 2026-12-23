import { type ReactNode, useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { CommandProvider } from './CommandContext/CommandProvider';
import { useCommandContext } from './CommandContext/useCommandContext';
import { CommandGroup } from './CommandGroup';
import { CommandItem } from './CommandItem';

const List = ({ children }: { children: ReactNode }) => {
  const { listRef } = useCommandContext();
  return <div ref={listRef}>{children}</div>;
};

describe('CommandItem', () => {
  it('marks the first enabled item active immediately after mount and after reordering', async () => {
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
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Second' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(screen.getByRole('option', { name: 'First' })).toHaveAttribute('aria-selected', 'false');
  });

  it('observes the whole list once and refreshes memoized groups after async results', async () => {
    const observe = rs.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = rs.spyOn(MutationObserver.prototype, 'disconnect');
    const stableGroup = (
      <CommandGroup>
        <CommandItem>Stable result</CommandItem>
      </CommandGroup>
    );
    const Results = () => {
      const [loaded, setLoaded] = useState(false);
      const [version, setVersion] = useState(0);
      return (
        <>
          <button type='button' data-testid='load' onClick={() => setLoaded(true)}>
            Load results
          </button>
          <button type='button' data-testid='render' onClick={() => setVersion(version + 1)}>
            Render {version}
          </button>
          <List>
            <CommandGroup>{!loaded && <CommandItem>Loading result</CommandItem>}</CommandGroup>
            {stableGroup}
          </List>
        </>
      );
    };
    const { unmount } = render(
      <CommandProvider onClose={() => {}}>
        <Results />
      </CommandProvider>,
    );
    const list = screen.getByRole('option', { name: 'Stable result' }).parentElement?.parentElement;
    const listObservers = () => observe.mock.calls.filter(([node]) => node === list).length;
    expect(listObservers()).toBe(1);
    expect(screen.getByRole('option', { name: 'Stable result' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    fireEvent.click(screen.getByTestId('render'));
    fireEvent.click(screen.getByTestId('load'));
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Stable result' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(listObservers()).toBe(1);
    const observation =
      observe.mock.contexts[observe.mock.calls.findIndex(([node]) => node === list)];
    unmount();
    expect(disconnect.mock.contexts).toContain(observation);
    observe.mockRestore();
    disconnect.mockRestore();
  });
});
