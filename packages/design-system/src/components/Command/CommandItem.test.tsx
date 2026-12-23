import { useState } from 'react';

import { describe, expect, it } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { CommandBody } from './CommandBody';
import { CommandProvider } from './CommandContext/CommandProvider';
import { CommandGroup } from './CommandGroup';
import { CommandItem } from './CommandItem';

describe('CommandItem', () => {
  it('marks the first enabled item active immediately after mount and after reordering', async () => {
    const view = (reversed: boolean) => (
      <CommandProvider onClose={() => {}}>
        <CommandBody>
          <CommandItem disabled>Disabled</CommandItem>
          {(reversed ? ['Second', 'First'] : ['First', 'Second']).map(label => (
            <CommandItem key={label}>{label}</CommandItem>
          ))}
        </CommandBody>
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

  it('refreshes items in memoized groups after async results above them', async () => {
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
          <CommandBody>
            <CommandGroup>{!loaded && <CommandItem>Loading result</CommandItem>}</CommandGroup>
            {stableGroup}
          </CommandBody>
        </>
      );
    };
    render(
      <CommandProvider onClose={() => {}}>
        <Results />
      </CommandProvider>,
    );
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
  });
});
