// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From `packages/react/test/menu-shortcut-platform.test.tsx`: our menu item draws no hint, so the
// item shows `useShortcutHint`'s text. Its own file: `isApple` caches the platform it first reads,
// and no case here sets an override before the Mac ones. The hint case after it is ours.

import { useEffect } from 'react';

import { expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { setPlatform } from '../behaviors/focus-and-keys/shortcut';
import { settle } from '../testing/input';
import * as Menu from './parts/menu/Menu';
import { Portal } from './Portal';
import { useShortcutHint } from './useShortcut';

Object.defineProperty(navigator, 'platform', { value: 'MacIntel', configurable: true });

function Hint({ keys }: { keys: string }) {
  return <span data-testid='hint'>{useShortcutHint(keys).text}</span>;
}

it('a hint without mod shows the Mac keys on a Mac', async () => {
  render(
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Item value='delete' shortcut='Backspace'>
              Delete <Hint keys='Backspace' />
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>,
  );
  await act(settle);
  expect(screen.getByRole('menuitem')).toHaveTextContent('⌫');
});

it('the hint adopts the platform after mount', async () => {
  let first = '';
  function Probe() {
    const { text } = useShortcutHint('mod+k');
    useEffect(() => {
      first ||= text;
    }, [text]);
    return <span data-testid='probe'>{text}</span>;
  }
  const { unmount } = render(<Probe />);
  expect(first).toContain('Ctrl+K');
  await act(settle);
  expect(screen.getByTestId('probe')).toHaveTextContent('⌘K');
  unmount();
  setPlatform('apple');
  first = '';
  render(<Probe />);
  expect(first).toContain('⌘K');
});
