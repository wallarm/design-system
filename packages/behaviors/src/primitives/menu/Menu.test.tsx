import { type ComponentProps, type ReactNode, StrictMode } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { topLayer } from '../../behaviors/layers';
import { Portal } from '../../react/Portal';
import { patternProblems } from '../../testing';
import { keys, settle } from '../../testing/input';
import * as Tooltip from '../tooltip/Tooltip';
import {
  Content,
  Item,
  ItemGroup,
  ItemGroupLabel,
  Positioner,
  Root,
  Separator,
  Trigger,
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

afterEach(() => {
  document.head.querySelector('style[data-test]')?.remove();
});

describe('menu primitive', () => {
  it('trigger click toggles, with no highlight', async () => {
    render(<Fixture />);
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(menu()).toBe(null);
    await click(trigger());
    const content = menu()!;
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

  for (const key of ['Enter', 'Space', 'ArrowDown']) {
    it(`${key} opens and highlights the first item`, async () => {
      const onOpenChange = rs.fn();
      render(<Fixture onOpenChange={onOpenChange} />);
      await openByKey(key);
      expect(onOpenChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ reason: 'trigger-key' }),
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
    // Measured: s goes to Settings, a fast second s to Support, a third back to Settings.
    await keys(document, ['s']);
    expect(highlighted()).toBe('Support');
    await keys(document, ['s']);
    expect(highlighted()).toBe('Settings');
    await act(() => new Promise(resolve => setTimeout(resolve, 360)));
    await keys(document, ['g']);
    expect(highlighted()).toBe('GitHub');
    await act(() => new Promise(resolve => setTimeout(resolve, 360)));
    await keys(document, ['l']);
    expect(highlighted()).toBe('GitHub');
    await act(() => new Promise(resolve => setTimeout(resolve, 360)));
    await keys(document, ['e']);
    expect(highlighted()).toBe('Log out');
  });

  it('typeahead waits 350 ms (measured): a shorter pause extends the query, 360 ms resets it', async () => {
    render(<Fixture />);
    await openByKey();
    await keys(document, ['End', 's']);
    await act(() => new Promise(resolve => setTimeout(resolve, 250)));
    await keys(document, ['u']);
    expect(highlighted()).toBe('Support');
    await act(() => new Promise(resolve => setTimeout(resolve, 360)));
    await keys(document, ['Home', 'u']);
    expect(highlighted()).toBe('Settings');
  });

  it('pointer move highlights; leaving the content clears it (measured)', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture onHighlightChange={onHighlightChange} />);
    await click(trigger());
    fireEvent.pointerMove(item('GitHub'), mouse);
    expect(highlighted()).toBe('GitHub');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'github',
      expect.objectContaining({ reason: 'pointer' }),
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
      expect.objectContaining({ reason: 'keyboard' }),
    );
    expect(highlighted()).toBe('GitHub');
    rerender(<Fixture highlightedValue='support' onHighlightChange={onHighlightChange} />);
    expect(highlighted()).toBe('Support');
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
      expect.objectContaining({ reason: 'item-select' }),
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'item-select' }),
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
      expect.objectContaining({ reason: 'escape' }),
    );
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

  it('Tab is trapped (measured): the menu stays open and focus stays on the content', async () => {
    render(<Fixture />);
    await openByKey();
    await keys(document, ['Tab']);
    expect(menu()).not.toBe(null);
    expect(document.activeElement).toBe(menu());
    await keys(document, ['Shift+Tab']);
    expect(document.activeElement).toBe(menu());
  });

  it('Tab moves between tabbables in the content, prevented at the edges (measured)', async () => {
    render(
      <Fixture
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
    act(() => one!.focus());
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(two);
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(two);
    await keys(document, ['Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(one);
    expect(menu()).not.toBe(null);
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
    const content = menu()!;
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
    expect(menu()!.parentElement).toHaveAttribute('data-side', 'bottom');
    unmount();
    render(<Fixture anchorPoint={{ x: 430, y: 364 }} />);
    await click(trigger());
    await act(settle);
    const positioner = menu()!.parentElement!;
    expect(positioner.style.getPropertyValue('--x')).toBe('430px');
  });

  it("checkPattern(root, 'menu') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    await openByKey();
    expect(await patternProblems(container, 'menu')).toEqual([]);
  });
});
