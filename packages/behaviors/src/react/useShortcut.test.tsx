// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The 'a part's shortcut' cases are `packages/core/test/part-shortcut.test.ts` on our DialogTrigger
// (upstream drives a test primitive through its kernel). From `shortcut-slot.test.ts` only the
// cases that apply to a trigger's `aria-keyshortcuts` are ported: we have no Shortcut display part
// (R304). Upstream has no React `useShortcut` test: those cases and the trigger and menu item
// cases after them are ours.
import { type RefObject, useRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { setPlatform } from '../behaviors/focus-and-keys/shortcut';
import { shortcuts } from '../behaviors/focus-and-keys/shortcuts';
import type { ChangeDetails } from '../kernel/types';
import type { DialogReason } from '../primitives/dialog/dialogPrimitive';
import { trustedEvent } from '../testing/input';
import { MenuItems } from './ListItems';
import * as Dialog from './parts/dialog/Dialog';
import * as Menu from './parts/menu/Menu';
import * as Popover from './parts/popover/Popover';
import { Portal } from './Portal';
import { useShortcut, useShortcutHint } from './useShortcut';

const press = (init: KeyboardEventInit, target: Element = document.body) => {
  const event = trustedEvent(
    new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
  );
  act(() => {
    target.dispatchEvent(event);
  });
  return event.defaultPrevented;
};
const microtask = () => act(() => new Promise<void>(resolve => queueMicrotask(resolve)));

beforeEach(() => setPlatform('other'));
afterEach(() => {
  rs.restoreAllMocks();
});

function DialogFixture({
  shortcut,
  onOpenChange,
}: {
  shortcut?: string;
  onOpenChange?: (open: boolean, details: ChangeDetails<DialogReason>) => void;
}) {
  return (
    <Dialog.Root onOpenChange={onOpenChange}>
      <Dialog.Trigger shortcut={shortcut} data-testid='t'>
        Search
      </Dialog.Trigger>
      <Portal>
        <Dialog.Positioner>
          <Dialog.Content data-testid='content'>
            <Dialog.Title>Search</Dialog.Title>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

describe("a part's shortcut", () => {
  it('registers nothing while the part has none, so key presses never ask it', () => {
    const register = rs.spyOn(shortcuts, 'register');
    render(
      <Dialog.Root>
        {Array.from({ length: 100 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a static list
          <Dialog.Trigger key={index}>Open {index}</Dialog.Trigger>
        ))}
      </Dialog.Root>,
    );
    expect(register).not.toHaveBeenCalled();
  });

  it('registers when a render adds one, again when one changes it, and unregisters when one drops it', () => {
    const off = rs.fn();
    const register = rs.spyOn(shortcuts, 'register').mockReturnValue(off);
    const { rerender } = render(<DialogFixture />);
    rerender(<DialogFixture shortcut='mod+k' />);
    rerender(<DialogFixture shortcut='mod+k' />);
    expect(register.mock.calls.map(([keys]) => keys)).toEqual(['mod+k']);
    rerender(<DialogFixture shortcut='mod+j' />);
    expect(off).toHaveBeenCalledTimes(1);
    expect(register.mock.calls.map(([keys]) => keys)).toEqual(['mod+k', 'mod+j']);
    rerender(<DialogFixture />);
    expect(off).toHaveBeenCalledTimes(2);
    expect(register).toHaveBeenCalledTimes(2);
  });

  it('unregisters when the part unbinds, and stops hearing its renders', () => {
    const off = rs.fn();
    const register = rs.spyOn(shortcuts, 'register').mockReturnValue(off);
    const { unmount } = render(<DialogFixture shortcut='mod+k' />);
    unmount();
    expect(off).toHaveBeenCalledTimes(1);
    render(<DialogFixture />);
    expect(register).toHaveBeenCalledTimes(1);
  });
});

describe('shortcut slot', () => {
  it('shows nothing without keys', () => {
    render(<DialogFixture />);
    expect(screen.getByTestId('t')).not.toHaveAttribute('aria-keyshortcuts');
  });

  it("switches to the client's platform a microtask after it binds", async () => {
    const { rerender } = render(<DialogFixture />);
    setPlatform('apple');
    rerender(<DialogFixture shortcut='mod+k' />);
    expect(screen.getByTestId('t')).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    await microtask();
    expect(screen.getByTestId('t')).toHaveAttribute('aria-keyshortcuts', 'Meta+K');
  });
});

describe('useShortcut', () => {
  function Hotkey({
    keys,
    handler,
    layer,
  }: {
    keys: string | null;
    handler: (event: KeyboardEvent) => void;
    layer?: RefObject<Element | null>;
  }) {
    useShortcut(keys, handler, { layer });
    return null;
  }

  it('registers while mounted, nothing for null, and runs the latest handler', () => {
    const first = rs.fn();
    const second = rs.fn();
    const { rerender, unmount } = render(<Hotkey keys='mod+k' handler={first} />);
    expect(press({ key: 'k', ctrlKey: true })).toBe(true);
    rerender(<Hotkey keys='mod+k' handler={second} />);
    press({ key: 'k', ctrlKey: true });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    rerender(<Hotkey keys={null} handler={second} />);
    expect(press({ key: 'k', ctrlKey: true })).toBe(false);
    rerender(<Hotkey keys='mod+k' handler={second} />);
    unmount();
    expect(press({ key: 'k', ctrlKey: true })).toBe(false);
    expect(second).toHaveBeenCalledTimes(1);
  });

  function InPopover({ handler }: { handler: () => void }) {
    const ref = useRef<HTMLButtonElement>(null);
    useShortcut('mod+e', handler, { layer: ref });
    return (
      <Popover.Root>
        <Popover.Trigger data-testid='p'>More</Popover.Trigger>
        <Portal>
          <Popover.Positioner>
            <Popover.Content aria-label='More'>
              <button type='button' ref={ref}>
                Edit
              </button>
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
    );
  }

  it('a ref layer makes it run only while that popup is open', () => {
    const handler = rs.fn();
    render(<InPopover handler={handler} />);
    press({ key: 'e', ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();
    act(() => screen.getByTestId('p').click());
    press({ key: 'e', ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('useShortcutHint formats the keys with their aria-keyshortcuts', () => {
    function Hint() {
      const hint = useShortcutHint('mod+shift+k');
      return (
        <kbd data-testid='hint' aria-keyshortcuts={hint.ariaKeyshortcuts}>
          {hint.text}
        </kbd>
      );
    }
    render(<Hint />);
    expect(screen.getByTestId('hint')).toHaveTextContent('Ctrl+Shift+K');
    expect(screen.getByTestId('hint')).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+K');
  });
});

describe('trigger shortcuts', () => {
  it('a dialog trigger with shortcut opens on its keys and says so', () => {
    const onOpenChange = rs.fn();
    render(<DialogFixture shortcut='mod+k' onOpenChange={onOpenChange} />);
    expect(screen.getByTestId('t')).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    expect(press({ key: 'k', ctrlKey: true })).toBe(true);
    expect(screen.getByTestId('content')).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press', source: 'keyboard' }),
    );
  });

  it('changing shortcut rebinds', () => {
    const { rerender } = render(<DialogFixture shortcut='mod+k' />);
    rerender(<DialogFixture shortcut='mod+j' />);
    expect(press({ key: 'k', ctrlKey: true })).toBe(false);
    expect(screen.queryByTestId('content')).toBeNull();
    press({ key: 'j', ctrlKey: true });
    expect(screen.getByTestId('content')).toBeInTheDocument();
  });

  it('a popover and a menu trigger with shortcut open on their keys', () => {
    render(
      <>
        <Popover.Root>
          <Popover.Trigger shortcut='mod+p' data-testid='p'>
            More
          </Popover.Trigger>
        </Popover.Root>
        <Menu.Root>
          <Menu.Trigger shortcut='mod+m' data-testid='m'>
            Actions
          </Menu.Trigger>
        </Menu.Root>
      </>,
    );
    expect(screen.getByTestId('p')).toHaveAttribute('aria-keyshortcuts', 'Control+P');
    expect(screen.getByTestId('m')).toHaveAttribute('aria-keyshortcuts', 'Control+M');
    press({ key: 'p', ctrlKey: true });
    expect(screen.getByTestId('p')).toHaveAttribute('aria-expanded', 'true');
    press({ key: 'm', ctrlKey: true });
    expect(screen.getByTestId('m')).toHaveAttribute('aria-expanded', 'true');
  });

  it('a disabled trigger ignores its shortcut', () => {
    render(
      <>
        <Dialog.Root>
          <Dialog.Trigger shortcut='mod+k' disabled data-testid='d'>
            Search
          </Dialog.Trigger>
        </Dialog.Root>
        <Popover.Root>
          <Popover.Trigger shortcut='mod+p' disabled data-testid='p'>
            More
          </Popover.Trigger>
        </Popover.Root>
        <Menu.Root>
          <Menu.Trigger shortcut='mod+m' aria-disabled='true' data-testid='m'>
            Actions
          </Menu.Trigger>
        </Menu.Root>
      </>,
    );
    press({ key: 'k', ctrlKey: true });
    press({ key: 'p', ctrlKey: true });
    press({ key: 'm', ctrlKey: true });
    for (const id of ['d', 'p', 'm']) {
      expect(screen.getByTestId(id)).toHaveAttribute('aria-expanded', 'false');
    }
  });

  function MenuFixture({ onSelect, data }: { onSelect: (value: string) => void; data?: boolean }) {
    return (
      <Menu.Root onSelect={onSelect}>
        <Menu.Trigger data-testid='trigger'>Actions</Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content>
              {data ? (
                <MenuItems
                  items={[{ value: 'dup', label: 'Duplicate', shortcut: 'mod+d' }]}
                  parts={{
                    Item: Menu.Item,
                    Group: Menu.ItemGroup,
                    GroupLabel: Menu.ItemGroupLabel,
                    CheckboxItem: Menu.CheckboxItem,
                    RadioGroup: Menu.RadioItemGroup,
                    RadioItem: Menu.RadioItem,
                    TriggerItem: Menu.TriggerItem,
                    Root: Menu.Root,
                    Content: Menu.Content,
                  }}
                />
              ) : (
                <Menu.Item value='dup' shortcut='mod+d' data-testid='dup'>
                  Duplicate
                </Menu.Item>
              )}
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    );
  }

  for (const data of [false, true]) {
    it(`a menu item with shortcut selects on its keys while open and says so${data ? ' (MenuItems)' : ''}`, () => {
      const onSelect = rs.fn();
      render(<MenuFixture onSelect={onSelect} data={data} />);
      expect(press({ key: 'd', ctrlKey: true })).toBe(false);
      expect(onSelect).not.toHaveBeenCalled();
      act(() => screen.getByTestId('trigger').click());
      expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveAttribute(
        'aria-keyshortcuts',
        'Control+D',
      );
      expect(press({ key: 'd', ctrlKey: true })).toBe(true);
      expect(onSelect).toHaveBeenCalledWith(
        'dup',
        expect.objectContaining({ reason: 'item-press' }),
      );
    });
  }
});
