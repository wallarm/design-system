// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The hidden-item case is UI SDK's (tests/specs/menu.spec.ts, f52f0494), as a unit case, and so
// are the 'UI SDK 64223f12 menu …' probes at the end (B19); the rest are ours.
import { type ComponentProps, type ReactNode, StrictMode, useEffect, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { setPlatform } from '../../../behaviors/focus-and-keys/shortcut';
import { topLayer } from '../../../behaviors/popups-and-layers/layers';
import { createController } from '../../../kernel/controller';
import type { ChangeDetails } from '../../../kernel/types';
import type {
  MenuHighlightReason,
  MenuInternals,
  MenuReason,
} from '../../../primitives/menu/menuPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle, trustedEvent } from '../../../testing/input';
import type { Equals } from '../../../testing/typeEquals';
import { emulateAndroidBack, openCloseWatchers, pressBack } from '../../../tests/androidBack';
import { defined, ofType, query } from '../../../tests/dom';
import { Portal } from '../../Portal';
import * as Tooltip from '../tooltip/Tooltip';
import {
  CheckboxItem,
  Content,
  ContextTrigger,
  Item,
  ItemGroup,
  ItemGroupLabel,
  ItemIndicator,
  ItemShortcut,
  Positioner,
  RadioItem,
  RadioItemGroup,
  Root,
  Separator,
  Trigger,
  TriggerItem,
  useMenuState,
} from './Menu';

type FixtureProps = ComponentProps<typeof Root> & {
  body?: ReactNode;
  logoutProps?: Partial<ComponentProps<typeof Item>>;
};

// The DS DropdownMenu `Basic` story's shape, as measured: Settings, GitHub, Support, a disabled
// API, then Log out after a separator.
function Fixture({ body, logoutProps, children, ...props }: FixtureProps) {
  return (
    <>
      <button type='button'>before</button>
      <Root data-testid='menu' {...props}>
        <Trigger>Actions</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <ItemGroup>
                <ItemGroupLabel>Account</ItemGroupLabel>
                <Item value='settings'>Settings</Item>
                <Item value='github'>GitHub</Item>
                <Item value='support'>Support</Item>
                <Item value='api' disabled>
                  API
                </Item>
              </ItemGroup>
              <Separator />
              <Item value='logout' {...logoutProps}>
                Log out
              </Item>
              {body}
            </Content>
          </Positioner>
        </Portal>
        {children}
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Actions' });
const menu = () => screen.queryByRole('menu');
// The element a content sits in: its positioner.
const positionerOf = (content: Element) => ofType(content.parentElement, HTMLElement, 'positioner');
// The open menu, or a thrown error when none is open.
const openMenu = () => screen.getByRole('menu');
const item = (name: string) => screen.getByRole('menuitem', { name });
const highlighted = () => {
  const id = menu()?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : undefined;
};
const mouse = { pointerType: 'mouse' };

function pointer(type: string, target: Element) {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, ...mouse }));
}
// A mouse press outside: dismissed a frame after pointerdown, once the press moved focus.
async function pressOutside(target: Element) {
  pointer('pointerdown', target);
  pointer('pointerup', target);
  fireEvent.click(target);
  await act(settle);
}
async function click(target: Element) {
  fireEvent.click(target);
  await act(settle);
}
async function openByKey(key = 'Enter') {
  act(() => trigger().focus());
  await keys(document, [key]);
}
// For fake timers: `keys` waits on a real timer, so these press on the content at once.
const press = (key: string) => fireEvent.keyDown(openMenu(), { key });
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const fakeTimers = () => rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

afterEach(() => {
  rs.useRealTimers();
  document.head.querySelector('style[data-test]')?.remove();
});

describe('menu primitive', () => {
  it('a group without a mounted label has no aria-labelledby', async () => {
    render(
      <Fixture
        body={
          <ItemGroup>
            <Item value='bare'>Bare</Item>
          </ItemGroup>
        }
      />,
    );
    await openByKey();
    const [labelled, bare] = screen.getAllByRole('group');
    expect(labelled).toHaveAttribute('aria-labelledby');
    expect(bare).not.toHaveAttribute('aria-labelledby');
  });

  // UI SDK e23306f7 (`packages/react/test/author-attributes.test.tsx`), not ported (R288): Zag menu
  // 1.43.3 points the content's aria-labelledby at its trigger whatever aria-label it is given.
  it.skip("a menu's content takes the label it's given over its trigger's name", async () => {
    render(
      <Root defaultOpen>
        <Trigger aria-label='More'>⋯</Trigger>
        <Portal>
          <Positioner>
            <Content data-testid='content' aria-label='Row actions'>
              <Item value='copy'>Copy</Item>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await act(settle);
    const content = screen.getByTestId('content');
    expect(content).toHaveAttribute('aria-label', 'Row actions');
    expect(content).not.toHaveAttribute('aria-labelledby');
  });

  it("content with its own aria-label keeps its trigger's aria-labelledby, as DS (Zag menu 1.43.3)", async () => {
    render(
      <Root defaultOpen>
        <Trigger aria-label='More'>⋯</Trigger>
        <Portal>
          <Positioner>
            <Content data-testid='content' aria-label='Row actions'>
              <Item value='copy'>Copy</Item>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await act(settle);
    const content = screen.getByTestId('content');
    expect(content).toHaveAttribute('aria-label', 'Row actions');
    expect(content).toHaveAttribute(
      'aria-labelledby',
      screen.getByRole('button', { name: 'More' }).id,
    );
  });

  it('dataSlot names the content and leaves the rest as the generated part', async () => {
    render(
      <Root data-testid='menu'>
        <Trigger>Actions</Trigger>
        <Portal>
          <Positioner>
            <Content dataSlot='field-menu' className='own'>
              <Item value='settings'>Settings</Item>
              <Item value='github'>GitHub</Item>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey('ArrowDown');
    const content = openMenu();
    expect(content).toHaveAttribute('data-slot', 'field-menu');
    expect(content).toHaveAttribute('data-testid', 'menu--content');
    expect(content).toHaveClass('own');
    expect(content).toHaveAttribute('aria-labelledby', trigger().id);
    expect(document.activeElement).toBe(content);
    expect(highlighted()).toBe('Settings');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('GitHub');
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('trigger click toggles, with no highlight', async () => {
    render(<Fixture />);
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(menu()).toBe(null);
    await click(trigger());
    const content = openMenu();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    expect(trigger()).toHaveAttribute('data-state', 'open');
    expect(content).toHaveAttribute('data-state', 'open');
    expect(content).toHaveAttribute('tabindex', '-1');
    expect(content).toHaveAttribute('data-floating-content');
    expect(content).toHaveAttribute('data-testid', 'menu--content');
    expect(content).not.toHaveAttribute('aria-activedescendant');
    expect(document.activeElement).toBe(content);
    expect(item('Settings')).toHaveAttribute('data-value', 'settings');
    expect(item('API')).toHaveAttribute('aria-disabled', 'true');
    expect(item('API')).toHaveAttribute('data-disabled');
    expect(screen.getByRole('separator')).toBeInTheDocument();
    const group = screen.getByRole('group');
    expect(group).toHaveAccessibleName('Account');
    await click(trigger());
    expect(menu()).toBe(null);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('a trigger click that closes focuses the trigger, as Zag `focusTrigger` (Safari focuses no button on press)', async () => {
    render(<Fixture />);
    await click(trigger());
    expect(document.activeElement).toBe(menu());
    await click(trigger());
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('the menu keys stop at the content; Escape and Tab bubble on (Zag)', async () => {
    const seen: string[] = [];
    const onKeyDown = (event: { key: string }) => seen.push(event.key);
    render(
      <div onKeyDown={onKeyDown}>
        <Fixture body={<Item value='more'>More</Item>} />
      </div>,
    );
    // The trigger's own keys bubble, as Zag's trigger; `seen` restarts after each open.
    const open = async () => {
      await openByKey();
      seen.length = 0;
    };
    await open();
    await keys(document, [
      'ArrowDown',
      'ArrowUp',
      'End',
      'Home',
      'ArrowRight',
      'ArrowLeft',
      'Enter',
    ]);
    expect(seen).toEqual([]);
    await open();
    await keys(document, ['Space']);
    expect(seen).toEqual([]);
    await open();
    await keys(document, ['Tab', 'Escape']);
    expect(seen).toEqual(['Tab', 'Escape']);
  });

  for (const key of ['Enter', 'Space', 'ArrowDown']) {
    it(`${key} opens and highlights the first item`, async () => {
      const onOpenChange = rs.fn();
      render(<Fixture onOpenChange={onOpenChange} />);
      await openByKey(key);
      expect(onOpenChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ reason: 'trigger-press' }),
      );
      expect(highlighted()).toBe('Settings');
      expect(item('Settings')).toHaveAttribute('data-highlighted');
    });
  }

  it('ArrowUp opens and highlights the last item', async () => {
    render(<Fixture />);
    await openByKey('ArrowUp');
    expect(highlighted()).toBe('Log out');
  });

  it('focus is on the content and aria-activedescendant names the highlighted item', async () => {
    render(<Fixture />);
    await openByKey();
    expect(document.activeElement).toBe(menu());
    expect(menu()).toHaveAttribute('aria-activedescendant', item('Settings').id);
    await keys(document, ['ArrowDown']);
    expect(document.activeElement).toBe(menu());
    expect(menu()).toHaveAttribute('aria-activedescendant', item('GitHub').id);
    expect(item('GitHub')).toHaveAttribute('data-highlighted');
    expect(item('Settings')).not.toHaveAttribute('data-highlighted');
  });

  it('ArrowDown/ArrowUp move and skip disabled, without looping (measured)', async () => {
    render(<Fixture />);
    await openByKey();
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Settings');
    await keys(document, ['ArrowDown', 'ArrowDown', 'ArrowDown']);
    expect(highlighted()).toBe('Log out');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('Log out');
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Support');
  });

  it('ArrowDown and ArrowUp skip items the page hides', async () => {
    render(<Fixture />);
    await openByKey();
    item('GitHub').setAttribute('hidden', '');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('Support');
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Settings');
  });

  it('End and Home skip items inside [inert]', async () => {
    render(
      <Fixture
        body={
          <div inert>
            <Item value='hidden-tail'>Archive</Item>
          </div>
        }
      />,
    );
    await openByKey();
    item('Settings').setAttribute('inert', '');
    await keys(document, ['End']);
    expect(highlighted()).toBe('Log out');
    await keys(document, ['Home']);
    expect(highlighted()).toBe('GitHub');
  });

  // Zag 1.43.3 `getElements` lists only `:not([data-disabled])` items, so a highlight on one
  // that turned disabled has index -1: the arrows start from either end, typeahead from the top.
  it('from a highlighted item that turned disabled, the arrows start from either end, as Zag', async () => {
    const sync = <Item value='sync'>Sync</Item>;
    const { rerender } = render(<Fixture body={sync} />);
    await openByKey('ArrowUp');
    await keys(document, ['ArrowUp']);
    rerender(<Fixture body={sync} logoutProps={{ disabled: true }} />);
    expect(highlighted()).toBe('Log out');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('Settings');
    rerender(<Fixture body={sync} />);
    await keys(document, ['End', 'ArrowUp']);
    rerender(<Fixture body={sync} logoutProps={{ disabled: true }} />);
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Sync');
  });

  it('typeahead from a highlighted item that turned disabled searches from the top, as Zag', async () => {
    const sync = <Item value='sync'>Sync</Item>;
    const { rerender } = render(<Fixture body={sync} />);
    await openByKey('ArrowUp');
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Log out');
    rerender(<Fixture body={sync} logoutProps={{ disabled: true }} />);
    press('s');
    expect(highlighted()).toBe('Settings');
  });

  it('loop wraps past either end', async () => {
    render(<Fixture loop />);
    await openByKey('ArrowUp');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('Settings');
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Log out');
  });

  it('Home/End go to the first/last enabled item', async () => {
    render(<Fixture />);
    await openByKey();
    await keys(document, ['End']);
    expect(highlighted()).toBe('Log out');
    await keys(document, ['Home']);
    expect(highlighted()).toBe('Settings');
  });

  it('typeahead highlights the next item by label, using valueText when given', async () => {
    render(<Fixture logoutProps={{ valueText: 'Exit' }} />);
    await openByKey();
    fakeTimers();
    // Opened on Settings, s moves on to the next s item, Support; a fast second s wraps back to
    // Settings (measured: a repeated letter cycles through the items it matches).
    press('s');
    expect(highlighted()).toBe('Support');
    press('s');
    expect(highlighted()).toBe('Settings');
    wait(350);
    press('g');
    expect(highlighted()).toBe('GitHub');
    wait(350);
    press('l');
    expect(highlighted()).toBe('GitHub');
    wait(350);
    press('e');
    expect(highlighted()).toBe('Log out');
  });

  it('typeahead matches the text and valueText an item has now, as Zag reads them live', async () => {
    const { rerender } = render(<Fixture body={<Item value='hidden'>Show hidden</Item>} />);
    await openByKey();
    rerender(<Fixture body={<Item value='hidden'>Hide hidden</Item>} />);
    press('h');
    expect(highlighted()).toBe('Hide hidden');
  });

  it('typeahead matches a valueText changed while open', async () => {
    const { rerender } = render(<Fixture logoutProps={{ valueText: 'Show' }} />);
    await openByKey();
    rerender(<Fixture logoutProps={{ valueText: 'Hide' }} />);
    press('h');
    expect(highlighted()).toBe('Log out');
  });

  it('typeahead waits 350 ms (measured): a 340 ms pause extends the query, 350 ms resets it', async () => {
    render(<Fixture />);
    await openByKey();
    fakeTimers();
    press('End');
    press('s');
    wait(340);
    press('u');
    expect(highlighted()).toBe('Support');
    // Only a fresh query matches g: had it gone on as "sug", nothing would.
    wait(350);
    press('g');
    expect(highlighted()).toBe('GitHub');
  });

  it('pointer move highlights; leaving the content clears it (measured)', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture onHighlightChange={onHighlightChange} />);
    await click(trigger());
    fireEvent.pointerMove(item('GitHub'), mouse);
    expect(highlighted()).toBe('GitHub');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'github',
      expect.objectContaining({ reason: 'item-hover' }),
    );
    // A disabled item takes no highlight.
    fireEvent.pointerLeave(item('GitHub'), mouse);
    fireEvent.pointerMove(item('API'), mouse);
    expect(highlighted()).toBe(undefined);
    fireEvent.pointerMove(item('GitHub'), mouse);
    // Keyboard after hover continues from the hovered item.
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('Support');
    fireEvent.pointerLeave(item('Support'), mouse);
    expect(highlighted()).toBe(undefined);
    expect(menu()).not.toHaveAttribute('aria-activedescendant');
  });

  it('controlled highlightedValue + onHighlightChange', async () => {
    const onHighlightChange = rs.fn();
    const { rerender } = render(
      <Fixture highlightedValue='github' onHighlightChange={onHighlightChange} />,
    );
    await click(trigger());
    expect(highlighted()).toBe('GitHub');
    await keys(document, ['ArrowDown']);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'support',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    expect(highlighted()).toBe('GitHub');
    rerender(<Fixture highlightedValue='support' onHighlightChange={onHighlightChange} />);
    expect(highlighted()).toBe('Support');
  });

  it('a menu mounted open takes focus a frame later, as Zag focusMenu on its initial open state', async () => {
    render(<Fixture defaultOpen />);
    await act(settle);
    expect(menu()).toHaveFocus();
  });

  it('defaultHighlightedValue highlights at open', async () => {
    render(<Fixture defaultOpen defaultHighlightedValue='support' />);
    await act(settle);
    expect(highlighted()).toBe('Support');
  });

  it('Enter selects: onSelect(value), the menu closes, focus returns to the trigger', async () => {
    const onSelect = rs.fn();
    const onItemSelect = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <Fixture
        onSelect={onSelect}
        onOpenChange={onOpenChange}
        logoutProps={{ onSelect: onItemSelect }}
      />,
    );
    await openByKey('ArrowUp');
    await keys(document, ['Enter']);
    expect(onItemSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(
      'logout',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('click selects and returns focus to the trigger (Ark leaves it on the body: a bug)', async () => {
    const onSelect = rs.fn();
    render(<Fixture onSelect={onSelect} />);
    await click(trigger());
    await click(item('GitHub'));
    expect(onSelect).toHaveBeenCalledWith('github', expect.anything());
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('Space selects when no typeahead is under way', async () => {
    const onSelect = rs.fn();
    render(<Fixture onSelect={onSelect} />);
    await openByKey();
    await keys(document, ['Space']);
    expect(onSelect).toHaveBeenCalledWith('settings', expect.anything());
    expect(menu()).toBe(null);
  });

  for (const key of ['Enter', 'Space']) {
    it(`${key} clicks the item, as Zag \`clickHighlightedItem\`: its onClick and document capture fire`, async () => {
      const onClick = rs.fn();
      const onSelect = rs.fn();
      const targets: string[] = [];
      const capture = (event: Event) =>
        targets.push(ofType(event.target, Node, 'target').textContent ?? '');
      document.addEventListener('click', capture, true);
      try {
        render(<Fixture onSelect={onSelect} logoutProps={{ onClick }} />);
        await openByKey('ArrowUp');
        await keys(document, [key]);
      } finally {
        document.removeEventListener('click', capture, true);
      }
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(targets).toEqual(['Log out']);
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(menu()).toBe(null);
    });
  }

  it('details.cancel() in onSelect keeps the menu open', async () => {
    render(<Fixture onSelect={(_value, details) => details.cancel()} />);
    await click(trigger());
    await click(item('GitHub'));
    expect(menu()).not.toBe(null);
  });

  it('closeOnSelect false (root and per item) keeps it open', async () => {
    const onSelect = rs.fn();
    const { unmount } = render(<Fixture closeOnSelect={false} onSelect={onSelect} />);
    await click(trigger());
    await click(item('GitHub'));
    expect(onSelect).toHaveBeenCalled();
    expect(menu()).not.toBe(null);
    unmount();
    render(<Fixture logoutProps={{ closeOnSelect: false }} />);
    await click(trigger());
    await click(item('Log out'));
    expect(menu()).not.toBe(null);
    await click(item('GitHub'));
    expect(menu()).toBe(null);
  });

  it('Escape closes and focuses the trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await click(trigger());
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(document.activeElement).toBe(trigger());
  });

  it('the trigger takes focus back in a microtask, as Zag `focusTrigger`, not a frame later', async () => {
    render(<Fixture />);
    await click(trigger());
    const content = openMenu();
    act(() => {
      fireEvent.keyDown(content, { key: 'Escape' });
    });
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(trigger());
  });

  it('outside press closes; closeOnInteractOutside false keeps it', async () => {
    const onOpenChange = rs.fn();
    const { unmount } = render(<Fixture onOpenChange={onOpenChange} />);
    await click(trigger());
    await pressOutside(document.body);
    expect(menu()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    expect(document.activeElement).toBe(trigger());
    unmount();
    render(<Fixture closeOnInteractOutside={false} />);
    await click(trigger());
    await pressOutside(document.body);
    expect(menu()).not.toBe(null);
  });

  it("tab='trap' (Ark's, measured): the menu stays open and focus stays on the content", async () => {
    render(<Fixture tab='trap' />);
    await openByKey();
    await keys(document, ['Tab']);
    expect(menu()).not.toBe(null);
    expect(document.activeElement).toBe(menu());
    await keys(document, ['Shift+Tab']);
    expect(document.activeElement).toBe(menu());
  });

  it("tab='trap': Tab moves between tabbables in the content, prevented at the edges (measured)", async () => {
    render(
      <Fixture
        tab='trap'
        body={
          <>
            <input aria-label='One' />
            <input aria-label='Two' />
          </>
        }
      />,
    );
    await openByKey();
    const [one, two] = screen.getAllByRole('textbox');
    act(() => defined(one, 'the first textbox').focus());
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(two);
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(two);
    await keys(document, ['Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(one);
    expect(menu()).not.toBe(null);
  });

  it('opening focuses the first tabbable in the content, as Zag `focusMenu` (measured: a search input)', async () => {
    render(<Fixture body={<input aria-label='Filter' />} />);
    await openByKey();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    expect(highlighted()).toBe('Settings');
    await keys(document, ['Escape']);
    await click(trigger());
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });

  it('an input in the content keeps Space, arrows across, Home, End and letters; ArrowUp/Down still move', async () => {
    render(<Fixture body={<input aria-label='Filter' />} />);
    await openByKey();
    const input = screen.getByRole<HTMLInputElement>('textbox');
    act(() => input.focus());
    await keys(document, ['s', 'Space', 'u']);
    expect(input.value).toBe('s u');
    expect(highlighted()).toBe('Settings');
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(highlighted()).toBe('Settings');
    await keys(document, ['ArrowDown']);
    expect(highlighted()).toBe('GitHub');
    expect(document.activeElement).toBe(input);
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Settings');
  });

  it('details.cancel() keeps it closed', async () => {
    render(<Fixture onOpenChange={(_open, details) => details.cancel()} />);
    await click(trigger());
    expect(menu()).toBe(null);
    await openByKey();
    expect(menu()).toBe(null);
  });

  it('controlled: a keyboard open the parent ignored leaves no highlight for a later click open', async () => {
    const { rerender } = render(<Fixture open={false} />);
    await openByKey();
    expect(menu()).toBe(null);
    await click(trigger());
    rerender(<Fixture open />);
    await act(settle);
    expect(menu()).not.toBe(null);
    expect(highlighted()).toBe(undefined);
  });

  it('controlled open', async () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Fixture open={false} onOpenChange={onOpenChange} />);
    await click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(menu()).toBe(null);
    rerender(<Fixture open onOpenChange={onOpenChange} />);
    await act(settle);
    expect(menu()).not.toBe(null);
  });

  it('content absent before first open, stays until the exit animation ends, then unmounts', async () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=menu][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    expect(menu()).toBe(null);
    await click(trigger());
    await keys(document, ['Escape']);
    const content = openMenu();
    expect(content).toHaveAttribute('data-state', 'closed');
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    expect(topLayer()).toBe(undefined);
    fireEvent.animationEnd(content);
    expect(menu()).toBe(null);
    expect(trigger()).not.toHaveAttribute('aria-controls');
  });

  it('unmount while open removes the layer', async () => {
    const { unmount } = render(<Fixture />);
    await click(trigger());
    expect(topLayer()).not.toBe(undefined);
    unmount();
    expect(topLayer()).toBe(undefined);
  });

  it('disabled item: skipped by arrows, click and Enter do not select', async () => {
    const onSelect = rs.fn();
    const { rerender } = render(<Fixture onSelect={onSelect} />);
    await openByKey('ArrowUp');
    await keys(document, ['ArrowUp']);
    expect(highlighted()).toBe('Support');
    await click(item('API'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu()).not.toBe(null);
    // A disabled item highlighted from outside still does not select on Enter.
    rerender(<Fixture onSelect={onSelect} highlightedValue='api' />);
    await keys(document, ['Enter']);
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu()).not.toBe(null);
  });

  it('a Tooltip primitive inside an item nests: Escape closes the tooltip first', async () => {
    render(
      <StrictMode>
        <Fixture
          body={
            <Item value='copy'>
              <Tooltip.Root openDelay={0}>
                <Tooltip.Trigger>Copy</Tooltip.Trigger>
                <Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Content>Copies the link</Tooltip.Content>
                  </Tooltip.Positioner>
                </Portal>
              </Tooltip.Root>
            </Item>
          }
        />
      </StrictMode>,
    );
    await click(trigger());
    fireEvent.pointerMove(screen.getByRole('button', { name: 'Copy' }), mouse);
    await act(settle);
    expect(screen.queryByRole('tooltip')).not.toBe(null);
    expect(topLayer()?.preset).toBe('tooltip');
    await keys(document, ['Escape']);
    expect(screen.queryByRole('tooltip')).toBe(null);
    expect(menu()).not.toBe(null);
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
  });

  it('positions against the trigger, or against anchorPoint when given', async () => {
    const { unmount } = render(<Fixture positioning={{ placement: 'bottom-start' }} />);
    await click(trigger());
    await act(settle);
    expect(openMenu().parentElement).toHaveAttribute('data-side', 'bottom');
    unmount();
    stubViewport();
    try {
      render(<Fixture anchorPoint={{ x: 430, y: 364 }} />);
      await click(trigger());
      await act(settle);
      const positioner = positionerOf(openMenu());
      expect(positioner.style.getPropertyValue('--x')).toBe('430px');
      // The gutter (default 8) applies at a point too, as Ark (Task 8 probe: with gutter 4 the
      // content top is the pointer's y + 4, and y - height - 4 when it flips up).
      expect(positioner.style.getPropertyValue('--y')).toBe('372px');
    } finally {
      unstubViewport();
    }
    // Opened at a point, Escape gives no focus back to the trigger, as Zag (`focusTrigger`).
    await act(() => keys(document, ['Escape']));
    expect(menu()).toBe(null);
    expect(document.activeElement).not.toBe(trigger());
  });

  it('positions against a virtual anchor rect instead of the trigger (Zag getAnchorRect)', async () => {
    stubViewport();
    try {
      const rect = { x: 200, y: 100, left: 200, top: 100, right: 300, bottom: 120 };
      const anchor = { getBoundingClientRect: () => ({ ...rect, width: 100, height: 20 }) };
      render(<Fixture anchor={anchor} positioning={{ placement: 'bottom-start', gutter: 4 }} />);
      const fromTrigger = rs.spyOn(trigger(), 'getBoundingClientRect');
      await click(trigger());
      await act(settle);
      const positioner = positionerOf(openMenu());
      expect(fromTrigger).not.toHaveBeenCalled();
      expect(positioner.style.getPropertyValue('--x')).toBe('200px');
      expect(positioner.style.getPropertyValue('--y')).toBe('124px');
    } finally {
      unstubViewport();
    }
  });

  it("checkPattern(root, 'menu') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    await openByKey();
    expect(await patternProblems(container, 'menu')).toEqual([]);
  });

  // A 100 px high menu of 30 px items, scrolled by its own scrollTop (R98).
  function stubScroll() {
    const proto = HTMLElement.prototype;
    const saved = {
      scrollHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight'),
      clientHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight'),
      scrollTop: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'),
      rect: proto.getBoundingClientRect,
    };
    const tops = new WeakMap<Element, number>();
    const rect = (top: number, height: number) => new DOMRect(0, top, 200, height);
    Object.defineProperties(proto, {
      scrollHeight: { configurable: true, get: () => 300 },
      clientHeight: { configurable: true, get: () => 100 },
      scrollTop: {
        configurable: true,
        get(this: Element) {
          return tops.get(this) ?? 0;
        },
        set(this: Element, top: number) {
          tops.set(this, top);
        },
      },
    });
    proto.getBoundingClientRect = function (this: HTMLElement) {
      if (this.getAttribute('role') === 'menu') return rect(0, 100);
      const list = this.closest('[role=menu]');
      if (this.getAttribute('role') !== 'menuitem' || !list) return rect(0, 0);
      const index = [...list.querySelectorAll('[role=menuitem]')].indexOf(this);
      return rect(index * 30 - (tops.get(list) ?? 0), 30);
    };
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=menu] { overflow-y: auto; }';
    return () => {
      for (const key of ['scrollHeight', 'clientHeight', 'scrollTop'] as const) {
        Reflect.deleteProperty(proto, key);
        const descriptor = saved[key];
        if (descriptor) Object.defineProperty(Element.prototype, key, descriptor);
      }
      proto.getBoundingClientRect = saved.rect;
    };
  }

  it('ArrowDown to an item below the fold scrolls the content to it', async () => {
    const restore = stubScroll();
    try {
      render(<Fixture />);
      await openByKey();
      expect(highlighted()).toBe('Settings');
      expect(openMenu().scrollTop).toBe(0);
      // Settings, GitHub, Support, then Log out (API is disabled) at 120..150.
      await keys(document, ['ArrowDown', 'ArrowDown', 'ArrowDown']);
      expect(highlighted()).toBe('Log out');
      expect(openMenu().scrollTop).toBe(50);
      await keys(document, ['Home']);
      expect(highlighted()).toBe('Settings');
      expect(openMenu().scrollTop).toBe(0);
    } finally {
      restore();
    }
  });

  it('a pointer highlight does not scroll', async () => {
    const restore = stubScroll();
    try {
      render(<Fixture />);
      await click(trigger());
      pointer('pointermove', item('Log out'));
      await act(settle);
      expect(highlighted()).toBe('Log out');
      expect(openMenu().scrollTop).toBe(0);
    } finally {
      restore();
    }
  });

  it('a controlled highlight the parent accepts scrolls; a pointer one does not', async () => {
    const restore = stubScroll();
    function Controlled() {
      const [value, setValue] = useState<string | null>('settings');
      return <Fixture highlightedValue={value} onHighlightChange={setValue} />;
    }
    try {
      render(<Controlled />);
      await click(trigger());
      await keys(document, ['End']);
      expect(highlighted()).toBe('Log out');
      expect(openMenu().scrollTop).toBe(50);
      openMenu().scrollTop = 0;
      pointer('pointermove', item('Settings'));
      await act(settle);
      pointer('pointermove', item('Log out'));
      await act(settle);
      expect(highlighted()).toBe('Log out');
      expect(openMenu().scrollTop).toBe(0);
    } finally {
      restore();
    }
  });

  it('a canceled controlled highlight does not scroll', async () => {
    const restore = stubScroll();
    try {
      const onHighlightChange = rs.fn((_: string | null, details: { cancel(): void }) =>
        details.cancel(),
      );
      render(<Fixture highlightedValue='support' onHighlightChange={onHighlightChange} />);
      await click(trigger());
      await keys(document, ['End']);
      expect(onHighlightChange).toHaveBeenCalledWith('logout', expect.anything());
      expect(highlighted()).toBe('Support');
      expect(openMenu().scrollTop).toBe(0);
    } finally {
      restore();
    }
  });
});

type OptionsProps = ComponentProps<typeof Root> & {
  checkboxProps?: Partial<ComponentProps<typeof CheckboxItem>>;
  radioProps?: Partial<ComponentProps<typeof RadioItem>>;
  groupProps?: Partial<ComponentProps<typeof RadioItemGroup>>;
};

// The DS `WithCheckboxItems` and `WithRadioGroup` stories' shapes, in one menu.
function Options({ checkboxProps, radioProps, groupProps, ...props }: OptionsProps) {
  return (
    <Root data-testid='menu' {...props}>
      <Trigger>Actions</Trigger>
      <Portal>
        <Positioner>
          <Content>
            <CheckboxItem value='grid' {...checkboxProps}>
              Show grid
              <ItemIndicator>✓</ItemIndicator>
            </CheckboxItem>
            <Separator />
            <RadioItemGroup defaultValue='asc' {...groupProps}>
              <ItemGroupLabel>Sort</ItemGroupLabel>
              <RadioItem value='asc'>
                Ascending
                <ItemIndicator>✓</ItemIndicator>
              </RadioItem>
              <RadioItem value='desc' {...radioProps}>
                Descending
                <ItemIndicator>✓</ItemIndicator>
              </RadioItem>
            </RadioItemGroup>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const checkbox = () => screen.getByRole('menuitemcheckbox', { name: /^Show grid/ });
const radio = (name: string) => screen.getByRole('menuitemradio', { name: new RegExp(`^${name}`) });

// The DS `Context` story's shape: an area to right-click, over the Basic items.
function Context(props: ComponentProps<typeof Root>) {
  return (
    <Root data-testid='menu' positioning={{ placement: 'bottom-start', gutter: 4 }} {...props}>
      <ContextTrigger>Right click here</ContextTrigger>
      <Portal>
        <Positioner>
          <Content>
            <Item value='settings'>Settings</Item>
            <Item value='github'>GitHub</Item>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const area = () => screen.getByText('Right click here');
const position = () => {
  const style = positionerOf(openMenu()).style;
  return [style.getPropertyValue('--x'), style.getPropertyValue('--y')];
};
// A right press as a browser sends it: pointerdown (button 2), then contextmenu.
async function rightPress(target: Element, x: number, y: number) {
  const init = { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: y, ...mouse };
  target.dispatchEvent(new PointerEvent('pointerdown', init));
  const proceeds = fireEvent.contextMenu(target, { button: 2, clientX: x, clientY: y });
  await act(settle);
  return proceeds;
}
// A real touch is primary, with a button and an id (bindHold reads them).
const touch = (x = 100, y = 200) => ({
  pointerType: 'touch',
  pointerId: 1,
  isPrimary: true,
  button: 0,
  clientX: x,
  clientY: y,
});

describe('menu checkbox and radio items', () => {
  it('checkbox toggles on click, Enter and Space, and keeps the menu open (measured)', async () => {
    const onCheckedChange = rs.fn();
    render(<Options checkboxProps={{ onCheckedChange }} />);
    await click(trigger());
    expect(checkbox()).toHaveAttribute('aria-checked', 'false');
    expect(checkbox()).toHaveAttribute('data-state', 'unchecked');
    await click(checkbox());
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(checkbox()).toHaveAttribute('aria-checked', 'true');
    expect(checkbox()).toHaveAttribute('data-state', 'checked');
    expect(menu()).not.toBe(null);
    await click(trigger());
    await openByKey();
    // The uncontrolled value outlives the content, which unmounted on close.
    expect(checkbox()).toHaveAttribute('aria-checked', 'true');
    expect(highlighted()).toBe('Show grid✓');
    await keys(document, ['Enter']);
    expect(checkbox()).toHaveAttribute('aria-checked', 'false');
    await keys(document, ['Space']);
    expect(checkbox()).toHaveAttribute('aria-checked', 'true');
    expect(menu()).not.toBe(null);
  });

  for (const key of ['Enter', 'Space']) {
    it(`${key} on a checkbox or radio item clicks it: onClick and document capture fire once`, async () => {
      const onCheckbox = rs.fn();
      const onRadio = rs.fn();
      const onCheckedChange = rs.fn();
      const onValueChange = rs.fn();
      const targets: string[] = [];
      const capture = (event: Event) =>
        targets.push(ofType(event.target, Node, 'target').textContent ?? '');
      document.addEventListener('click', capture, true);
      try {
        render(
          <Options
            checkboxProps={{ onClick: onCheckbox, onCheckedChange }}
            radioProps={{ onClick: onRadio }}
            groupProps={{ onValueChange }}
          />,
        );
        await openByKey();
        await keys(document, [key]);
        await keys(document, ['End', key]);
      } finally {
        document.removeEventListener('click', capture, true);
      }
      expect(onCheckbox).toHaveBeenCalledTimes(1);
      expect(onRadio).toHaveBeenCalledTimes(1);
      expect(onCheckedChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(targets).toEqual(['Show grid✓', 'Descending✓']);
      expect(checkbox()).toHaveAttribute('aria-checked', 'true');
      expect(radio('Descending')).toHaveAttribute('aria-checked', 'true');
    });
  }

  it('closeOnSelect on a checkbox item closes the menu after toggling', async () => {
    render(<Options checkboxProps={{ closeOnSelect: true }} />);
    await click(trigger());
    await click(checkbox());
    expect(menu()).toBe(null);
    await click(trigger());
    expect(checkbox()).toHaveAttribute('aria-checked', 'true');
  });

  it('onCheckedChange gets its own item-press details: cancel() there keeps closeOnSelect closing', async () => {
    const onSelect = rs.fn();
    const onCheckedChange = rs.fn((_checked: boolean, details: ChangeDetails<'item-press'>) =>
      details.cancel(),
    );
    render(<Options checkboxProps={{ closeOnSelect: true, onCheckedChange, onSelect }} />);
    await click(trigger());
    const target = checkbox();
    let pressed: Event | undefined;
    const seen = (event: Event) => {
      pressed = event;
    };
    target.addEventListener('click', seen);
    await click(target);
    target.removeEventListener('click', seen);
    const details = onCheckedChange.mock.lastCall?.[1];
    expect(details).toMatchObject({ reason: 'item-press', canceled: true });
    expect(details?.event).toBe(pressed);
    // Its own object: the item's onSelect details are another, and the menu still closes.
    expect(onSelect.mock.lastCall?.[0]).not.toBe(details);
    expect(menu()).toBe(null);
  });

  it('controlled checked', async () => {
    const onCheckedChange = rs.fn();
    const { rerender } = render(<Options checkboxProps={{ checked: false, onCheckedChange }} />);
    await click(trigger());
    await click(checkbox());
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(checkbox()).toHaveAttribute('aria-checked', 'false');
    rerender(<Options checkboxProps={{ checked: true, onCheckedChange }} />);
    expect(checkbox()).toHaveAttribute('aria-checked', 'true');
  });

  it('radio selects one value in its group and keeps the menu open (measured)', async () => {
    const onValueChange = rs.fn();
    render(<Options groupProps={{ onValueChange }} />);
    await click(trigger());
    const group = screen.getByRole('group');
    expect(group).toHaveAccessibleName('Sort');
    expect(radio('Ascending')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Descending')).toHaveAttribute('aria-checked', 'false');
    await click(radio('Descending'));
    expect(onValueChange).toHaveBeenCalledWith(
      'desc',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(radio('Descending')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Descending')).toHaveAttribute('data-state', 'checked');
    expect(radio('Ascending')).toHaveAttribute('aria-checked', 'false');
    expect(menu()).not.toBe(null);
    // Choosing the checked one again changes nothing.
    await click(radio('Descending'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await click(trigger());
    expect(menu()).toBe(null);
    await click(trigger());
    expect(radio('Descending')).toHaveAttribute('aria-checked', 'true');
  });

  it('uncontrolled radio: details.cancel() keeps the old value', async () => {
    const onValueChange = rs.fn((_value: string, details: { cancel(): void }) => details.cancel());
    render(<Options groupProps={{ onValueChange }} />);
    await click(trigger());
    await click(radio('Descending'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(radio('Ascending')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Descending')).toHaveAttribute('aria-checked', 'false');
  });

  it('controlled radio value', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(<Options groupProps={{ value: 'asc', onValueChange }} />);
    await click(trigger());
    await click(radio('Descending'));
    expect(onValueChange).toHaveBeenCalledWith('desc', expect.anything());
    expect(radio('Ascending')).toHaveAttribute('aria-checked', 'true');
    rerender(<Options groupProps={{ value: 'desc', onValueChange }} />);
    expect(radio('Descending')).toHaveAttribute('aria-checked', 'true');
  });

  it('ItemIndicator shows only when its item is checked', async () => {
    render(<Options />);
    await click(trigger());
    const indicator = (item: Element) =>
      query(item, '[data-slot="menu-item-indicator"]', HTMLElement);
    expect(indicator(checkbox())).toHaveAttribute('hidden');
    expect(indicator(checkbox())).toHaveAttribute('data-state', 'unchecked');
    expect(indicator(radio('Ascending'))).not.toHaveAttribute('hidden');
    expect(indicator(radio('Descending'))).toHaveAttribute('hidden');
    await click(checkbox());
    expect(indicator(checkbox())).not.toHaveAttribute('hidden');
    expect(indicator(checkbox())).toHaveAttribute('data-state', 'checked');
    expect(indicator(checkbox())).toHaveAttribute('data-testid', 'menu--item-indicator');
  });

  it("ItemIndicator carries its item's data-highlighted and data-disabled, as Zag's", async () => {
    render(<Options checkboxProps={{ disabled: true }} />);
    await openByKey();
    const indicator = (item: Element) =>
      query(item, '[data-slot="menu-item-indicator"]', HTMLElement);
    expect(indicator(checkbox())).toHaveAttribute('data-disabled');
    expect(indicator(radio('Ascending'))).not.toHaveAttribute('data-disabled');
    // The disabled checkbox is skipped, so the first radio is highlighted.
    expect(indicator(radio('Ascending'))).toHaveAttribute('data-highlighted');
    expect(indicator(radio('Descending'))).not.toHaveAttribute('data-highlighted');
    await keys(document, ['ArrowDown']);
    expect(indicator(radio('Ascending'))).not.toHaveAttribute('data-highlighted');
    expect(indicator(radio('Descending'))).toHaveAttribute('data-highlighted');
  });

  it("checkPattern(root, 'menu') on checkbox and radio items gives 0 problems", async () => {
    const { container } = render(<Options />);
    await openByKey();
    expect(await patternProblems(container, 'menu')).toEqual([]);
  });
});

// A viewport, so the content does not flip up (jsdom's is 0 high).
function stubViewport() {
  const root = document.documentElement;
  Object.defineProperty(root, 'clientWidth', { value: 1024, configurable: true });
  Object.defineProperty(root, 'clientHeight', { value: 768, configurable: true });
}
function unstubViewport() {
  Reflect.deleteProperty(document.documentElement, 'clientWidth');
  Reflect.deleteProperty(document.documentElement, 'clientHeight');
}

describe('menu context trigger', () => {
  beforeEach(stubViewport);
  afterEach(unstubViewport);

  it('contextmenu opens at the pointer and prevents default', async () => {
    const onOpenChange = rs.fn();
    render(<Context onOpenChange={onOpenChange} />);
    expect(area()).not.toHaveAttribute('aria-haspopup');
    expect(area()).not.toHaveAttribute('aria-expanded');
    expect(area()).toHaveAttribute('data-state', 'closed');
    expect(fireEvent.contextMenu(area(), { clientX: 430, clientY: 364 })).toBe(false);
    await act(settle);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    // Measured: the corner at the pointer plus the gutter (4) below it, as Ark; no highlight,
    // focus on the content.
    expect(position()).toEqual(['430px', '368px']);
    expect(highlighted()).toBe(undefined);
    expect(document.activeElement).toBe(menu());
    expect(menu()).toHaveAttribute('aria-labelledby', area().id);
    expect(area()).toHaveAttribute('data-state', 'open');
    expect(area()).not.toHaveAttribute('aria-expanded');
    // Measured: Escape leaves focus on the body, since the area takes none.
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(document.body);
  });

  it('a second contextmenu while open leaves it in place (measured); a left press closes it', async () => {
    render(<Context />);
    expect(await rightPress(area(), 430, 364)).toBe(false);
    expect(position()).toEqual(['430px', '368px']);
    expect(await rightPress(area(), 200, 100)).toBe(false);
    expect(menu()).not.toBe(null);
    expect(position()).toEqual(['430px', '368px']);
    await pressOutside(area());
    expect(menu()).toBe(null);
    await rightPress(area(), 200, 100);
    expect(position()).toEqual(['200px', '104px']);
  });

  it("opens with its corner at the pointer when no placement is given, as Zag's bottom-start", async () => {
    render(
      <Root>
        <ContextTrigger>Right click here</ContextTrigger>
        <Positioner>
          <Content>
            <Item value='copy'>Copy</Item>
          </Content>
        </Positioner>
      </Root>,
    );
    await rightPress(area(), 430, 364);
    expect(openMenu().parentElement).toHaveAttribute('data-placement', 'bottom-start');
  });

  it('Shift+F10 and the ContextMenu key open it at the area with the first item highlighted', async () => {
    for (const key of ['Shift+F10', 'ContextMenu']) {
      const onOpenChange = rs.fn();
      const { unmount } = render(<Context onOpenChange={onOpenChange} />);
      area().tabIndex = 0;
      area().getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 100, y: 150, width: 300, height: 50 });
      area().focus();
      await keys(document, [key]);
      await act(settle);
      expect(onOpenChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ reason: 'trigger-press' }),
      );
      // Under the area's start corner, plus the gutter (4).
      expect(position()).toEqual(['100px', '204px']);
      expect(highlighted()).toBe('Settings');
      expect(document.activeElement).toBe(menu());
      unmount();
    }
  });

  it('a close gives focus to finalFocus when given', async () => {
    render(<Context finalFocus={() => area()} />);
    area().tabIndex = 0;
    await rightPress(area(), 430, 364);
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(area());
  });

  it('touch long-press opens after the measured 700 ms; a short tap or a move does not', async () => {
    const onOpenChange = rs.fn();
    render(<Context onOpenChange={onOpenChange} />);
    fakeTimers();
    fireEvent.pointerDown(area(), touch());
    wait(300);
    fireEvent.pointerUp(area(), touch());
    wait(1000);
    fireEvent.pointerDown(area(), touch());
    wait(300);
    fireEvent.pointerMove(area(), touch(102, 201));
    wait(1000);
    // A mouse press never starts one.
    fireEvent.pointerDown(area(), { ...mouse, clientX: 100, clientY: 200 });
    wait(1000);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(area(), touch(120, 240));
    wait(699);
    expect(menu()).toBe(null);
    wait(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(menu()).not.toBe(null);
    rs.useRealTimers();
    await act(settle);
    expect(position()).toEqual(['120px', '244px']);
  });
});

type NestedProps = ComponentProps<typeof Root> & {
  shareProps?: Partial<ComponentProps<typeof Root>>;
};

// The DS DropdownMenu `Nested` shape: New Tab, a Share submenu (Email, Messages and a More
// submenu), New Team, and an Invite submenu.
function Nested({ shareProps, ...props }: NestedProps) {
  return (
    <>
      <button type='button'>outside</button>
      <Root data-testid='menu' {...props}>
        <Trigger>Actions</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Item value='new-tab'>New Tab</Item>
              <Root data-testid='share' {...shareProps}>
                <TriggerItem>Share</TriggerItem>
                <Portal>
                  <Positioner>
                    <Content>
                      <Item value='email'>Email</Item>
                      <Item value='messages'>Messages</Item>
                      <Root data-testid='more'>
                        <TriggerItem>More</TriggerItem>
                        <Portal>
                          <Positioner>
                            <Content>
                              <Item value='link'>Copy link</Item>
                            </Content>
                          </Positioner>
                        </Portal>
                      </Root>
                    </Content>
                  </Positioner>
                </Portal>
              </Root>
              <Item value='new-team'>New Team</Item>
              <Root data-testid='invite'>
                <TriggerItem>Invite</TriggerItem>
                <Portal>
                  <Positioner>
                    <Content>
                      <Item value='slack'>Slack</Item>
                    </Content>
                  </Positioner>
                </Portal>
              </Root>
            </Content>
          </Positioner>
        </Portal>
      </Root>
    </>
  );
}

const level = (testId: string) => screen.queryByTestId(`${testId}--content`);
// That level's open content, or a thrown error.
const openLevel = (testId: string) => screen.getByTestId(`${testId}--content`);
const highlightedIn = (testId: string) => {
  const id = level(testId)?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : undefined;
};
// A frame for the focus and highlight that an open or close schedules; rAF is not faked.
const frame = () => act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
const at = (x: number, y: number) => ({ ...mouse, clientX: x, clientY: y });
// Share is the item at 0..200 x 30..60; its submenu sits to the right at 200..400 x 20..220.
const stubRect = (el: Element, left: number, top: number, right: number, bottom: number) => {
  el.getBoundingClientRect = () => new DOMRect(left, top, right - left, bottom - top);
};
// Opens the root by click, then Share by hovering it for the measured 200 ms (fake timers on).
async function hoverOpenShare(onShareChange = rs.fn()) {
  render(<Nested shareProps={{ onOpenChange: onShareChange }} />);
  await click(trigger());
  fakeTimers();
  fireEvent.pointerMove(item('Share'), at(100, 45));
  wait(200);
  await frame();
  stubRect(openLevel('share'), 200, 20, 400, 220);
  return onShareChange;
}

describe('menu submenus', () => {
  it('hover on trigger item opens after the delay', async () => {
    const onShareChange = rs.fn();
    render(<Nested shareProps={{ onOpenChange: onShareChange }} />);
    await click(trigger());
    const share = item('Share');
    expect(share).toHaveAttribute('aria-haspopup', 'menu');
    expect(share).toHaveAttribute('aria-expanded', 'false');
    expect(share).not.toHaveAttribute('aria-controls');
    expect(share).toHaveAttribute('data-state', 'closed');
    fakeTimers();
    fireEvent.pointerMove(share, at(100, 45));
    expect(highlightedIn('menu')).toBe('Share');
    expect(share).toHaveAttribute('data-highlighted');
    wait(199);
    expect(level('share')).toBe(null);
    wait(1);
    expect(onShareChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    await frame();
    // Measured: no highlight inside, focus on the submenu, the trigger item keeps its highlight.
    expect(level('share')).not.toBe(null);
    expect(highlightedIn('share')).toBe(undefined);
    expect(document.activeElement).toBe(level('share'));
    expect(share).toHaveAttribute('aria-expanded', 'true');
    expect(share).toHaveAttribute('aria-controls', openLevel('share').id);
    expect(share).toHaveAttribute('data-state', 'open');
    expect(level('share')).toHaveAttribute('aria-labelledby', share.id);
    expect(highlightedIn('menu')).toBe('Share');
  });

  it('leaving closes after the close delay', async () => {
    const onShareChange = await hoverOpenShare();
    fireEvent.pointerLeave(item('Share'), at(150, 100));
    wait(99);
    expect(level('share')).not.toBe(null);
    wait(1);
    expect(onShareChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    await frame();
    expect(level('share')).toBe(null);
    expect(level('menu')).not.toBe(null);
    expect(document.activeElement).toBe(level('menu'));
  });

  it('ArrowRight opens and highlights first; ArrowLeft closes and re-highlights trigger item', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown']);
    expect(highlightedIn('menu')).toBe('Share');
    for (const key of ['ArrowRight', 'Enter', 'Space']) {
      await keys(document, [key]);
      expect(highlightedIn('share')).toBe('Email');
      expect(document.activeElement).toBe(level('share'));
      expect(highlightedIn('menu')).toBe('Share');
      await keys(document, ['ArrowLeft']);
      expect(level('share')).toBe(null);
      expect(document.activeElement).toBe(level('menu'));
      expect(highlightedIn('menu')).toBe('Share');
    }
  });

  it('Escape closes one level at a time', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight', 'End', 'ArrowRight']);
    expect(highlightedIn('more')).toBe('Copy link');
    await keys(document, ['Escape']);
    expect(level('more')).toBe(null);
    expect(document.activeElement).toBe(level('share'));
    expect(highlightedIn('share')).toBe('More');
    await keys(document, ['Escape']);
    expect(level('share')).toBe(null);
    expect(document.activeElement).toBe(level('menu'));
    expect(highlightedIn('menu')).toBe('Share');
    await keys(document, ['Escape']);
    expect(level('menu')).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('safe area: crossing a sibling on the way keeps the submenu', async () => {
    await hoverOpenShare();
    // Diagonally down and right from Share, over New Team, into the submenu within 100 ms.
    fireEvent.pointerLeave(item('Share'), at(190, 45));
    wait(30);
    fireEvent.pointerMove(item('New Team'), at(194, 70));
    wait(30);
    fireEvent.pointerMove(item('New Team'), at(197, 80));
    expect(highlightedIn('menu')).toBe('Share');
    expect(item('New Team')).not.toHaveAttribute('data-highlighted');
    wait(30);
    fireEvent.pointerEnter(openLevel('share'), at(205, 85));
    wait(500);
    expect(level('share')).not.toBe(null);
    expect(highlightedIn('menu')).toBe('Share');
  });

  it('resting on the sibling switches after the rest timeout', async () => {
    const onShareChange = await hoverOpenShare();
    fireEvent.pointerLeave(item('Share'), at(190, 45));
    fireEvent.pointerMove(item('New Team'), at(194, 70));
    wait(99);
    expect(level('share')).not.toBe(null);
    expect(highlightedIn('menu')).toBe('Share');
    wait(1);
    expect(onShareChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(highlightedIn('menu')).toBe('New Team');
    await frame();
    expect(level('share')).toBe(null);
    expect(document.activeElement).toBe(level('menu'));
  });

  it('a move outside the safe area switches at once (as Zag `trackPointerMove`)', async () => {
    const onShareChange = await hoverOpenShare();
    // Straight down onto New Team: away from the submenu, so outside the area.
    fireEvent.pointerLeave(item('Share'), at(100, 59));
    fireEvent.pointerMove(item('New Team'), at(100, 70));
    expect(onShareChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'submenu-switch' }),
    );
    expect(highlightedIn('menu')).toBe('New Team');
  });

  it('a keyboard reopen after a trigger-hover close drops the old safe area', async () => {
    const onShareChange = await hoverOpenShare();
    fireEvent.pointerLeave(item('Share'), at(190, 45));
    wait(100);
    await frame();
    expect(level('share')).toBe(null);
    expect(highlightedIn('menu')).toBe('Share');
    fireEvent.keyDown(openLevel('menu'), { key: 'ArrowRight' });
    await frame();
    expect(level('share')).not.toBe(null);
    // Inside the old area, but nothing holds it now: the move switches at once.
    fireEvent.pointerMove(item('New Team'), at(194, 70));
    expect(onShareChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'submenu-switch' }),
    );
    expect(highlightedIn('menu')).toBe('New Team');
  });

  it('closing the root with an open submenu sends the submenu one parent-close', async () => {
    const onShareChange = await hoverOpenShare();
    rs.useRealTimers();
    onShareChange.mockClear();
    await click(trigger());
    expect(onShareChange).toHaveBeenCalledTimes(1);
    expect(onShareChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
    expect(topLayer()).toBe(undefined);
  });

  it("opening one submenu closes a sibling's (submenu-switch)", async () => {
    const onShareChange = await hoverOpenShare();
    fireEvent.pointerLeave(item('Share'), at(100, 59));
    fireEvent.pointerMove(item('Invite'), at(100, 100));
    expect(onShareChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'submenu-switch' }),
    );
    wait(200);
    await frame();
    expect(level('share')).toBe(null);
    expect(level('invite')).not.toBe(null);
    expect(document.activeElement).toBe(level('invite'));
  });

  it('select in a nested submenu closes the chain, focus on root trigger, topLayer() undefined', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight', 'End', 'ArrowRight']);
    expect(topLayer()).not.toBe(undefined);
    await keys(document, ['Enter']);
    expect(level('more')).toBe(null);
    expect(level('share')).toBe(null);
    expect(level('menu')).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(topLayer()).toBe(undefined);
  });

  it('a click in a submenu closes the chain too', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight']);
    await click(item('Messages'));
    expect(level('share')).toBe(null);
    expect(level('menu')).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(topLayer()).toBe(undefined);
  });

  it('unmount with an open submenu removes every layer', async () => {
    const { unmount } = render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight', 'End', 'ArrowRight']);
    expect(level('more')).not.toBe(null);
    unmount();
    expect(topLayer()).toBe(undefined);
  });

  it('outside press closes the chain', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight']);
    await pressOutside(screen.getByRole('button', { name: 'outside' }));
    expect(level('share')).toBe(null);
    expect(level('menu')).toBe(null);
    expect(topLayer()).toBe(undefined);
  });

  it('press inside a submenu keeps the parent open', async () => {
    render(<Nested />);
    await openByKey();
    const rootLayer = defined(topLayer(), 'the root layer');
    await keys(document, ['ArrowDown', 'ArrowRight']);
    // The submenu's layer is the root's logical child, wherever it portals.
    expect(rootLayer.contains(item('Email'))).toBe(true);
    pointer('pointerdown', item('Email'));
    pointer('pointerup', item('Email'));
    await act(settle);
    expect(level('share')).not.toBe(null);
    expect(level('menu')).not.toBe(null);
    // So does a press on the trigger item, which opened it.
    pointer('pointerdown', item('Share'));
    pointer('pointerup', item('Share'));
    await act(settle);
    expect(level('share')).not.toBe(null);
  });

  it('a submenu opens right-start with no gutter, whatever positioning says, as Zag', async () => {
    // A viewport for flip to measure; jsdom's is 0 wide.
    stubViewport();
    try {
      const positioning = {
        placement: 'right-start',
        gutter: 4,
        offset: { crossAxis: -9 },
      } as const;
      const { unmount } = render(<Nested shareProps={{ positioning }} />);
      await openByKey();
      stubRect(item('Share'), 0, 30, 200, 60);
      await keys(document, ['ArrowDown', 'ArrowRight']);
      await act(settle);
      const positioner = positionerOf(openLevel('share'));
      expect(positioner).toHaveAttribute('data-side', 'right');
      expect(positioner).toHaveAttribute('data-align', 'start');
      // Zag's `setSubmenuPlacement` sets gutter 0, so the submenu touches the item: 200, not 204.
      // (`crossAxis` is not checked: jsdom gives the content no height, so `limitShift` pins it
      // to the item's top.)
      expect(positioner.style.getPropertyValue('--x')).toBe('200px');
      unmount();
      // A placement given for a submenu is overridden too.
      const other = render(<Nested shareProps={{ positioning: { placement: 'bottom' } }} />);
      await openByKey();
      stubRect(item('Share'), 0, 30, 200, 60);
      await keys(document, ['ArrowDown', 'ArrowRight']);
      await act(settle);
      expect(openLevel('share').parentElement).toHaveAttribute('data-side', 'right');
      other.unmount();
      // With no positioning, a submenu still opens to the right of its item, as in Zag.
      render(<Nested />);
      await openByKey();
      stubRect(item('Share'), 0, 30, 200, 60);
      await keys(document, ['ArrowDown', 'ArrowRight']);
      await act(settle);
      expect(openLevel('share').parentElement).toHaveAttribute('data-side', 'right');
    } finally {
      unstubViewport();
    }
  });

  it('right to left: the portal reads rtl, ArrowLeft opens left-start, ArrowRight closes (Zag)', async () => {
    stubViewport();
    try {
      render(
        <div dir='rtl'>
          <Nested />
        </div>,
      );
      await openByKey();
      // The portal leaves the rtl subtree; the positioner brings the direction along.
      expect(openLevel('menu').parentElement).toHaveAttribute('dir', 'rtl');
      stubRect(item('Share'), 200, 30, 400, 60);
      await keys(document, ['ArrowDown', 'ArrowRight']);
      expect(level('share')).toBe(null);
      await keys(document, ['ArrowLeft']);
      await act(settle);
      expect(highlightedIn('share')).toBe('Email');
      const positioner = positionerOf(openLevel('share'));
      expect(positioner).toHaveAttribute('dir', 'rtl');
      expect(positioner).toHaveAttribute('data-side', 'left');
      await keys(document, ['ArrowLeft']);
      expect(level('share')).not.toBe(null);
      await keys(document, ['ArrowRight']);
      expect(level('share')).toBe(null);
      expect(highlightedIn('menu')).toBe('Share');
    } finally {
      unstubViewport();
    }
  });

  it('submenu positioner dir follows the trigger on every open', async () => {
    // An exit animation keeps the positioners in the page between opens.
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=menu][data-state="closed"] { animation-name: fade-out; }';
    const { container } = render(
      <div dir='rtl'>
        <Nested />
      </div>,
    );
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowLeft']);
    await act(settle);
    expect(openLevel('share').parentElement).toHaveAttribute('dir', 'rtl');
    await pressOutside(screen.getByRole('button', { name: 'outside' }));
    ofType(container.firstChild, HTMLElement, 'the wrapper').dir = 'ltr';
    await openByKey();
    expect(openLevel('menu').parentElement).toHaveAttribute('dir', 'ltr');
    await keys(document, ['ArrowDown', 'ArrowRight']);
    await act(settle);
    expect(level('share')).toHaveAttribute('data-state', 'open');
    expect(openLevel('share').parentElement).toHaveAttribute('dir', 'ltr');
  });

  it("checkPattern(root, 'menu') with a submenu gives 0 problems", async () => {
    const { container } = render(<Nested />);
    await openByKey();
    expect(await patternProblems(container, 'menu')).toEqual([]);
  });

  it("checkPattern(root, 'menu') right to left gives 0 problems", async () => {
    const { container } = render(
      <div dir='rtl'>
        <Nested />
      </div>,
    );
    await openByKey();
    expect(await patternProblems(container, 'menu')).toEqual([]);
  });
});

describe('MenuHighlightReason', () => {
  it('lists exactly the words its senders send', () => {
    const exact: Equals<
      MenuHighlightReason,
      'item-hover' | 'list-navigation' | 'close' | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });

  it('closing clears the highlight with close (R221)', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture onHighlightChange={onHighlightChange} />);
    await click(trigger());
    fireEvent.pointerMove(item('GitHub'), mouse);
    expect(highlighted()).toBe('GitHub');
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'close' }),
    );
  });
});

describe('MenuReason', () => {
  it('lists exactly the words its senders send', () => {
    const exact: Equals<
      MenuReason,
      | 'trigger-press'
      | 'item-press'
      | 'escape-key'
      | 'back'
      | 'outside-press'
      | 'focus-out'
      | 'trigger-hover'
      | 'submenu-switch'
      | 'parent-close'
      | 'window-blur'
      | 'anchor-hidden'
      | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });
});

// A person's key on the focused element (trusted, so its source is `keyboard`).
function personKey(key: string) {
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    );
  });
}

describe('key source', () => {
  it("Enter on an item reports the person's keyboard, not the click the menu makes for it", async () => {
    const onSelect = rs.fn();
    render(<Fixture onSelect={onSelect} />);
    await openByKey('ArrowDown');
    personKey('Enter');
    await act(settle);
    expect(onSelect).toHaveBeenCalledWith(
      'settings',
      expect.objectContaining({ source: 'keyboard' }),
    );
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 menu fix, titled by its commit subject.
describe('UI SDK 64223f12 menu fixes', () => {
  // 553401b2, from tests/specs/menu.spec.ts. Ours keeps focus on the content and highlights items.
  it('keep focus on the item the pointer reaches right after a press opens a menu', async () => {
    render(<Fixture />);
    fireEvent.click(trigger());
    fireEvent.pointerMove(item('Support'), mouse);
    await act(settle);
    expect(highlighted()).toBe('Support');
  });

  // a07c1cc8, from tests/specs/menu.spec.ts; its focus half is in Popover.test.tsx.
  it.each(['during', 'after'])(
    'ignore setOpen for the state a popup has or is changing to: written back %s',
    async when => {
      const controller = createController<MenuInternals>();
      const onOpenChange = (open: boolean) => {
        if (when === 'during') controller.setOpen(open);
        else queueMicrotask(() => controller.setOpen(open));
      };
      render(<Fixture controller={controller} onOpenChange={onOpenChange} />);
      await openByKey('ArrowUp');
      expect(highlighted()).toBe('Log out');
      await act(async () => {
        controller.setOpen(true);
        await settle();
      });
      expect(highlighted()).toBe('Log out');
    },
  );

  // fac67bf4, from packages/core/test/submenu-escape-hover.test.ts.
  it('keep a submenu closed after escape during the hover delay', async () => {
    const reasons: string[] = [];
    const onShareChange = (open: boolean, details: { reason: string }) => {
      reasons.push(`${open} ${details.reason}`);
    };
    render(<Nested shareProps={{ onOpenChange: onShareChange }} />);
    await click(trigger());
    fakeTimers();
    fireEvent.pointerMove(item('Share'), at(100, 45));
    fireEvent.click(item('Share'));
    await frame();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    wait(400);
    await frame();
    expect(reasons).toEqual(['true trigger-press', 'false escape-key']);
    expect(level('share')).toBe(null);
    expect(level('menu')).not.toBe(null);
  });

  // 358d8456, from tests/specs/menu.enhancements.spec.ts. Our hover open focuses the submenu
  // (measured on the DS); the case also presses Escape with focus left on the parent, as upstream's.
  it('close a hover-opened submenu first on escape', async () => {
    await hoverOpenShare();
    for (const from of [() => openLevel('share'), () => openLevel('menu')]) {
      act(() => from().focus());
      fireEvent.keyDown(from(), { key: 'Escape' });
      await frame();
      expect(level('share')).toBe(null);
      expect(level('menu')).not.toBe(null);
      expect(document.activeElement).toBe(level('menu'));
      fireEvent.pointerMove(item('Share'), at(100, 45));
      wait(200);
      await frame();
      expect(level('share')).not.toBe(null);
    }
    fireEvent.keyDown(openLevel('share'), { key: 'Escape' });
    await frame();
    fireEvent.keyDown(openLevel('menu'), { key: 'Escape' });
    await frame();
    expect(level('menu')).toBe(null);
  });

  // 0da01a3e is a menubar fix (a top-level menu hover opened); we have no menubar (R292). Its
  // nearest case here: pressing the trigger item whose submenu hover opened keeps the submenu, as
  // Zag 1.43.3's open state ignores a trigger item's TRIGGER_CLICK.
  it('keep focus in a hover-opened menu when its trigger is pressed', async () => {
    const onShareChange = await hoverOpenShare();
    onShareChange.mockClear();
    pointer('pointerdown', item('Share'));
    pointer('pointerup', item('Share'));
    fireEvent.click(item('Share'));
    await frame();
    expect(onShareChange).not.toHaveBeenCalled();
    expect(level('share')).not.toBe(null);
    expect(document.activeElement).toBe(level('share'));
  });

  // 145936f7, from packages/core/test/busy-click.test.ts (its menu half; the select half is
  // Task 31's). Our trigger opens on click, as Zag's, and has no press-and-hold to time.
  it('time a trigger press hold by when the input happened', async () => {
    render(<Fixture />);
    const now = performance.now();
    pointer('pointerdown', trigger());
    const spy = rs.spyOn(performance, 'now').mockReturnValue(now + 300);
    pointer('pointerup', trigger());
    fireEvent.click(trigger());
    await act(settle);
    spy.mockRestore();
    expect(menu()).not.toBe(null);
  });

  // f8f33019, from packages/react/test/menu-unnamed-radio.test.tsx. Ours has no `name`; the
  // unnamed group is one without a defaultValue, keyed by a useId the content's remount renews.
  // Upstream's own case (with defaultValue='light') passes: see 'radio selects one value in its
  // group'. Skipped by R288: Ark 5's MenuRadioItemGroup has no uncontrolled value at all (its
  // items read `value` only), so a DS group without `value` checks nothing; keeping the choice
  // would move the lab further from DS.
  it.skip("keep an unnamed menu radio group's choice across closes", async () => {
    render(
      <Fixture
        body={
          <RadioItemGroup>
            <RadioItem value='light'>Light</RadioItem>
            <RadioItem value='dark'>Dark</RadioItem>
          </RadioItemGroup>
        }
      />,
    );
    const dark = () => screen.getByRole('menuitemradio', { name: 'Dark' });
    await click(trigger());
    await click(dark());
    expect(dark()).toHaveAttribute('aria-checked', 'true');
    await click(trigger());
    expect(menu()).toBe(null);
    await click(trigger());
    expect(dark()).toHaveAttribute('aria-checked', 'true');
  });

  // 26a13269, from packages/core/test/menu-lifecycle.test.ts: a stub parent counts its children.
  it('let go of a destroyed submenu in its parent menu', () => {
    // A real menu's api, kept from a part inside it, with `adopt` counting the children.
    const kept: { api?: MenuInternals } = {};
    const ownApi = (_state: unknown, api: MenuInternals) => api;
    function Keep() {
      const api = useMenuState(ownApi);
      useEffect(() => {
        if (api) kept.api = api;
      });
      return null;
    }
    render(
      <Root>
        <Keep />
      </Root>,
    );
    const children = new Set<unknown>();
    const parent: MenuInternals = {
      ...defined(kept.api, 'the parent api'),
      adopt: child => {
        children.add(child);
        return () => {
          children.delete(child);
        };
      },
    };
    for (let round = 0; round < 3; round++) {
      render(<Root parent={parent} />).unmount();
    }
    render(<Root parent={parent} />);
    expect(children.size).toBe(1);
  });
});

// 16bca200, from packages/core/test/submenu-escape-controlled.test.ts: Share is controlled open,
// and its parent ignores the close. The `dismissible: false` case is left out: our menu has none.
describe('UI SDK c0159a7b menu fixes', () => {
  const openTree = async (shareProps: Partial<ComponentProps<typeof Root>> = {}) => {
    const reasons: string[] = [];
    const onOpenChange = (open: boolean, details: { reason: string }) => {
      reasons.push(`${open} ${details.reason}`);
    };
    render(<Nested shareProps={{ open: true, onOpenChange, ...shareProps }} />);
    await click(trigger());
    await frame();
    // The root's open focuses its content, outside Share: the focus-out Share ignores is setup.
    reasons.length = 0;
    return { reasons };
  };
  const pressEscape = async (from: Element) => {
    fireEvent.keyDown(from, { key: 'Escape' });
    await frame();
  };

  it('Escape on a menu whose controlled submenu stays open asks the submenu once, then closes the menu', async () => {
    const { reasons } = await openTree();
    act(() => openLevel('menu').focus());
    await pressEscape(openLevel('menu'));
    expect(reasons).toEqual(['false escape-key']);
    expect(level('menu')).not.toBe(null);
    await pressEscape(openLevel('menu'));
    expect(level('menu')).toBe(null);
  });

  it('Escape inside a controlled submenu that stays open lets the next Escape close the menu', async () => {
    const { reasons } = await openTree();
    act(() => openLevel('share').focus());
    await pressEscape(openLevel('share'));
    expect(reasons).toEqual(['false escape-key']);
    expect(level('menu')).not.toBe(null);
    await pressEscape(defined(document.activeElement, 'the focused element'));
    expect(level('menu')).toBe(null);
  });

  it('Escape with focus back inside a controlled submenu that stays open closes the menu', async () => {
    const { reasons } = await openTree();
    act(() => openLevel('share').focus());
    await pressEscape(openLevel('share'));
    act(() => openLevel('share').focus());
    await pressEscape(openLevel('share'));
    expect(reasons.filter(reason => reason === 'false escape-key')).toEqual(['false escape-key']);
    expect(level('menu')).toBe(null);
  });

  it('Escape on a menu whose submenu cancels its close keeps asking the submenu, and both stay open', async () => {
    const reasons: string[] = [];
    await openTree({
      open: undefined,
      defaultOpen: true,
      onOpenChange: (open, details) => {
        reasons.push(`${open} ${details.reason}`);
        details.cancel();
      },
    });
    reasons.length = 0;
    act(() => openLevel('menu').focus());
    await pressEscape(openLevel('menu'));
    await pressEscape(openLevel('menu'));
    expect(reasons).toEqual(['false escape-key', 'false escape-key']);
    expect(level('share')).not.toBe(null);
    expect(level('menu')).not.toBe(null);
  });

  it('a controlled submenu asked by Escape is asked again once its menu closes and opens', async () => {
    const { reasons } = await openTree();
    act(() => openLevel('menu').focus());
    await pressEscape(openLevel('menu'));
    await click(trigger());
    expect(level('menu')).toBe(null);
    await click(trigger());
    await frame();
    reasons.length = 0;
    act(() => openLevel('menu').focus());
    await pressEscape(openLevel('menu'));
    expect(reasons).toEqual(['false escape-key']);
    expect(level('menu')).not.toBe(null);
  });
});

describe('UI SDK 64223f12 menu context trigger fixes', () => {
  beforeEach(stubViewport);
  afterEach(unstubViewport);

  // 54b7c8d7, from tests/specs/alignment.spec.ts.
  it('open a context menu at the pointer on control-click', async () => {
    render(<Context />);
    fireEvent.contextMenu(area(), { button: 0, ctrlKey: true, clientX: 430, clientY: 364 });
    await act(settle);
    expect(menu()).not.toBe(null);
    expect(position()).toEqual(['430px', '368px']);
  });
});

describe('UI SDK 64223f12 menu trigger element', () => {
  // 2a961bc5, from packages/core/test/menu-trigger-element.test.ts. Skipped by R288: Zag 1.43.3's
  // trigger is `normalize.button({ type: 'button', … })` with no role or tab stop, so a DS
  // trigger rendered as a span has none either.
  it.skip('make a menu trigger rendered as a non-button a button with a tab stop', async () => {
    render(
      <Root>
        <Trigger asChild>
          <span>Plan: Pro</span>
        </Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Item value='upgrade'>Upgrade</Item>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    const span = screen.getByText('Plan: Pro');
    expect(span).toHaveAttribute('role', 'button');
    expect(span).toHaveAttribute('tabindex', '0');
    expect(span).not.toHaveAttribute('type');
    act(() => span.focus());
    await keys(document, ['Enter']);
    expect(menu()).not.toBe(null);
  });
});

describe('menu on the listbox engine', () => {
  // Each Root's api, kept by name from a part inside that Root.
  const apis: Record<string, MenuInternals> = {};
  const ownApi = (_state: unknown, api: MenuInternals) => api;
  function Keep({ name }: { name: string }) {
    const api = useMenuState(ownApi);
    useEffect(() => {
      if (api) apis[name] = api;
    });
    return null;
  }

  it('the highlight targets come from the shared engine', async () => {
    render(
      <Root data-testid='menu'>
        <Keep name='root' />
        <Trigger>Actions</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Item value='new-tab'>New Tab</Item>
              <Root data-testid='share'>
                <Keep name='share' />
                <TriggerItem>Share</TriggerItem>
                <Portal>
                  <Positioner>
                    <Content>
                      <Item value='email'>Email</Item>
                    </Content>
                  </Positioner>
                </Portal>
              </Root>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    const root = apis.root?.listbox;
    const share = apis.share?.listbox;
    expect(root).toBeDefined();
    expect(share).toBeDefined();
    expect(root).not.toBe(share);
    expect(root?.entries().map(entry => entry.label)).toEqual(['New Tab', 'Share']);
    await keys(document, ['ArrowDown', 'ArrowRight']);
    await frame();
    expect(share?.entries().map(entry => entry.key)).toEqual(['email']);
  });

  it('a hidden item is skipped by arrows and typeahead', async () => {
    render(<Fixture />);
    await openByKey();
    item('GitHub').setAttribute('hidden', '');
    fakeTimers();
    press('g');
    expect(highlighted()).toBe('Settings');
    press('ArrowDown');
    expect(highlighted()).toBe('Support');
  });

  it('a second key after 400 ms starts a new search', async () => {
    render(<Fixture logoutProps={{ valueText: 'Exit' }} />);
    await openByKey();
    fakeTimers();
    press('b');
    expect(highlighted()).toBe('Settings');
    wait(400);
    press('e');
    expect(highlighted()).toBe('Log out');
  });

  it('an unmounting highlighted item calls no onHighlightChange and moves no focus', async () => {
    const onHighlightChange = rs.fn();
    const extra = <Item value='extra'>Extra</Item>;
    const view = render(<Fixture body={extra} onHighlightChange={onHighlightChange} />);
    await openByKey();
    await keys(document, ['End']);
    expect(highlighted()).toBe('Extra');
    onHighlightChange.mockClear();
    const focused = document.activeElement;
    view.rerender(<Fixture onHighlightChange={onHighlightChange} />);
    await act(settle);
    expect(onHighlightChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(focused);
    expect(focused).toBe(menu());
  });
});

// UI SDK ae79760a (`tests/specs/menu.spec.ts`, "Android's back gesture"). Ours: the content keeps
// focus and the item is highlighted.
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  beforeEach(() => {
    undo = emulateAndroidBack();
  });
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });
  const back = async (options?: Parameters<typeof pressBack>[0]) => {
    act(() => pressBack(options));
    await act(settle);
    await frame();
  };

  it('Back closes the menu and returns focus to the trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByKey();
    await back();
    expect(menu()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'back' }),
    );
  });

  it('Back closes only the submenu, even when the browser asks the menu beneath to close too', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight']);
    expect(highlightedIn('share')).toBe('Email');
    await back({ watchers: 2 });
    expect(level('share')).toBe(null);
    expect(level('menu')).not.toBe(null);
    expect(document.activeElement).toBe(level('menu'));
    expect(highlightedIn('menu')).toBe('Share');
    await act(() => new Promise(resolve => setTimeout(resolve)));
    expect(openCloseWatchers()).toBe(1);
    await back();
    expect(level('menu')).toBe(null);
  });

  it('Back closes nested submenus one at a time, top first', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight', 'End', 'ArrowRight']);
    expect(highlightedIn('more')).toBe('Copy link');
    await back({ watchers: 3 });
    expect(level('more')).toBe(null);
    expect(level('share')).not.toBe(null);
    await act(() => new Promise(resolve => setTimeout(resolve)));
    expect(openCloseWatchers()).toBe(2);
    await back();
    expect(level('share')).toBe(null);
    expect(level('menu')).not.toBe(null);
  });
});

describe('Menu ItemShortcut', () => {
  afterEach(() => setPlatform('other'));

  it.each([
    ['apple', '⌘P', 'Meta+P'],
    ['other', 'Ctrl+P', 'Control+P'],
  ] as const)(
    'shows the item shortcut for %s, hidden from screen readers',
    async (platform, text, aria) => {
      setPlatform(platform);
      render(
        <Root defaultOpen>
          <Trigger>Actions</Trigger>
          <Positioner>
            <Content>
              <Item value='profile' shortcut='mod+p'>
                Profile
                <ItemShortcut data-testid='keys' />
              </Item>
              <CheckboxItem value='bold' shortcut='mod+b'>
                Bold
                <ItemShortcut>B</ItemShortcut>
              </CheckboxItem>
            </Content>
          </Positioner>
        </Root>,
      );
      await act(settle);
      const keysEl = screen.getByTestId('keys');
      expect(keysEl.tagName).toBe('SPAN');
      expect(keysEl.dataset.slot).toBe('menu-item-shortcut');
      expect(keysEl.getAttribute('aria-hidden')).toBe('true');
      expect(keysEl.textContent?.replace(/[\u2066\u2069]/g, '')).toBe(text);
      expect(item('Profile').getAttribute('aria-keyshortcuts')).toBe(aria);
      expect(screen.getByRole('menuitemcheckbox', { name: 'Bold' }).textContent).toBe('BoldB');
    },
  );
});

describe('UI SDK c6507be6 menu fixes', () => {
  // f128ea6e, as in Popover.test.tsx: a root menu gives focus back in a microtask, so the content
  // holds its exit until then.
  it.each([
    ['controlled', true],
    ['uncontrolled', false],
  ])(
    'closing a %s menu moves focus to the trigger before the content leaves',
    async (_, controlled) => {
      function Controlled() {
        const [open, setOpen] = useState(true);
        return <Fixture open={open} onOpenChange={setOpen} />;
      }
      render(controlled ? <Controlled /> : <Fixture defaultOpen />);
      await act(settle);
      const inside = openMenu();
      act(() => inside.focus());
      expect(document.activeElement).toBe(inside);
      const leftFor: (EventTarget | null)[] = [];
      const onFocusOut = (event: FocusEvent) => leftFor.push(event.relatedTarget);
      document.addEventListener('focusout', onFocusOut);
      const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
      // React's own scheduling renders the close before the focus returns.
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
      try {
        inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 50));
        expect(leftFor).toEqual([trigger()]);
        expect(document.activeElement).toBe(trigger());
        expect(inside.isConnected).toBe(false);
      } finally {
        Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
        document.removeEventListener('focusout', onFocusOut);
      }
    },
  );

  it('closing a submenu moves focus to the parent content before the submenu leaves', async () => {
    render(<Nested />);
    await openByKey();
    await keys(document, ['ArrowDown', 'ArrowRight']);
    const sub = openLevel('share');
    expect(document.activeElement).toBe(sub);
    const leftFor: (EventTarget | null)[] = [];
    const onFocusOut = (event: FocusEvent) => leftFor.push(event.relatedTarget);
    document.addEventListener('focusout', onFocusOut);
    const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    // React's own scheduling renders the close before the frame gives focus back.
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    try {
      sub.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(leftFor).toEqual([level('menu')]);
      expect(document.activeElement).toBe(level('menu'));
      expect(sub.isConnected).toBe(false);
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
      document.removeEventListener('focusout', onFocusOut);
    }
  });
});
