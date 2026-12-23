import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';

import { Command } from './Command';
import { CommandBody } from './CommandBody';
import { CommandContent } from './CommandContent';
import { CommandInput } from './CommandInput';
import { CommandItem } from './CommandItem';

describe('Command', () => {
  it('stays open when focus is moved outside it programmatically', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Page trigger</button>
        <Command open onOpenChange={onOpenChange}>
          <CommandContent>
            <CommandInput placeholder='Search' />
            <CommandBody>
              <CommandItem>First</CommandItem>
            </CommandBody>
          </CommandContent>
        </Command>
      </>,
    );
    const input = await screen.findByPlaceholderText('Search');
    await waitFor(() => expect(input).toHaveFocus());

    // A palette that closed a moment ago returns focus to its page trigger a frame later. Reopened
    // in between (Escape, then Cmd+K), the new palette sees that focus land outside it.
    await act(async () => {
      screen.getByRole('button', { name: 'Page trigger', hidden: true }).focus();
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
