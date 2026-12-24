import {
  Activity,
  type ChangeEvent,
  type ComponentProps,
  type SubmitEvent,
  type ReactNode,
  useState,
} from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { renderToString } from 'react-dom/server';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import { pushLayer, topLayer } from '../../../behaviors/popups-and-layers/layers';
import { prop } from '../../../kernel/narrow';
import { isParentKey, parentKey } from '../../../primitives/select/selectLevels';
import type {
  SelectHighlightReason,
  SelectInternals,
  SelectReason,
  SelectState,
} from '../../../primitives/select/selectPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle, trustedEvent } from '../../../testing/input';
import type { Equals } from '../../../testing/typeEquals';
import { emulateAndroidBack, pressBack } from '../../../tests/androidBack';
import { defined, ofType, query } from '../../../tests/dom';
import { fakeTimers, realTimers } from '../../../tests/frames';
import { type PathNode, pathSearch } from '../../../text/pathSearch';
import { LayerParentContext } from '../../LayerParentContext';
import { Portal } from '../../Portal';
import {
  Content as PopoverContent,
  Positioner as PopoverPositioner,
  Root as PopoverRoot,
  Trigger as PopoverTrigger,
} from '../popover/Popover';
import {
  ApplyTrigger,
  CancelTrigger,
  ClearTrigger,
  Content,
  ContentForm,
  ContentLevel,
  HiddenSelect,
  Item,
  ItemGroup,
  ItemGroupLabel,
  ItemIndicator,
  ItemText,
  Level,
  List,
  Positioner,
  RetryTrigger,
  Root,
  Levels as SelectLevels,
  Trigger,
  useSelectLevels,
  useSelectState,
  ValueText,
} from './Select';

// The DS Select `Basic` story's items, as measured: Angular is disabled.
const ITEMS: PathNode[] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular', disabled: true },
  { value: 'nodejs', label: 'Node.js' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'sql', label: 'SQL' },
  { value: 'mongodb', label: 'MongoDB' },
];
const items = () => ITEMS;
const item = (index: number) => defined(ITEMS[index], `item ${index}`);

type FixtureProps = Partial<ComponentProps<typeof Root>> & {
  /** The options shown, as a search filters them; all items when not given. */
  list?: PathNode[];
  header?: ReactNode;
  footer?: ReactNode;
  /** The trigger's content. */
  label?: ReactNode;
  /** Parts next to the trigger: a hidden select, a clear trigger. */
  field?: ReactNode;
};

function Fixture({
  list = ITEMS,
  header,
  footer,
  label = 'Choose',
  field,
  ...props
}: FixtureProps) {
  return (
    <>
      <button type='button'>before</button>
      <Root data-testid='select' items={items} {...props}>
        <Trigger aria-label='Framework'>{label}</Trigger>
        {field}
        <Portal>
          <Positioner>
            <Content>
              {header}
              {list.map(node => (
                <Item key={node.value} value={node.value} disabled={node.disabled}>
                  <ItemText>{node.label}</ItemText>
                  <ItemIndicator>✓</ItemIndicator>
                </Item>
              ))}
              {footer}
            </Content>
          </Positioner>
        </Portal>
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const trigger = () => screen.getByRole('combobox', { name: 'Framework' });
// The list: a listbox, or a tree once Levels render.
const listbox = () => screen.queryByRole('listbox') ?? screen.queryByRole('tree');
const openList = () => defined(listbox(), 'the open list');
const option = (name: string) => screen.getByRole('option', { name: new RegExp(`^${name}`) });
const highlighted = () => {
  const id = listbox()?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent?.replace('✓', '') : null;
};
const mouse = { pointerType: 'mouse' };

// Keys inside act, so React flushes what each one causes.
const press = (names: string[]) => act(() => keys(document, names));
async function click(target: Element) {
  fireEvent.click(target);
  await act(settle);
}
async function openByKey(key = 'Enter') {
  act(() => trigger().focus());
  await press([key]);
}
// A mouse press outside: the press focuses what it lands on, as a browser does.
async function pressOutside(target: HTMLElement) {
  const init = { bubbles: true, composed: true, ...mouse };
  target.dispatchEvent(new PointerEvent('pointerdown', init));
  if (target.tabIndex >= 0) act(() => target.focus());
  target.dispatchEvent(new PointerEvent('pointerup', init));
  fireEvent.click(target);
  await act(settle);
}
// For fake timers: `keys` waits on a real timer, so these press at once.
const pressOn = (el: Element, key: string) => fireEvent.keyDown(el, { key });
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const lastValue = (fn: ReturnType<typeof rs.fn>) => fn.mock.lastCall?.[0];

afterEach(async () => {
  await realTimers();
  document.head.querySelector('style[data-test]')?.remove();
});

describe('select primitive, flat', () => {
  it('trigger is a combobox wired to the listbox', async () => {
    const { unmount } = render(
      <Fixture
        header={
          <ItemGroup>
            <ItemGroupLabel>Frontend</ItemGroupLabel>
          </ItemGroup>
        }
      />,
    );
    expect(trigger()).toHaveAttribute('type', 'button');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('data-placeholder-shown');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(listbox()).toBe(null);
    await click(trigger());
    const content = openList();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    expect(trigger()).toHaveAttribute('data-state', 'open');
    expect(content).toHaveAttribute('tabindex', '0');
    expect(content).toHaveAttribute('data-state', 'open');
    expect(content).toHaveAttribute('data-testid', 'select--content');
    expect(content).toHaveAccessibleName('Framework');
    expect(content).not.toHaveAttribute('aria-multiselectable');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
    expect(option('React')).toHaveAttribute('data-state', 'unchecked');
    expect(option('Angular')).toHaveAttribute('aria-disabled', 'true');
    expect(option('Angular')).toHaveAttribute('data-disabled');
    expect(screen.getByRole('group')).toHaveAccessibleName('Frontend');
    unmount();
    render(<Fixture multiple defaultValue={[['vue']]} />);
    expect(trigger()).not.toHaveAttribute('data-placeholder-shown');
    await click(trigger());
    expect(listbox()).toHaveAttribute('aria-multiselectable', 'true');
    expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
    expect(option('Vue')).toHaveAttribute('data-state', 'checked');
  });

  for (const key of ['Enter', 'Space', 'ArrowDown']) {
    it(`Enter/Space/ArrowDown open on the selected option, else the first (${key})`, async () => {
      const onOpenChange = rs.fn();
      const { unmount } = render(<Fixture onOpenChange={onOpenChange} />);
      await openByKey(key);
      expect(onOpenChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ reason: 'trigger-press' }),
      );
      expect(highlighted()).toBe('React');
      expect(option('React')).toHaveAttribute('data-highlighted');
      unmount();
      render(<Fixture defaultValue={[['mongodb']]} />);
      await openByKey(key);
      expect(highlighted()).toBe('MongoDB');
    });
  }

  it('ArrowUp opens on the selected, else the last', async () => {
    const { unmount } = render(<Fixture />);
    await openByKey('ArrowUp');
    expect(highlighted()).toBe('MongoDB');
    unmount();
    render(<Fixture defaultValue={[['python']]} />);
    await openByKey('ArrowUp');
    expect(highlighted()).toBe('Python');
  });

  it('Alt+ArrowDown opens with no highlight', async () => {
    render(<Fixture defaultValue={[['python']]} />);
    await openByKey('Alt+ArrowDown');
    expect(listbox()).not.toBe(null);
    expect(listbox()).not.toHaveAttribute('aria-activedescendant');
  });

  it('click opens with the selected option highlighted only', async () => {
    const { unmount } = render(<Fixture />);
    await click(trigger());
    expect(listbox()).not.toBe(null);
    expect(listbox()).not.toHaveAttribute('aria-activedescendant');
    // A second click closes; focus stays on the trigger (measured), where the press put it.
    act(() => trigger().focus());
    await click(trigger());
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    unmount();
    render(<Fixture defaultValue={[['mongodb']]} />);
    await click(trigger());
    expect(highlighted()).toBe('MongoDB');
  });

  it('closed single select: ArrowLeft/Right, Home/End and typeahead change the value', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(<Fixture onValueChange={onValueChange} />);
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['react']],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    // Skips the disabled Angular (measured: Vue → Node.js).
    await press(['ArrowRight', 'ArrowRight']);
    expect(lastValue(onValueChange)).toEqual([['nodejs']]);
    await press(['ArrowLeft']);
    expect(lastValue(onValueChange)).toEqual([['vue']]);
    await press(['Home']);
    expect(lastValue(onValueChange)).toEqual([['react']]);
    // Stops at the ends, no loop; Home on the first option is no change (Zag `isEqual`).
    const calls = onValueChange.mock.calls.length;
    await press(['ArrowLeft', 'Home']);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    await press(['End', 'ArrowRight']);
    expect(lastValue(onValueChange)).toEqual([['mongodb']]);
    expect(onValueChange).toHaveBeenCalledTimes(calls + 1);
    await fakeTimers();
    // A repeated letter cycles: j → Java, j → JavaScript, j → Java (measured).
    pressOn(trigger(), 'j');
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['java']],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    pressOn(trigger(), 'j');
    expect(lastValue(onValueChange)).toEqual([['javascript']]);
    pressOn(trigger(), 'j');
    expect(lastValue(onValueChange)).toEqual([['java']]);
    wait(350);
    pressOn(trigger(), 't');
    // Space during a typeahead is a character and does not open (measured).
    pressOn(trigger(), ' ');
    expect(listbox()).toBe(null);
    wait(350);
    pressOn(trigger(), 't');
    pressOn(trigger(), 'y');
    expect(lastValue(onValueChange)).toEqual([['typescript']]);
    expect(listbox()).toBe(null);
    unmount();
    await realTimers();
    // Multiple: none of these keys do anything (measured).
    const onMultiple = rs.fn();
    render(<Fixture multiple onValueChange={onMultiple} />);
    act(() => trigger().focus());
    await press(['ArrowRight', 'ArrowLeft', 'Home', 'End', 'j']);
    expect(onMultiple).not.toHaveBeenCalled();
    expect(listbox()).toBe(null);
  });

  it('closed side arrows swap right to left', async () => {
    const onValueChange = rs.fn();
    render(
      <div dir='rtl'>
        <Fixture defaultValue={[['vue']]} onValueChange={onValueChange} />
      </div>,
    );
    act(() => trigger().focus());
    await press(['ArrowLeft']);
    expect(lastValue(onValueChange)).toEqual([['nodejs']]);
    await press(['ArrowRight', 'ArrowRight']);
    expect(lastValue(onValueChange)).toEqual([['react']]);
  });

  it('content holds focus (or the search field) and aria-activedescendant names the option', async () => {
    const { unmount } = render(<Fixture />);
    await openByKey();
    expect(document.activeElement).toBe(listbox());
    expect(listbox()).toHaveAttribute('aria-activedescendant', option('React').id);
    await press(['ArrowDown']);
    expect(document.activeElement).toBe(listbox());
    expect(listbox()).toHaveAttribute('aria-activedescendant', option('Vue').id);
    expect(option('Vue')).toHaveAttribute('data-highlighted');
    expect(option('React')).not.toHaveAttribute('data-highlighted');
    unmount();
    // WithSearch: the field takes focus on open and keeps Space, Home, End and the side arrows.
    render(<Fixture header={<input aria-label='Search' />} />);
    await openByKey();
    const input = ofType(screen.getByRole('textbox'), HTMLInputElement);
    expect(document.activeElement).toBe(input);
    expect(highlighted()).toBe('React');
    await press(['j', 'Space', 'a']);
    expect(input.value).toBe('j a');
    expect(highlighted()).toBe('React');
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(highlighted()).toBe('React');
    await press(['ArrowDown']);
    expect(highlighted()).toBe('Vue');
    expect(document.activeElement).toBe(input);
  });

  it('arrows do not loop (measured); loop wraps', async () => {
    const { unmount } = render(<Fixture />);
    await openByKey();
    await press(['ArrowUp']);
    expect(highlighted()).toBe('React');
    // Skips the disabled Angular.
    await press(['ArrowDown', 'ArrowDown']);
    expect(highlighted()).toBe('Node.js');
    await press(['End', 'ArrowDown']);
    expect(highlighted()).toBe('MongoDB');
    await press(['Home']);
    expect(highlighted()).toBe('React');
    // The side arrows do nothing (measured); PageDown/PageUp go to the ends (R85, UI SDK).
    await press(['ArrowRight', 'ArrowLeft']);
    expect(highlighted()).toBe('React');
    await press(['PageDown']);
    expect(highlighted()).toBe('MongoDB');
    await press(['PageUp']);
    expect(highlighted()).toBe('React');
    expect(listbox()).not.toBe(null);
    unmount();
    render(<Fixture loop />);
    await openByKey();
    await press(['ArrowUp']);
    expect(highlighted()).toBe('MongoDB');
    await press(['ArrowDown']);
    expect(highlighted()).toBe('React');
  });

  it('Enter and Space select; single closes, multiple stays', async () => {
    const onValueChange = rs.fn();
    const onSelect = rs.fn();
    const { unmount } = render(<Fixture onValueChange={onValueChange} onSelect={onSelect} />);
    await openByKey();
    await press(['ArrowDown', 'Enter']);
    expect(onSelect).toHaveBeenCalledWith('vue', expect.anything());
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['vue']],
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    await openByKey();
    expect(highlighted()).toBe('Vue');
    expect(option('Vue').querySelector('[hidden]')).toBe(null);
    expect(option('React').querySelector('[hidden]')).not.toBe(null);
    await press(['ArrowDown', 'Space']);
    expect(lastValue(onValueChange)).toEqual([['nodejs']]);
    expect(listbox()).toBe(null);
    // A click picks and closes too; focus goes to the trigger.
    await click(trigger());
    await click(option('SQL'));
    expect(lastValue(onValueChange)).toEqual([['sql']]);
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    // Enter with no highlight closes without picking (measured).
    const calls = onValueChange.mock.calls.length;
    await openByKey('Alt+ArrowDown');
    await press(['Enter']);
    expect(listbox()).toBe(null);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    expect(document.activeElement).toBe(trigger());
    unmount();
    const onMultiple = rs.fn();
    render(<Fixture multiple onValueChange={onMultiple} />);
    await openByKey();
    await press(['Enter']);
    expect(lastValue(onMultiple)).toEqual([['react']]);
    expect(listbox()).not.toBe(null);
    await press(['ArrowDown', 'Space']);
    expect(lastValue(onMultiple)).toEqual([['react'], ['vue']]);
    await press(['ArrowUp', 'Enter']);
    expect(lastValue(onMultiple)).toEqual([['vue']]);
    await click(option('SQL'));
    expect(lastValue(onMultiple)).toEqual([['vue'], ['sql']]);
    expect(listbox()).not.toBe(null);
  });

  it('deselectable clears on a second select (single only)', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(
      <Fixture defaultValue={[['python']]} onValueChange={onValueChange} />,
    );
    // Off by default: picking the selected Python again keeps it (measured).
    await click(trigger());
    await click(option('Python'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).toBe(null);
    unmount();
    render(<Fixture defaultValue={[['python']]} deselectable onValueChange={onValueChange} />);
    await click(trigger());
    await click(option('Python'));
    expect(lastValue(onValueChange)).toEqual([]);
    expect(listbox()).toBe(null);
    expect(trigger()).toHaveAttribute('data-placeholder-shown');
  });

  it('Tab as measured', async () => {
    // Basic, no tabbables: trapped on the content, which stays open.
    const { unmount } = render(<Fixture />);
    await openByKey();
    await press(['Tab']);
    expect(document.activeElement).toBe(listbox());
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
    expect(listbox()).not.toBe(null);
    unmount();
    // WithFooter: the list, then the footer's buttons, trapped at the last; Shift+Tab goes back.
    const { unmount: unmountFooter } = render(
      <Fixture
        footer={
          <div>
            <button type='button'>See all</button>
            <button type='button'>Cancel</button>
            <button type='button'>Apply</button>
          </div>
        }
      />,
    );
    await openByKey();
    const button = (name: string) => screen.getByRole('button', { name });
    await press(['Tab']);
    expect(document.activeElement).toBe(button('See all'));
    await press(['Tab', 'Tab', 'Tab']);
    expect(document.activeElement).toBe(button('Apply'));
    await press(['Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
    expect(listbox()).not.toBe(null);
    unmountFooter();
    // WithSearch: the field, then the list; Shift+Tab from the field is trapped.
    render(<Fixture header={<input aria-label='Search' />} />);
    await openByKey();
    const input = screen.getByRole('textbox');
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(input);
    await press(['Tab']);
    expect(document.activeElement).toBe(listbox());
    await press(['Tab']);
    expect(document.activeElement).toBe(listbox());
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(input);
    expect(listbox()).not.toBe(null);
  });

  it('Escape closes and focuses the trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await click(trigger());
    await press(['Escape']);
    expect(listbox()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(document.activeElement).toBe(trigger());
  });

  it('a content that leaves at once hands the focus to the trigger first, never the page (Zag)', async () => {
    render(<Fixture />);
    await click(trigger());
    const content = openList();
    expect(document.activeElement).toBe(content);
    const to: (EventTarget | null)[] = [];
    content.addEventListener('focusout', event => to.push(event.relatedTarget));
    await press(['Escape']);
    expect(to).toEqual([trigger()]);
    expect(document.activeElement).toBe(trigger());
  });

  for (const key of ['Enter', 'ArrowUp']) {
    it(`highlightOnOpen false: ${key} opens with no highlight, a selected option still has it`, async () => {
      const { unmount } = render(<Fixture highlightOnOpen={false} />);
      await openByKey(key);
      expect(listbox()).not.toBe(null);
      expect(highlighted()).toBe(null);
      unmount();
      render(<Fixture highlightOnOpen={false} defaultValue={[['mongodb']]} />);
      await openByKey(key);
      expect(highlighted()).toBe('MongoDB');
    });
  }

  it('outside press closes, focus stays on the pressed focusable', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await click(trigger());
    const after = screen.getByRole('button', { name: 'after' });
    await pressOutside(after);
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(after);
    // On the non-focusable body, focus goes to the trigger (measured).
    await click(trigger());
    await pressOutside(document.body);
    expect(listbox()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    expect(document.activeElement).toBe(trigger());
  });

  it('pointer move highlights and the highlight persists after leave', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture onHighlightChange={onHighlightChange} />);
    await click(trigger());
    fireEvent.pointerMove(option('Vue'), mouse);
    expect(highlighted()).toBe('Vue');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'item-hover' }),
    );
    fireEvent.pointerLeave(option('Vue'), mouse);
    fireEvent.pointerLeave(openList(), mouse);
    expect(highlighted()).toBe('Vue');
    // A disabled option takes no highlight; touch does not highlight.
    fireEvent.pointerMove(option('Angular'), mouse);
    fireEvent.pointerMove(option('SQL'), { pointerType: 'touch' });
    expect(highlighted()).toBe('Vue');
    await press(['ArrowDown']);
    expect(highlighted()).toBe('Node.js');
  });

  it('disabled option: skipped, not selectable', async () => {
    const onValueChange = rs.fn();
    const { rerender, unmount } = render(<Fixture onValueChange={onValueChange} />);
    await click(trigger());
    await click(option('Angular'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBe(null);
    // Highlighted from outside, Enter still does not select it.
    rerender(<Fixture onValueChange={onValueChange} highlightedValue='angular' />);
    await press(['Enter']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBe(null);
    unmount();
    // A disabled select does not open.
    render(<Fixture disabled />);
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveAttribute('data-disabled');
    await click(trigger());
    await openByKey();
    expect(listbox()).toBe(null);
  });

  it('readOnly (Zag isInteractive): focusable, but no press, key or clear changes anything', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture
        readOnly
        defaultValue={[['vue']]}
        onValueChange={onValueChange}
        field={<ClearTrigger>×</ClearTrigger>}
      />,
    );
    expect(trigger()).toBeEnabled();
    expect(trigger()).toHaveAttribute('data-readonly');
    await click(trigger());
    await openByKey();
    await openByKey('ArrowDown');
    await openByKey(' ');
    expect(listbox()).toBe(null);
    expect(trigger()).toHaveFocus();
    await click(screen.getByRole('button', { name: 'Clear value' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a close gives focus to the body, not a neighbour, when a tabStop: false trigger cannot take it', async () => {
    render(
      <>
        <Root items={items}>
          <Trigger asChild tabStop={false} aria-label='Framework'>
            <div>Choose</div>
          </Trigger>
          <Portal>
            <Positioner>
              <Content>
                <Item value='react'>
                  <ItemText>React</ItemText>
                </Item>
              </Content>
            </Positioner>
          </Portal>
        </Root>
        <button type='button'>after</button>
      </>,
    );
    await click(trigger());
    expect(listbox()).toHaveFocus();
    await click(option('React'));
    expect(listbox()).toBe(null);
    expect(document.body).toHaveFocus();
  });

  it('open scrolls the highlight into view; only keyboard moves scroll', async () => {
    // A 100 px high list of 30 px rows, scrolled by its own scrollTop.
    const proto = HTMLElement.prototype;
    const saved = {
      scrollHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight'),
      clientHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight'),
      scrollTop: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'),
      rect: proto.getBoundingClientRect,
    };
    const tops = new WeakMap<Element, number>();
    const isList = (el: Element) => el.getAttribute('role') === 'listbox';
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
      if (isList(this)) return rect(0, 100);
      const list = this.closest('[role=listbox]');
      if (this.getAttribute('role') !== 'option' || !list) return rect(0, 0);
      const index = [...list.querySelectorAll('[role=option]')].indexOf(this);
      return rect(index * 30 - (tops.get(list) ?? 0), 30);
    };
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=listbox] { overflow-y: auto; }';
    try {
      render(<Fixture defaultValue={[['mongodb']]} />);
      await click(trigger());
      expect(highlighted()).toBe('MongoDB');
      expect(openList().scrollTop).toBe(200);
      await press(['Home']);
      expect(openList().scrollTop).toBe(0);
      // A pointer highlight never scrolls (measured).
      fireEvent.pointerMove(option('MongoDB'), mouse);
      expect(highlighted()).toBe('MongoDB');
      expect(openList().scrollTop).toBe(0);
      await press(['Home', 'ArrowDown']);
      expect(openList().scrollTop).toBe(0);
      await press(['End']);
      expect(openList().scrollTop).toBe(200);
    } finally {
      for (const key of ['scrollHeight', 'clientHeight', 'scrollTop'] as const) {
        Reflect.deleteProperty(proto, key);
        const descriptor = saved[key];
        if (descriptor) Object.defineProperty(Element.prototype, key, descriptor);
      }
      proto.getBoundingClientRect = saved.rect;
    }
  });

  it('filtering out the highlighted option moves the highlight to the first match', async () => {
    const onValueChange = rs.fn();
    const filter = (query: string) =>
      ITEMS.filter(node => node.label.toLowerCase().includes(query));
    const { rerender } = render(<Fixture onValueChange={onValueChange} />);
    await openByKey();
    await press(['ArrowDown', 'ArrowDown', 'ArrowDown']);
    expect(highlighted()).toBe('Python');
    // "a" hides Python; React is the first enabled match (Angular is disabled).
    rerender(<Fixture onValueChange={onValueChange} list={filter('a')} />);
    await act(settle);
    expect(highlighted()).toBe('React');
    // The arrows go on from there (Zag: they go dead).
    await press(['ArrowDown']);
    expect(highlighted()).toBe('Java');
    rerender(<Fixture onValueChange={onValueChange} list={filter('ja')} />);
    await act(settle);
    expect(highlighted()).toBe('Java');
    await press(['Enter']);
    expect(lastValue(onValueChange)).toEqual([['java']]);
    // With nothing visible, Enter closes without picking, as Zag.
    await openByKey();
    rerender(<Fixture onValueChange={onValueChange} list={filter('zzz')} />);
    await act(settle);
    expect(listbox()).not.toHaveAttribute('aria-activedescendant');
    await press(['Enter']);
    expect(listbox()).toBe(null);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('details.cancel() in onValueChange and onOpenChange', async () => {
    const { unmount } = render(<Fixture onOpenChange={(_open, details) => details.cancel()} />);
    await click(trigger());
    expect(listbox()).toBe(null);
    await openByKey();
    expect(listbox()).toBe(null);
    unmount();
    render(<Fixture onValueChange={(_value, details) => details.cancel()} />);
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(trigger()).toHaveAttribute('data-placeholder-shown');
    // A refused pick keeps the old value and the popup open.
    await click(trigger());
    await click(option('Vue'));
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    expect(listbox()).not.toBe(null);
  });

  it('content absent before first open and unmounts after the exit animation', async () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=listbox][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    expect(listbox()).toBe(null);
    await click(trigger());
    await press(['Escape']);
    const content = openList();
    expect(content).toHaveAttribute('data-state', 'closed');
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    expect(topLayer()).toBe(undefined);
    fireEvent.animationEnd(content);
    expect(listbox()).toBe(null);
    expect(trigger()).not.toHaveAttribute('aria-controls');
  });

  it("checkPattern(root, 'combobox') and 'listbox' give 0 problems", async () => {
    const { container, unmount } = render(<Fixture list={ITEMS.slice(0, 4)} />);
    // Measured: Zag moves DOM focus into the popup (the List), where the APG keeps it on the
    // combobox; the rest of the combobox pattern holds.
    expect(
      await patternProblems(container, 'combobox', { act, exempt: ['moved DOM focus'] }),
    ).toEqual([]);
    unmount();
    render(<Fixture multiple />);
    await openByKey();
    expect(await patternProblems(openList(), 'listbox', { act })).toEqual([]);
  });
});

describe('select primitive, carried fixes', () => {
  it('a scroller that refuses focus (Safari) is skipped, so Tab still reaches the footer', async () => {
    // No tabIndex, and focus() does nothing: what Safari does with a scroller.
    const scrolls = (el: HTMLDivElement | null) => {
      if (!el) return;
      Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 400 });
      Object.defineProperty(el, 'clientHeight', { configurable: true, value: 200 });
      el.focus = () => undefined;
    };
    render(
      <Root items={items}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <div ref={scrolls} data-testid='viewport' style={{ overflowY: 'auto' }}>
                {ITEMS.map(node => (
                  <Item key={node.value} value={node.value} disabled={node.disabled}>
                    <ItemText>{node.label}</ItemText>
                  </Item>
                ))}
              </div>
              <button type='button'>See all</button>
              <button type='button'>Apply</button>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    expect(document.activeElement).toBe(listbox());
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'See all' }));
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Apply' }));
    await press(['Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
  });

  it("a list that scrolls is a Tab stop after the list, as the browser makes Ark's viewport", async () => {
    // Chromium makes a scroller with no tab stop inside keyboard-focusable (DS WithFooter: List,
    // viewport, See all). jsdom has no layout: the viewport's heights are set by hand.
    const scrolls = (el: HTMLDivElement | null) => {
      if (!el) return;
      Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 400 });
      Object.defineProperty(el, 'clientHeight', { configurable: true, value: 200 });
    };
    render(
      <Root items={items}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              {/* tabIndex -1: jsdom focuses only focusable elements; Chromium focuses a scroller */}
              <div ref={scrolls} tabIndex={-1} data-testid='viewport' style={{ overflowY: 'auto' }}>
                {ITEMS.map(node => (
                  <Item key={node.value} value={node.value} disabled={node.disabled}>
                    <ItemText>{node.label}</ItemText>
                  </Item>
                ))}
              </div>
              <button type='button'>See all</button>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    expect(document.activeElement).toBe(listbox());
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByTestId('viewport'));
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'See all' }));
    await press(['Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
  });

  it('a trigger press that closes leaves the focus where the press put it, as Zag (a chip)', async () => {
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a SelectInput chip is a tab stop (DS Tag)
    render(<Fixture label={<span tabIndex={0}>React</span>} />);
    await click(trigger());
    const chip = screen.getByText('React', { selector: 'span[tabindex]' });
    act(() => chip.focus());
    await click(chip);
    expect(listbox()).toBe(null);
    expect(chip).toHaveFocus();
  });

  it('a button in a group label comes after the list in the Tab order, as Ark (Grouped)', async () => {
    render(
      <Root items={items} defaultValue={[['vue']]}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <ItemGroup>
                <ItemGroupLabel>
                  Frontend <button type='button'>Clear all</button>
                </ItemGroupLabel>
                {ITEMS.slice(0, 3).map(node => (
                  <Item key={node.value} value={node.value} disabled={node.disabled}>
                    <ItemText>{node.label}</ItemText>
                  </Item>
                ))}
              </ItemGroup>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    // Ark's List wraps the group labels, so it takes the focus on open, not their buttons.
    expect(document.activeElement).toBe(listbox());
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear all' }));
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
  });

  it('a pick gives focus back to the trigger a frame later, as Zag (a double-click keeps it)', async () => {
    // While the content animates out; one that leaves at once hands the focus over first.
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=listbox][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    await click(trigger());
    fireEvent.click(option('Vue'));
    // Zag `focusTriggerEl` runs in a rAF: the second press of a double-click lands first.
    await act(() => Promise.resolve());
    expect(trigger()).not.toHaveFocus();
    await act(settle);
    expect(trigger()).toHaveFocus();
  });

  it('an option disabled only in items() is aria-disabled', async () => {
    render(<Fixture list={ITEMS.map(({ disabled: _disabled, ...node }) => node)} />);
    await click(trigger());
    expect(option('Angular')).toHaveAttribute('aria-disabled', 'true');
    expect(option('Angular')).toHaveAttribute('data-disabled');
    expect(option('Angular').querySelector('[data-disabled]')).not.toBe(null);
    expect(option('React')).not.toHaveAttribute('aria-disabled');
  });

  it('unmounted options report one filter highlight, none after the Root unmounts', async () => {
    const onHighlightChange = rs.fn();
    const { rerender, unmount } = render(
      <Fixture highlightedValue='python' onHighlightChange={onHighlightChange} />,
    );
    await click(trigger());
    onHighlightChange.mockClear();
    // Controlled, so every unmounted option would ask again: once per tick.
    rerender(<Fixture highlightedValue='python' onHighlightChange={onHighlightChange} list={[]} />);
    await act(settle);
    expect(onHighlightChange).toHaveBeenCalledTimes(1);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'item-removed' }),
    );
    rerender(<Fixture highlightedValue='python' onHighlightChange={onHighlightChange} />);
    await act(settle);
    onHighlightChange.mockClear();
    unmount();
    await act(settle);
    expect(onHighlightChange).not.toHaveBeenCalled();
  });

  it('a Root re-render with an unmounted controlled highlight reports no filter change', async () => {
    const onHighlightChange = rs.fn();
    const shown = ITEMS.slice(0, 2);
    const { rerender } = render(
      <Fixture highlightedValue='sql' onHighlightChange={onHighlightChange} list={shown} />,
    );
    await click(trigger());
    await act(settle);
    onHighlightChange.mockClear();
    // Options-only commits recover in data mode (R88); DOM mode leaves it to unregister.
    rerender(<Fixture highlightedValue='sql' onHighlightChange={onHighlightChange} list={shown} />);
    await act(settle);
    const filters = onHighlightChange.mock.calls.filter(
      ([, details]) => details?.reason === 'item-removed',
    );
    expect(filters).toEqual([]);
  });

  it('a controlled highlightedValue keeps one path array across renders', () => {
    const seen = rs.fn();
    function Probe() {
      useSelectState(state => seen(state.highlighted));
      return null;
    }
    const { rerender } = render(<Fixture highlightedValue='vue' field={<Probe />} />);
    // A new inline callback each render, so the Root's options change each time.
    rerender(
      <Fixture highlightedValue='vue' onHighlightChange={() => undefined} field={<Probe />} />,
    );
    rerender(
      <Fixture highlightedValue='vue' onHighlightChange={() => undefined} field={<Probe />} />,
    );
    const [first, ...rest] = seen.mock.calls.map(([path]) => path);
    expect(first).toEqual(['vue']);
    for (const path of rest) expect(path).toBe(first);
  });

  it('onSelect details.cancel() drops the pick', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture onValueChange={onValueChange} onSelect={(_value, details) => details.cancel()} />,
    );
    await click(trigger());
    await click(option('Vue'));
    await openByKey();
    await press(['Enter']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    expect(listbox()).not.toBe(null);
  });

  it('Space selects after the 350 ms typeahead window', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await openByKey();
    await fakeTimers();
    pressOn(openList(), 'j');
    expect(highlighted()).toBe('Java');
    pressOn(openList(), ' ');
    expect(onValueChange).not.toHaveBeenCalled();
    wait(350);
    pressOn(openList(), ' ');
    await act(async () => undefined);
    expect(lastValue(onValueChange)).toEqual([['java']]);
  });

  it('typeahead while open moves the highlight only', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await openByKey();
    await fakeTimers();
    pressOn(openList(), 'j');
    expect(highlighted()).toBe('Java');
    pressOn(openList(), 'j');
    expect(highlighted()).toBe('JavaScript');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBe(null);
  });

  it('a programmatic focus move outside closes and keeps focus where it went', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByKey();
    const after = screen.getByRole('button', { name: 'after' });
    act(() => after.focus());
    await act(settle);
    expect(listbox()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
    expect(document.activeElement).toBe(after);
  });
});

const hiddenSelect = () => query(document, 'select', HTMLSelectElement);
const formValue = (form: HTMLFormElement) => new FormData(form).getAll('framework');
const inForm = (props: FixtureProps) => (
  <form aria-label='Form'>
    <Fixture name='framework' field={<HiddenSelect />} {...props} />
  </form>
);
const theForm = () => ofType(screen.getByRole('form'), HTMLFormElement);

describe('select primitive, forms, clear and value text', () => {
  it('form submit carries the value', async () => {
    const { unmount } = render(inForm({ defaultValue: [['vue']], required: true, invalid: true }));
    const el = hiddenSelect();
    // Visually hidden, not `hidden`, so the browser can focus it for its required check (Zag).
    expect(el).not.toHaveAttribute('hidden');
    expect(el.style.position).toBe('absolute');
    expect(el.style.width).toBe('1px');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).toBeRequired();
    expect(trigger()).toHaveAttribute('aria-required', 'true');
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveAttribute('data-invalid');
    expect(formValue(theForm())).toEqual(['vue']);
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(formValue(theForm())).toEqual(['nodejs']);
    unmount();
    // Multiple, and `form` naming a form elsewhere.
    render(
      <>
        <form id='elsewhere' aria-label='Form' />
        <Fixture
          name='framework'
          form='elsewhere'
          autoComplete='off'
          multiple
          defaultValue={[['react'], ['sql']]}
          field={<HiddenSelect />}
        />
      </>,
    );
    expect(hiddenSelect()).toHaveAttribute('multiple');
    expect(hiddenSelect()).toHaveAttribute('autocomplete', 'off');
    expect(formValue(theForm())).toEqual(['react', 'sql']);
    await click(trigger());
    await click(option('Vue'));
    expect(formValue(theForm())).toEqual(['react', 'sql', 'vue']);
  });

  it('an empty select submits an empty name and fails the required check', async () => {
    const { unmount } = render(inForm({ required: true }));
    expect(formValue(theForm())).toEqual(['']);
    expect(hiddenSelect().checkValidity()).toBe(false);
    // The browser focuses the invalid control to show its bubble: focus goes to the trigger.
    act(() => hiddenSelect().focus());
    expect(document.activeElement).toBe(trigger());
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(formValue(theForm())).toEqual(['react']);
    expect(hiddenSelect().checkValidity()).toBe(true);
    unmount();
    // Multiple, as Ark: the empty option is there but not selected, so nothing is sent.
    render(inForm({ multiple: true, required: true }));
    expect(hiddenSelect().options).toHaveLength(1);
    expect(formValue(theForm())).toEqual([]);
    expect(hiddenSelect().checkValidity()).toBe(false);
  });

  it('form reset restores defaultValue', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(
      inForm({ defaultValue: [['vue']], onValueChange, label: <ValueText /> }),
    );
    // Unchanged: the reset keeps the value.
    act(() => theForm().reset());
    await act(settle);
    expect(formValue(theForm())).toEqual(['vue']);
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(formValue(theForm())).toEqual(['nodejs']);
    act(() => theForm().reset());
    await act(settle);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['vue']],
      expect.objectContaining({ reason: 'reset' }),
    );
    expect(trigger()).toHaveTextContent('Vue');
    expect(formValue(theForm())).toEqual(['vue']);
    unmount();
    render(inForm({ multiple: true, defaultValue: [['react']] }));
    await click(trigger());
    await click(option('SQL'));
    expect(formValue(theForm())).toEqual(['react', 'sql']);
    act(() => theForm().reset());
    await act(settle);
    expect(formValue(theForm())).toEqual(['react']);
  });

  it('fieldset disabled disables the trigger', async () => {
    render(
      <fieldset>
        <Fixture field={<HiddenSelect />} />
      </fieldset>,
    );
    const fieldset = query(document, 'fieldset', HTMLFieldSetElement);
    act(() => {
      fieldset.disabled = true;
    });
    await act(settle);
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveAttribute('data-disabled');
    await click(trigger());
    pressOn(trigger(), 'Enter');
    pressOn(trigger(), 'ArrowRight');
    await act(settle);
    expect(listbox()).toBe(null);
    expect(trigger()).toHaveAttribute('data-placeholder-shown');
    act(() => {
      fieldset.disabled = false;
    });
    await act(settle);
    expect(trigger()).not.toHaveAttribute('data-disabled');
    await click(trigger());
    expect(listbox()).not.toBe(null);
  });

  it('hidden select keeps a selected value the search hides', async () => {
    const filter = (query: string) =>
      ITEMS.filter(node => node.label.toLowerCase().includes(query));
    const { rerender } = render(inForm({ defaultValue: [['python']] }));
    // The content is not mounted yet: the value comes from items().
    expect(listbox()).toBe(null);
    expect(formValue(theForm())).toEqual(['python']);
    await click(trigger());
    rerender(inForm({ defaultValue: [['python']], list: filter('ja') }));
    await act(settle);
    expect(screen.queryByRole('option', { name: /^Python/ })).toBe(null);
    expect(formValue(theForm())).toEqual(['python']);
    expect(hiddenSelect().options[0]).toHaveTextContent('Python');
  });

  it('clear trigger clears and focuses the trigger', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(
      <Fixture
        defaultValue={[['vue']]}
        onValueChange={onValueChange}
        field={<ClearTrigger>×</ClearTrigger>}
      />,
    );
    const clear = screen.getByRole('button', { name: 'Clear value' });
    expect(clear).toHaveAttribute('type', 'button');
    expect(clear).not.toHaveAttribute('hidden');
    await click(clear);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'clear-press' }),
    );
    expect(document.activeElement).toBe(trigger());
    expect(clear).toHaveAttribute('hidden');
    expect(trigger()).toHaveAttribute('data-placeholder-shown');
    unmount();
    // Open: a press on it clears and leaves the popup open (Zag keeps it out of outside presses).
    render(<Fixture multiple defaultValue={[['vue']]} field={<ClearTrigger>×</ClearTrigger>} />);
    await click(trigger());
    await pressOutside(screen.getByRole('button', { name: 'Clear value' }));
    expect(listbox()).not.toBe(null);
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    expect(document.activeElement).toBe(trigger());
  });

  it('value text shows labels and the placeholder', async () => {
    const { unmount } = render(<Fixture label={<ValueText placeholder='Pick one' />} />);
    expect(trigger()).toHaveTextContent('Pick one');
    act(() => trigger().focus());
    await press(['ArrowRight']);
    expect(trigger()).toHaveTextContent(/^React$/);
    unmount();
    // Multiple: the labels from items(), joined as DS Select (Zag `stringifyItems`) joins them.
    const { unmount: unmountMultiple } = render(
      <Fixture
        multiple
        defaultValue={[['react'], ['sql']]}
        label={<ValueText placeholder='Pick' />}
      />,
    );
    expect(trigger()).toHaveTextContent(/^React, SQL$/);
    unmountMultiple();
    render(
      <Fixture
        multiple
        defaultValue={[['react'], ['sql']]}
        label={<ValueText formatValue={labels => `${labels.length} selected`} />}
      />,
    );
    expect(trigger()).toHaveTextContent(/^2 selected$/);
  });
});

const APPLY = (
  <div>
    <CancelTrigger>Cancel</CancelTrigger>
    <ApplyTrigger>Apply</ApplyTrigger>
  </div>
);
const button = (name: string) => screen.getByRole('button', { name });
const inApply = (props: FixtureProps) => (
  <form aria-label='Form'>
    <Fixture
      name='framework'
      label={<ValueText placeholder='Pick' />}
      field={
        <>
          <HiddenSelect />
          <ClearTrigger>×</ClearTrigger>
        </>
      }
      footer={APPLY}
      {...props}
    />
  </form>
);

describe('select primitive, apply commit', () => {
  it('rendering an apply part switches to the draft', async () => {
    const onValueChange = rs.fn();
    render(inApply({ defaultValue: [['vue']], onValueChange }));
    await click(trigger());
    await click(option('React'));
    // The options show the draft; the trigger and the form keep the committed value (R23).
    expect(option('React')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('data-state', 'checked');
    expect(option('React').querySelector('[hidden]')).toBe(null);
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent(/^Vue$/);
    expect(formValue(theForm())).toEqual(['vue']);
    // Clearing commits at once and empties the draft too.
    await pressOutside(button('Clear value'));
    expect(lastValue(onValueChange)).toEqual([]);
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
    expect(listbox()).not.toBe(null);
  });

  it('select edits the draft and keeps the popup open', async () => {
    const { unmount } = render(inApply({ defaultValue: [['vue']], closeOnSelect: true }));
    await click(trigger());
    await click(option('Python'));
    expect(listbox()).not.toBe(null);
    expect(option('Python')).toHaveAttribute('aria-selected', 'true');
    // Enter picks into the draft too (a click does not move the highlight from Vue).
    await press(['ArrowDown', 'Enter']);
    expect(highlighted()).toBe('Node.js');
    expect(option('Node.js')).toHaveAttribute('aria-selected', 'true');
    expect(option('Python')).toHaveAttribute('aria-selected', 'false');
    expect(listbox()).not.toBe(null);
    // Enter with no option highlighted does not close either.
    await press(['Escape']);
    await openByKey('Alt+ArrowDown');
    await press(['Enter']);
    expect(listbox()).not.toBe(null);
    unmount();
    // Multiple: picks toggle in the draft.
    render(inApply({ multiple: true, defaultValue: [['vue']] }));
    await click(trigger());
    await click(option('React'));
    await click(option('Vue'));
    expect(option('React')).toHaveAttribute('aria-selected', 'true');
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    expect(formValue(theForm())).toEqual(['vue']);
    expect(listbox()).not.toBe(null);
  });

  it('apply commits once with reason apply and closes', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(inApply({ multiple: true, defaultValue: [['vue']], onValueChange, onOpenChange }));
    await click(trigger());
    await click(option('React'));
    await click(option('SQL'));
    // From the keyboard: Tab to Apply, then Enter clicks it.
    act(() => listbox()?.focus());
    await press(['Tab', 'Tab']);
    expect(document.activeElement).toBe(button('Apply'));
    await press(['Enter']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['vue'], ['react'], ['sql']],
      expect.objectContaining({ reason: 'action' }),
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'action' }),
    );
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(trigger()).toHaveTextContent(/^Vue, React, SQL$/);
    expect(formValue(theForm())).toEqual(['vue', 'react', 'sql']);
    // An untouched draft applies as no change.
    await click(trigger());
    await click(button('Apply'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(listbox()).toBe(null);
  });

  it('dismissing drops the draft', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(inApply({ defaultValue: [['vue']], onValueChange, onOpenChange }));
    const dirty = async () => {
      await click(trigger());
      expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
      await click(option('React'));
      expect(option('React')).toHaveAttribute('aria-selected', 'true');
    };
    await dirty();
    await press(['Escape']);
    expect(listbox()).toBe(null);
    await dirty();
    await pressOutside(screen.getByRole('button', { name: 'after' }));
    expect(listbox()).toBe(null);
    await dirty();
    await click(button('Cancel'));
    expect(listbox()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'action' }),
    );
    expect(document.activeElement).toBe(trigger());
    // Reopening starts from the committed value.
    await click(trigger());
    expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('closing drops the draft while an apply part outside the content stays mounted', async () => {
    const draft = rs.fn();
    function Probe() {
      draft(useSelectState(state => state.draft));
      return null;
    }
    render(
      <Fixture
        defaultValue={[['vue']]}
        field={
          <>
            <ApplyTrigger>Apply</ApplyTrigger>
            <Probe />
          </>
        }
      />,
    );
    expect(draft).toHaveBeenLastCalledWith(null);
    await click(trigger());
    expect(draft).toHaveBeenLastCalledWith([['vue']]);
    await click(option('React'));
    await press(['Escape']);
    expect(draft).toHaveBeenLastCalledWith(null);
    // Closed, the trigger's value keys commit at once (R24).
    await press(['ArrowRight']);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await click(trigger());
    expect(option('Node.js')).toHaveAttribute('aria-selected', 'true');
  });

  it('Enter on a focusable that is not a button picks the highlighted option', async () => {
    const onValueChange = rs.fn();
    const outer = rs.fn();
    // A ScrollArea viewport-like tab stop after the options (DS WithFooter, measured).
    render(
      <div onKeyDown={outer}>
        <Fixture
          onValueChange={onValueChange}
          footer={
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the measured ScrollArea viewport stop
            <div tabIndex={0} data-testid='viewport' />
          }
        />
      </div>,
    );
    await openByKey('ArrowDown');
    expect(highlighted()).toBe('React');
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByTestId('viewport'));
    outer.mockClear();
    await press(['Enter']);
    expect(lastValue(onValueChange)).toEqual([['react']]);
    expect(listbox()).toBe(null);
    // Stopped at the content, as Zag's keymap.
    expect(outer).not.toHaveBeenCalled();
  });

  it('canceled onValueChange on apply keeps the popup open and the draft', async () => {
    render(
      inApply({ defaultValue: [['vue']], onValueChange: (_value, details) => details.cancel() }),
    );
    await click(trigger());
    await click(option('React'));
    await click(button('Apply'));
    expect(listbox()).not.toBe(null);
    expect(option('React')).toHaveAttribute('aria-selected', 'true');
    expect(trigger()).toHaveTextContent(/^Vue$/);
  });

  it('unmounting the apply part returns to immediate commit', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(inApply({ defaultValue: [['vue']], onValueChange }));
    await click(trigger());
    await click(option('React'));
    // The dirty draft is dropped: the options show the committed value again.
    rerender(inApply({ defaultValue: [['vue']], onValueChange, footer: null }));
    expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
    await click(option('Python'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['python']],
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(listbox()).toBe(null);
  });
});

// FilterCascade's Region tree, as measured.
const TREE: PathNode[] = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'amsterdam', label: 'Amsterdam' },
      { value: 'frankfurt', label: 'Frankfurt' },
    ],
  },
  {
    value: 'us',
    label: 'United States',
    children: [
      { value: 'virginia', label: 'Virginia' },
      { value: 'oregon', label: 'Oregon' },
    ],
  },
  { value: 'singapore', label: 'Singapore' },
];
const tree = () => TREE;

function Levels() {
  const { levels } = useSelectLevels();
  return levels.map(level => (
    <Level key={level.parent ?? ''} parent={level.parent} data-status={level.status}>
      {level.status === 'error' ? (
        <RetryTrigger parent={level.parent ?? ''}>Retry</RetryTrigger>
      ) : null}
      {[...(level.parentItem ? [level.parentItem] : []), ...level.items].map(node => (
        <Item key={node.value} value={node.value} disabled={node.disabled}>
          <ItemText>{node.label}</ItemText>
          <ItemIndicator />
        </Item>
      ))}
    </Level>
  ));
}

type NestedProps = Partial<ComponentProps<typeof Root>> & {
  /** Search results, rendered flat in place of the levels. */
  results?: PathNode[];
  /** Parts next to the trigger: a hidden select. */
  field?: ReactNode;
};

function NestedFixture({ results, field, ...props }: NestedProps) {
  return (
    <Root items={tree} {...props}>
      <Trigger aria-label='Region'>Region</Trigger>
      {field}
      <Portal>
        <Positioner>
          <Content>
            {results ? (
              results.map(node => (
                <Item key={node.value} value={node.value}>
                  <ItemText>{node.label}</ItemText>
                </Item>
              ))
            ) : (
              <Levels />
            )}
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const region = () => screen.getByRole('combobox', { name: 'Region' });
const treeitem = (name: string) => screen.getByRole('treeitem', { name });
const active = () => {
  const id = listbox()?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};
async function openRegion(key = 'ArrowDown') {
  act(() => region().focus());
  await press([key]);
}

describe('select primitive, nested levels', () => {
  it('ArrowRight on a branch opens its level and highlights its first item; ArrowLeft returns', async () => {
    render(<NestedFixture />);
    await openRegion();
    expect(active()).toBe('Europe');
    const europe = treeitem('Europe');
    const groups = screen.getAllByRole('group');
    // The tree's levels are on its items; ARIA allows none on a group.
    expect(listbox()).toHaveAttribute('role', 'tree');
    expect(region()).toHaveAttribute('aria-haspopup', 'tree');
    expect(groups.map(group => group.getAttribute('aria-level'))).toEqual([null, null]);
    expect(europe).toHaveAttribute('aria-level', '1');
    expect(treeitem('Frankfurt')).toHaveAttribute('aria-level', '2');
    expect(europe).toHaveAttribute('aria-haspopup', 'menu');
    expect(europe).toHaveAttribute('aria-expanded', 'true');
    expect(europe).toHaveAttribute('aria-controls', groups[1]?.id);
    expect(treeitem('United States')).toHaveAttribute('aria-expanded', 'false');
    expect(treeitem('Singapore')).not.toHaveAttribute('aria-haspopup');
    expect(treeitem('Singapore')).not.toHaveAttribute('aria-expanded');
    await press(['ArrowRight']);
    expect(active()).toBe('Amsterdam');
    expect(europe).toHaveAttribute('data-highlighted');
    await press(['ArrowDown', 'ArrowDown', 'End']);
    expect(active()).toBe('Frankfurt');
    await press(['Home']);
    expect(active()).toBe('Amsterdam');
    await press(['ArrowLeft']);
    expect(active()).toBe('Europe');
    await press(['ArrowDown']);
    expect(active()).toBe('United States');
    expect(screen.queryByRole('treeitem', { name: 'Amsterdam' })).toBe(null);
    expect(treeitem('Oregon')).toBeInTheDocument();
    // Measured: no typeahead in a level.
    await press(['s']);
    expect(active()).toBe('United States');
    await press(['ArrowLeft']);
    expect(region()).toHaveAttribute('aria-expanded', 'false');
    expect(region()).toHaveFocus();
  });

  it('hover opens a level as measured', async () => {
    render(<NestedFixture />);
    await openRegion('Alt+ArrowDown');
    expect(active()).toBe(null);
    fireEvent.pointerMove(treeitem('Europe'), mouse);
    expect(active()).toBe('Europe');
    // A leaf keeps its parent highlighted: it only gets a CSS hover.
    fireEvent.pointerMove(treeitem('Frankfurt'), mouse);
    expect(active()).toBe('Europe');
    expect(treeitem('Frankfurt')).not.toHaveAttribute('data-highlighted');
    fireEvent.pointerMove(treeitem('United States'), mouse);
    expect(active()).toBe('United States');
    expect(screen.queryByRole('treeitem', { name: 'Frankfurt' })).toBe(null);
    // A leaf at the root clears the highlight and closes the open level.
    fireEvent.pointerMove(treeitem('Singapore'), mouse);
    expect(active()).toBe(null);
    expect(screen.getAllByRole('group')).toHaveLength(1);
  });

  it('leaf select stores the root-first path', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(<NestedFixture onValueChange={onValueChange} />);
    await openRegion();
    await press(['ArrowRight', 'ArrowDown', 'Enter']);
    await act(settle);
    expect(lastValue(onValueChange)).toEqual([['europe', 'frankfurt']]);
    expect(region()).toHaveAttribute('aria-expanded', 'false');
    expect(region()).toHaveFocus();
    // Space does what Enter does (R9: the cascade's Space no-op is a Zag bug).
    await openRegion();
    expect(active()).toBe('Frankfurt');
    await press(['ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space']);
    await act(settle);
    expect(lastValue(onValueChange)).toEqual([['us', 'virginia']]);
    unmount();
    const onClick = rs.fn();
    render(<NestedFixture onValueChange={onClick} />);
    await click(region());
    fireEvent.pointerMove(treeitem('Europe'), mouse);
    await click(treeitem('Amsterdam'));
    expect(lastValue(onClick)).toEqual([['europe', 'amsterdam']]);
  });

  it('branch is not selectable unless allowParentSelection', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(<NestedFixture onValueChange={onValueChange} />);
    await openRegion();
    await press(['Enter']);
    await act(settle);
    expect(active()).toBe('Amsterdam');
    await press(['ArrowLeft', 'Space']);
    await act(settle);
    expect(active()).toBe('Amsterdam');
    await click(treeitem('United States'));
    expect(active()).toBe('United States');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).toHaveAttribute('data-state', 'open');
    unmount();
    const onParent = rs.fn();
    render(<NestedFixture allowParentSelection onValueChange={onParent} />);
    await openRegion();
    await press(['Enter']);
    await act(settle);
    expect(lastValue(onParent)).toEqual([['europe']]);
    // Measured: a picked branch never closes.
    expect(listbox()).toHaveAttribute('data-state', 'open');
    expect(active()).toBe('Europe');
    expect(treeitem('Europe')).toHaveAttribute('data-state', 'checked');
  });

  it('multiple: a branch is indeterminate with some leaves, checked with all', async () => {
    render(<NestedFixture multiple defaultValue={[['us', 'virginia']]} />);
    await openRegion();
    expect(listbox()).toHaveAttribute('aria-multiselectable', 'true');
    expect(active()).toBe('Virginia');
    expect(treeitem('United States')).toHaveAttribute('data-state', 'indeterminate');
    expect(treeitem('Europe')).toHaveAttribute('data-state', 'unchecked');
    await click(treeitem('Oregon'));
    expect(treeitem('United States')).toHaveAttribute('data-state', 'checked');
    expect(treeitem('Oregon')).toHaveAttribute('aria-selected', 'true');
    expect(listbox()).toHaveAttribute('data-state', 'open');
    await click(treeitem('Virginia'));
    expect(treeitem('United States')).toHaveAttribute('data-state', 'indeterminate');
    expect(treeitem('Virginia')).toHaveAttribute('data-state', 'unchecked');
  });

  it('controlled value change re-opens on the new path', async () => {
    const { rerender } = render(<NestedFixture value={[['europe', 'frankfurt']]} />);
    await openRegion();
    expect(active()).toBe('Frankfurt');
    await press(['Escape']);
    rerender(<NestedFixture value={[['us', 'oregon']]} />);
    await openRegion();
    expect(active()).toBe('Oregon');
    expect(treeitem('United States')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('treeitem', { name: 'Frankfurt' })).toBe(null);
  });

  it('open with a value highlights along its path', async () => {
    render(<NestedFixture defaultValue={[['europe', 'frankfurt']]} />);
    await click(region());
    expect(active()).toBe('Frankfurt');
    expect(treeitem('Europe')).toHaveAttribute('data-highlighted');
    expect(treeitem('Frankfurt')).toHaveAttribute('data-highlighted');
    expect(treeitem('Frankfurt')).toHaveAttribute('data-state', 'checked');
    expect(treeitem('Amsterdam')).not.toHaveAttribute('data-highlighted');
    expect(treeitem('United States')).not.toHaveAttribute('data-highlighted');
  });

  it('search results select their full path', async () => {
    const results = [
      { value: 'frankfurt', label: 'Frankfurt' },
      { value: 'us', label: 'United States' },
    ];
    const onValueChange = rs.fn();
    const { unmount } = render(<NestedFixture results={results} onValueChange={onValueChange} />);
    await openRegion();
    expect(active()).toBe('Frankfurt');
    // Flat results are options, as in flat mode.
    expect(screen.getAllByRole('option')).toHaveLength(2);
    await press(['Enter']);
    await act(settle);
    // R10: the full path, not Zag's one-element value.
    expect(lastValue(onValueChange)).toEqual([['europe', 'frankfurt']]);
    // A branch result is a leaf of the search list, as FilterCascade's: it is picked and closes,
    // without allowParentSelection too (measured).
    await openRegion();
    await click(screen.getByRole('option', { name: 'United States' }));
    expect(lastValue(onValueChange)).toEqual([['us']]);
    expect(listbox()).toBe(null);
    unmount();
    const onParent = rs.fn();
    render(<NestedFixture allowParentSelection results={results} onValueChange={onParent} />);
    await openRegion();
    await click(screen.getByRole('option', { name: 'United States' }));
    expect(lastValue(onParent)).toEqual([['us']]);
  });

  it('a search list in the top Level: its matches are leaf treeitems that pick their full path', async () => {
    // FilterCascade's search list: one level of treeitems, a branch match a leaf too.
    function SearchLevel() {
      const found = useSelectState((_state, api) => api.results());
      return (
        <Level parent={null}>
          {(found ?? []).map(match => (
            <Item key={match.value} value={match.value}>
              <ItemText>{match.labels.at(-1)}</ItemText>
            </Item>
          ))}
        </Level>
      );
    }
    function LevelCount() {
      const { levels } = useSelectLevels();
      return <output data-testid='levels'>{levels.length}</output>;
    }
    const onValueChange = rs.fn();
    render(
      <Root items={tree} search={() => ({ query: 'u' })} onValueChange={onValueChange}>
        <Trigger aria-label='Region'>Region</Trigger>
        <LevelCount />
        <Portal>
          <Positioner>
            <Content>
              <SearchLevel />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openRegion();
    expect(active()).toBe('Europe');
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getByTestId('levels')).toHaveTextContent('1');
    const europe = treeitem('Europe');
    expect(europe).not.toHaveAttribute('aria-expanded');
    expect(europe).not.toHaveAttribute('aria-haspopup');
    expect(europe).toHaveAttribute('data-type', 'leaf');
    // ArrowRight opens nothing.
    await press(['ArrowRight']);
    expect(active()).toBe('Europe');
    expect(screen.getByTestId('levels')).toHaveTextContent('1');
    // Only the match itself is highlighted, not its ancestor in the list.
    await press(['ArrowDown']);
    expect(active()).toBe('Frankfurt');
    expect(europe).not.toHaveAttribute('data-highlighted');
    // Hovering a leaf match keeps its own highlight.
    fireEvent.pointerMove(treeitem('United States'), { pointerType: 'mouse' });
    expect(active()).toBe('United States');
    await press(['ArrowUp', 'Enter']);
    await act(settle);
    // R10: the full path.
    expect(lastValue(onValueChange)).toEqual([['europe', 'frankfurt']]);
    await openRegion();
    await click(treeitem('United States'));
    expect(lastValue(onValueChange)).toEqual([['us']]);
    expect(listbox()).toBe(null);
  });

  it('with parent rows, a picked branch is checked as a search match (its parent row is not there)', async () => {
    function SearchLevel() {
      const found = useSelectState((_state, api) => api.results());
      return (
        <Level parent={null}>
          {(found ?? []).map(match => (
            <Item key={match.value} value={match.value}>
              <ItemText>{match.labels.at(-1)}</ItemText>
            </Item>
          ))}
        </Level>
      );
    }
    render(
      <Root
        items={tree}
        search={() => ({ query: 'u' })}
        parentLabel={() => 'All'}
        defaultValue={[['us']]}
      >
        <Trigger aria-label='Region'>Region</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <SearchLevel />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openRegion();
    expect(treeitem('United States')).toHaveAttribute('data-state', 'checked');
    expect(treeitem('Europe')).toHaveAttribute('data-state', 'unchecked');
  });

  it('right to left swaps the arrows', async () => {
    render(
      <div dir='rtl'>
        <NestedFixture />
      </div>,
    );
    await openRegion();
    await press(['ArrowLeft']);
    expect(active()).toBe('Amsterdam');
    await press(['ArrowRight']);
    expect(active()).toBe('Europe');
    // The arrow back closes at the top.
    await press(['ArrowRight']);
    expect(region()).toHaveAttribute('aria-expanded', 'false');
    expect(region()).toHaveFocus();
  });

  it('checkPattern combobox with levels gives 0 problems', async () => {
    const { container } = render(<NestedFixture />);
    expect(await patternProblems(container, 'combobox', { act })).toEqual([]);
  });
});

describe('select primitive, nested fix round', () => {
  it('double-click on an item closes (measured)', async () => {
    const onValueChange = rs.fn();
    render(<NestedFixture allowParentSelection onValueChange={onValueChange} />);
    await openRegion();
    await click(treeitem('Europe'));
    expect(region()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.doubleClick(treeitem('Europe'));
    await act(settle);
    expect(region()).toHaveAttribute('aria-expanded', 'false');
    expect(lastValue(onValueChange)).toEqual([['europe']]);
    expect(region()).toHaveFocus();
  });

  it('multiple with allowParentSelection: a branch replaces its selected descendants', async () => {
    const onValueChange = rs.fn();
    render(
      <NestedFixture
        multiple
        allowParentSelection
        defaultValue={[['europe', 'amsterdam'], ['singapore'], ['europe', 'frankfurt']]}
        onValueChange={onValueChange}
      />,
    );
    await openRegion();
    fireEvent.pointerMove(treeitem('Europe'), mouse);
    await click(treeitem('Europe'));
    expect(lastValue(onValueChange)).toEqual([['singapore'], ['europe']]);
  });

  it('multiple with allowParentSelection: a leaf replaces its selected branch', async () => {
    const onValueChange = rs.fn();
    render(
      <NestedFixture
        multiple
        allowParentSelection
        defaultValue={[['us'], ['singapore']]}
        onValueChange={onValueChange}
      />,
    );
    await openRegion();
    fireEvent.pointerMove(treeitem('United States'), mouse);
    await click(treeitem('Oregon'));
    expect(lastValue(onValueChange)).toEqual([['singapore'], ['us', 'oregon']]);
  });

  it('item text and indicator are highlighted along the open path', async () => {
    render(
      <Root items={tree} defaultValue={[['europe', 'frankfurt']]} data-testid='region'>
        <Trigger aria-label='Region'>Region</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Levels />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await click(region());
    const part = (name: string, slot: string) =>
      within(treeitem(name)).getByTestId(`region--${slot}`);
    for (const slot of ['item-text', 'item-indicator']) {
      expect(part('Europe', slot)).toHaveAttribute('data-highlighted');
      expect(part('Frankfurt', slot)).toHaveAttribute('data-highlighted');
      expect(part('Amsterdam', slot)).not.toHaveAttribute('data-highlighted');
    }
  });

  it('checkPattern combobox with levels right to left, popup portalled, gives 0 problems', async () => {
    const { container } = render(
      <div dir='rtl'>
        <NestedFixture />
      </div>,
    );
    expect(await patternProblems(container, 'combobox', { act })).toEqual([]);
  });
});

// Three levels deep, for a value that changes while levels 2 and 3 are open.
const DEEP: PathNode[] = [
  {
    value: 'a',
    label: 'A',
    children: [
      {
        value: 'a1',
        label: 'A1',
        children: [
          { value: 'a1x', label: 'A1x' },
          { value: 'a1y', label: 'A1y' },
        ],
      },
    ],
  },
  {
    value: 'b',
    label: 'B',
    children: [
      {
        value: 'b1',
        label: 'B1',
        children: [
          { value: 'b1x', label: 'B1x' },
          { value: 'b1y', label: 'B1y' },
        ],
      },
    ],
  },
];
const deep = () => DEEP;

function GroupedFixture({ showFirst }: { showFirst: boolean }) {
  const group = (label: ReactNode, nodes: PathNode[]) => (
    <ItemGroup>
      <ItemGroupLabel>{label}</ItemGroupLabel>
      {nodes.map(node => (
        <Item key={node.value} value={node.value}>
          <ItemText>{node.label}</ItemText>
        </Item>
      ))}
    </ItemGroup>
  );
  return (
    <Root items={items}>
      <Trigger aria-label='Framework'>Choose</Trigger>
      <Portal>
        <Positioner>
          <Content>
            {group(
              <>
                Frontend <button type='button'>Clear all</button>
              </>,
              showFirst ? ITEMS.slice(0, 2) : [],
            )}
            {group('Backend', ITEMS.slice(3, 5))}
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

describe('select primitive, final review', () => {
  it('Tab stops start at the first option in document order after a search shows it again', async () => {
    const { rerender } = render(<GroupedFixture showFirst />);
    await openByKey();
    // The Frontend options unmount, then register again after the Backend ones.
    rerender(<GroupedFixture showFirst={false} />);
    await act(settle);
    rerender(<GroupedFixture showFirst />);
    await act(settle);
    act(() => listbox()?.focus());
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear all' }));
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
  });

  it("the portalled positioner carries the trigger's direction, so levels open where the arrow points", async () => {
    const { unmount } = render(
      <div dir='rtl'>
        <NestedFixture />
      </div>,
    );
    await openRegion();
    expect(listbox()?.closest('[dir]')).toHaveAttribute('dir', 'rtl');
    unmount();
    render(<NestedFixture />);
    await openRegion();
    expect(listbox()?.closest('[dir]')).toHaveAttribute('dir', 'ltr');
  });

  it('a controlled value change with three levels open re-opens on the new path (Focus 4)', async () => {
    const value = (path: string[]) => [path];
    const { rerender } = render(<NestedFixture items={deep} value={value(['a', 'a1', 'a1y'])} />);
    await openRegion();
    expect(active()).toBe('A1y');
    const levels = () =>
      screen
        .getAllByRole('group')
        .map(g => g.querySelector('[role=treeitem]')?.getAttribute('aria-level'));
    expect(levels()).toEqual(['1', '2', '3']);
    rerender(<NestedFixture items={deep} value={value(['b', 'b1', 'b1x'])} />);
    await act(settle);
    await press(['Escape']);
    await openRegion();
    expect(active()).toBe('B1x');
    expect(levels()).toEqual(['1', '2', '3']);
    expect(screen.queryByRole('treeitem', { name: 'A1y' })).toBe(null);
    await press(['ArrowLeft']);
    expect(active()).toBe('B1');
    await press(['ArrowLeft']);
    expect(active()).toBe('B');
  });

  it('R31: closed nested trigger side arrows, Home and End walk the leaves in tree order', async () => {
    const onValueChange = rs.fn();
    render(<NestedFixture onValueChange={onValueChange} />);
    act(() => region().focus());
    const walked: unknown[] = [];
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'End', 'ArrowLeft', 'Home']) {
      await press([key]);
      walked.push(lastValue(onValueChange));
    }
    expect(walked).toEqual([
      [['europe', 'amsterdam']],
      [['europe', 'frankfurt']],
      [['us', 'virginia']],
      [['singapore']],
      [['us', 'oregon']],
      [['europe', 'amsterdam']],
    ]);
    expect(listbox()).toBe(null);
  });

  it('R37: Tab and Shift+Tab stay in the open levels', async () => {
    render(<NestedFixture />);
    await openRegion();
    await press(['ArrowRight', 'Tab']);
    expect(document.activeElement).toBe(listbox());
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(listbox());
    expect(listbox()).toHaveAttribute('data-state', 'open');
    expect(active()).toBe('Amsterdam');
  });

  it('form reset restores defaultValue in nested mode (Focus 5)', async () => {
    const nestedForm = (props: NestedProps) => (
      <form aria-label='Form'>
        <NestedFixture name='region' field={<HiddenSelect />} {...props} />
      </form>
    );
    const regionValue = () => new FormData(theForm()).getAll('region');
    const { unmount } = render(nestedForm({ defaultValue: [['europe', 'frankfurt']] }));
    expect(regionValue()).toEqual(['frankfurt']);
    act(() => region().focus());
    await press(['ArrowRight']);
    expect(regionValue()).toEqual(['virginia']);
    act(() => theForm().reset());
    await act(settle);
    expect(regionValue()).toEqual(['frankfurt']);
    unmount();
    render(nestedForm({ multiple: true, defaultValue: [['us', 'virginia']] }));
    await openRegion();
    await click(treeitem('Oregon'));
    expect(regionValue()).toEqual(['virginia', 'oregon']);
    act(() => theForm().reset());
    await act(settle);
    expect(regionValue()).toEqual(['virginia']);
  });
});

describe('select primitive, parked step 5 gaps', () => {
  it('controlled value change re-seeds an untouched draft', async () => {
    const { rerender } = render(inApply({ value: [['vue']] }));
    await click(trigger());
    rerender(inApply({ value: [['react']] }));
    expect(option('React')).toHaveAttribute('aria-selected', 'true');
    expect(option('Vue')).toHaveAttribute('aria-selected', 'false');
    // Re-seeded: the next controlled change carries on into the draft too.
    rerender(inApply({ value: [['sql']] }));
    expect(option('SQL')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
  });

  it('an edited draft survives a controlled value change', async () => {
    const { rerender } = render(inApply({ value: [['vue']] }));
    await click(trigger());
    await click(option('Python'));
    rerender(inApply({ value: [['react']] }));
    expect(option('Python')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
  });

  it('positioner dir follows the trigger on every open, and a given dir wins', async () => {
    // An exit animation keeps the positioner in the page between opens.
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=listbox][data-state="closed"] { animation-name: fade-out; }';
    const { container, unmount } = render(
      <div dir='rtl'>
        <Fixture />
      </div>,
    );
    const positioner = () => listbox()?.parentElement;
    await click(trigger());
    expect(positioner()).toHaveAttribute('dir', 'rtl');
    await press(['Escape']);
    ofType(container.firstChild, HTMLElement).dir = 'ltr';
    await click(trigger());
    expect(positioner()).toHaveAttribute('dir', 'ltr');
    unmount();
    render(
      <Root items={items}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner dir='rtl'>
            <Content>
              <Item value='react'>React</Item>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await click(trigger());
    await press(['Escape']);
    await click(trigger());
    expect(positioner()).toHaveAttribute('dir', 'rtl');
  });

  it('hidden select is visually hidden in server markup', () => {
    const html = renderToString(
      <Root items={items} name='framework' defaultValue={[['vue']]}>
        <HiddenSelect />
      </Root>,
    );
    expect(html).toMatch(/<select[^>]*style="[^"]*position:absolute/);
  });

  it('form reset restores the first value as Zag, whatever other listeners do', async () => {
    const onValueChange = rs.fn();
    render(inForm({ defaultValue: [['vue']], onValueChange }));
    act(() => trigger().focus());
    await press(['ArrowRight']);
    theForm().addEventListener('reset', event => event.preventDefault(), { capture: true });
    act(() => theForm().reset());
    await act(settle);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [['vue']],
      expect.objectContaining({ reason: 'reset' }),
    );
  });

  it('unmounting the apply part while closed writes nothing', async () => {
    let renders = 0;
    const Count = () => {
      useSelectState(state => state);
      // oxlint-disable-next-line react/globals -- the probe counts renders for the test
      renders += 1;
      return null;
    };
    const { rerender } = render(inApply({ defaultValue: [['vue']], field: <Count /> }));
    await click(trigger());
    await press(['Escape']);
    await act(settle);
    const before = renders;
    rerender(inApply({ defaultValue: [['vue']], field: <Count />, footer: null }));
    // The rerender itself renders Count once; no store change renders it again.
    expect(renders - before).toBe(1);
  });

  it('toggling multiple keeps every selected option selected in the hidden select', async () => {
    const value = [['react'], ['sql']];
    const { rerender } = render(inForm({ multiple: true, value }));
    expect(formValue(theForm())).toEqual(['react', 'sql']);
    rerender(inForm({ multiple: false, value }));
    rerender(inForm({ multiple: true, value }));
    expect(formValue(theForm())).toEqual(['react', 'sql']);
  });
});

// FilterCascade's lazy Region tree: Europe and the US load their levels, Frankfurt loads one more,
// and the US loads none (so it turns into a leaf).
const LAZY: PathNode[] = [
  { value: 'europe', label: 'Europe', lazy: true },
  { value: 'us', label: 'United States', lazy: true },
  { value: 'singapore', label: 'Singapore' },
];
const lazyTree = () => LAZY;
const LOADS: Record<string, PathNode[]> = {
  europe: [
    { value: 'amsterdam', label: 'Amsterdam' },
    { value: 'frankfurt', label: 'Frankfurt', lazy: true },
  ],
  frankfurt: [{ value: 'fra1', label: 'FRA1' }],
  us: [],
};
const loadNow = (value: string) => LOADS[value] ?? [];

// A load each test settles by hand, by key.
function manualLoads() {
  const pending = new Map<string, { resolve: () => void; reject: () => void }>();
  const loadChildren = rs.fn(
    (value: string, _path: string[], _details: { signal: AbortSignal }) =>
      new Promise<PathNode[]>((resolve, reject) => {
        pending.set(value, { resolve: () => resolve(loadNow(value)), reject: () => reject() });
      }),
  );
  const settleLoad = async (value: string, ok = true) => {
    await act(async () => {
      const load = pending.get(value);
      if (ok) load?.resolve();
      else load?.reject();
    });
    await act(settle);
  };
  return { loadChildren, settleLoad };
}
const levelOf = (parent: string) =>
  document.getElementById(treeitem(parent).getAttribute('aria-controls') ?? '');

describe('select primitive, lazy levels', () => {
  it('highlighting a lazy branch loads it once with its root-first path', async () => {
    const loadChildren = rs.fn(loadNow);
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    expect(active()).toBe('Europe');
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(loadChildren.mock.calls[0]?.slice(0, 2)).toEqual(['europe', ['europe']]);
    await press(['ArrowRight', 'ArrowDown']);
    expect(active()).toBe('Frankfurt');
    expect(loadChildren.mock.lastCall?.slice(0, 2)).toEqual(['frankfurt', ['europe', 'frankfurt']]);
    await press(['ArrowUp', 'ArrowDown', 'ArrowLeft']);
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it('a highlighted search result loads nothing; once the search is gone its level loads', async () => {
    // FilterCascade's search list is not a level: highlighting a lazy branch there loads nothing.
    const loadChildren = rs.fn(loadNow);
    const results = [{ value: 'europe', label: 'Europe' }];
    const { rerender } = render(
      <NestedFixture items={lazyTree} loadChildren={loadChildren} results={results} />,
    );
    await openRegion();
    expect(active()).toBe('Europe');
    expect(loadChildren).not.toHaveBeenCalled();
    rerender(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await act(settle);
    expect(active()).toBe('Europe');
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(treeitem('Amsterdam')).toBeInTheDocument();
  });

  it('its level renders with status loading and aria-busy, then its items', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    const level = levelOf('Europe');
    expect(level).toHaveAttribute('role', 'group');
    expect(level).toHaveAttribute('data-status', 'loading');
    expect(level).toHaveAttribute('aria-busy', 'true');
    expect(level).toHaveAttribute('data-loading');
    expect(treeitem('Europe')).toHaveAttribute('data-loading');
    expect(treeitem('Europe')).toHaveAttribute('aria-haspopup', 'menu');
    await settleLoad('europe');
    expect(level).toHaveAttribute('data-status', 'ready');
    expect(level).not.toHaveAttribute('aria-busy');
    expect(level).not.toHaveAttribute('data-loading');
    expect(treeitem('Europe')).not.toHaveAttribute('data-loading');
    expect(treeitem('Amsterdam')).toBeInTheDocument();
  });

  it('ArrowRight on a loading branch keeps the highlight on it, and it stays after the load', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    await press(['ArrowRight']);
    expect(active()).toBe('Europe');
    await press(['Enter']);
    await act(settle);
    expect(active()).toBe('Europe');
    await settleLoad('europe');
    expect(active()).toBe('Europe');
    await press(['ArrowRight']);
    expect(active()).toBe('Amsterdam');
  });

  it('a failed level has status error; highlighting again does not reload; retry does', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    await settleLoad('europe', false);
    const level = levelOf('Europe');
    expect(level).toHaveAttribute('data-status', 'error');
    expect(level).toHaveAttribute('data-failed');
    expect(level).not.toHaveAttribute('aria-busy');
    expect(treeitem('Europe')).toHaveAttribute('data-failed');
    await press(['ArrowDown', 'ArrowUp']);
    expect(active()).toBe('Europe');
    expect(loadChildren.mock.calls.map(([value]) => value)).toEqual(['europe', 'us']);
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('type', 'button');
    await click(retry);
    expect(loadChildren.mock.calls.map(([value]) => value)).toEqual(['europe', 'us', 'europe']);
    expect(levelOf('Europe')).toHaveAttribute('aria-busy', 'true');
    await settleLoad('europe');
    expect(treeitem('Amsterdam')).toBeInTheDocument();
    expect(treeitem('Europe')).not.toHaveAttribute('data-failed');
  });

  it('a retry press the consumer prevents does not reload', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    const prevent = (event: { preventDefault(): void }) => event.preventDefault();
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    await settleLoad('europe', false);
    const retry = screen.getByRole('button', { name: 'Retry' });
    retry.addEventListener('click', prevent, { capture: true });
    await click(retry);
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it('a branch loaded empty becomes a leaf that a click picks', async () => {
    const onValueChange = rs.fn();
    render(<NestedFixture items={lazyTree} loadChildren={loadNow} onValueChange={onValueChange} />);
    await click(region());
    fireEvent.pointerMove(treeitem('United States'), mouse);
    expect(treeitem('United States')).not.toHaveAttribute('aria-haspopup');
    expect(screen.getAllByRole('group')).toHaveLength(1);
    await click(treeitem('United States'));
    expect(lastValue(onValueChange)).toEqual([['us']]);
    expect(listbox()).toBe(null);
  });

  it('loads the levels of a picked path one by one, and leaves() names its leaf', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    render(
      <NestedFixture
        items={lazyTree}
        loadChildren={loadChildren}
        defaultValue={[['europe', 'frankfurt', 'fra1']]}
        field={<ValueText data-testid='value' />}
      />,
    );
    const value = () => screen.getByTestId('value');
    expect(loadChildren.mock.calls.map(call => call.slice(0, 2))).toEqual([['europe', ['europe']]]);
    expect(value()).toHaveTextContent('fra1');
    await settleLoad('europe');
    expect(loadChildren.mock.calls.map(call => call.slice(0, 2))).toEqual([
      ['europe', ['europe']],
      ['frankfurt', ['europe', 'frankfurt']],
    ]);
    await settleLoad('frankfurt');
    expect(value()).toHaveTextContent('FRA1');
    expect(loadChildren).toHaveBeenCalledTimes(2);
    await click(region());
    expect(active()).toBe('FRA1');
  });

  it('loads a picked path whose items arrive after mount (R47)', async () => {
    const loadChildren = rs.fn(loadNow);
    const value = [['europe', 'frankfurt', 'fra1']];
    const none = () => [];
    const { rerender } = render(
      <NestedFixture items={none} loadChildren={loadChildren} defaultValue={value} />,
    );
    expect(loadChildren).not.toHaveBeenCalled();
    rerender(<NestedFixture items={lazyTree} loadChildren={loadChildren} defaultValue={value} />);
    await act(settle);
    expect(loadChildren.mock.calls.map(([key]) => key)).toEqual(['europe', 'frankfurt']);
  });

  it('a load finished while closed is shown on reopen without a second call', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    await openRegion();
    await press(['Escape']);
    expect(listbox()).toBe(null);
    await settleLoad('europe');
    await openRegion();
    expect(active()).toBe('Europe');
    expect(treeitem('Amsterdam')).toBeInTheDocument();
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it('unmount aborts a running load and ignores its result', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    const announced = rs.fn();
    const errors = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const warnings = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    setAnnouncer(announced);
    try {
      const { unmount } = render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
      await openRegion();
      const signal = loadChildren.mock.calls[0]?.[2].signal;
      expect(signal?.aborted).toBe(false);
      announced.mockClear();
      unmount();
      expect(signal?.aborted).toBe(true);
      await settleLoad('europe', false);
      expect(announced).not.toHaveBeenCalled();
      expect(errors).not.toHaveBeenCalled();
      expect(warnings).not.toHaveBeenCalled();
    } finally {
      setAnnouncer(undefined);
      errors.mockRestore();
      warnings.mockRestore();
    }
  });

  it('a disconnect drops the aborted loads from state.loads', async () => {
    const { loadChildren } = manualLoads();
    const Loads = () => (
      <output data-testid='loads'>
        {Object.keys(useSelectState(state => state.loads) ?? {}).join(' ')}
      </output>
    );
    const fixture = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <NestedFixture items={lazyTree} loadChildren={loadChildren} field={<Loads />} />
      </Activity>
    );
    const { rerender } = render(fixture('visible'));
    await openRegion();
    await press(['ArrowDown']);
    expect(screen.getByTestId('loads')).toHaveTextContent('europe us');
    rerender(fixture('hidden'));
    await act(settle);
    rerender(fixture('visible'));
    await act(settle);
    // Only the highlighted United States loads again; Europe's aborted load is gone.
    expect(screen.getByTestId('loads').textContent).toBe('us');
  });

  it('announces loading and the failure politely', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      const first = manualLoads();
      const { unmount } = render(
        <NestedFixture items={lazyTree} loadChildren={first.loadChildren} />,
      );
      await openRegion();
      expect(announced.mock.calls).toEqual([['Loading', 'polite']]);
      await first.settleLoad('europe', false);
      expect(announced.mock.lastCall).toEqual(['Couldn’t load Europe.', 'polite']);
      unmount();
      announced.mockClear();
      const second = manualLoads();
      const loadAnnouncement = (status: string, label: string) => `${status}: ${label}`;
      render(
        <NestedFixture
          items={lazyTree}
          loadChildren={second.loadChildren}
          loadAnnouncement={loadAnnouncement}
        />,
      );
      await openRegion();
      await second.settleLoad('europe', false);
      expect(announced.mock.calls).toEqual([
        ['loading: Europe', 'polite'],
        ['error: Europe', 'polite'],
      ]);
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('closed trigger arrows skip an unloaded branch', async () => {
    const onValueChange = rs.fn();
    render(<NestedFixture items={lazyTree} loadChildren={loadNow} onValueChange={onValueChange} />);
    act(() => region().focus());
    await press(['ArrowRight']);
    expect(lastValue(onValueChange)).toEqual([['singapore']]);
  });

  it('checkPattern combobox with a loading level gives 0 problems', async () => {
    const { loadChildren } = manualLoads();
    const { container } = render(<NestedFixture items={lazyTree} loadChildren={loadChildren} />);
    expect(await patternProblems(container, 'combobox', { act })).toEqual([]);
    expect(loadChildren).toHaveBeenCalled();
  });
});

const allOf = (branch: PathNode) => `All of ${branch.label}`;
const parentRow = (branch: string) => treeitem(`All of ${branch}`);

describe('select primitive, parent option row', () => {
  it('with parentLabel every branch level starts with its parent row', async () => {
    const { loadChildren, settleLoad } = manualLoads();
    const withLazy = () => [...TREE, { value: 'eu', label: 'EU lazy', lazy: true as const }];
    render(<NestedFixture items={withLazy} parentLabel={allOf} loadChildren={loadChildren} />);
    await openRegion();
    await press(['ArrowRight']);
    expect(active()).toBe('All of Europe');
    const level = levelOf('Europe');
    const rows = () => [...(level?.querySelectorAll('[role=treeitem]') ?? [])];
    expect(rows()[0]).toBe(parentRow('Europe'));
    expect(parentRow('Europe')).toHaveAttribute('data-parent', 'true');
    expect(parentRow('Europe')).not.toHaveAttribute('aria-haspopup');
    expect(treeitem('Amsterdam')).not.toHaveAttribute('data-parent');
    expect(parentRow('Europe')).toHaveAttribute('data-type', 'leaf');
    expect(treeitem('Amsterdam')).toHaveAttribute('data-type', 'leaf');
    expect(treeitem('Europe')).toHaveAttribute('data-type', 'branch');
    await press(['ArrowDown']);
    expect(active()).toBe('Amsterdam');
    await press(['ArrowLeft']);
    expect(active()).toBe('Europe');
    // A loading level keeps its parent row in the page (R44), and ArrowRight goes to it.
    await press(['End', 'ArrowRight']);
    const lazy = document.getElementById(listbox()?.getAttribute('aria-activedescendant') ?? '');
    expect(lazy?.isConnected).toBe(true);
    expect(lazy).toHaveAttribute('data-parent', 'true');
    expect(lazy?.closest('[role=group]')).toHaveAttribute('aria-busy', 'true');
    await settleLoad('eu', false);
    expect(lazy?.isConnected).toBe(true);
    expect(lazy?.closest('[role=group]')).toHaveAttribute('data-failed');
  });

  it('Enter on the parent row picks the branch path, closes, focuses the trigger', async () => {
    const onValueChange = rs.fn();
    render(<NestedFixture parentLabel={allOf} onValueChange={onValueChange} />);
    await openRegion();
    await press(['ArrowDown', 'ArrowRight', 'Enter']);
    await act(settle);
    expect(lastValue(onValueChange)).toEqual([['us']]);
    expect(listbox()).toBe(null);
    expect(region()).toHaveFocus();
  });

  it('a branch row only opens while parentLabel is set, allowParentSelection or not', async () => {
    for (const allowParentSelection of [false, true]) {
      const onValueChange = rs.fn();
      const { unmount } = render(
        <NestedFixture
          parentLabel={allOf}
          allowParentSelection={allowParentSelection}
          onValueChange={onValueChange}
        />,
      );
      await click(region());
      await click(treeitem('Europe'));
      expect(active()).toBe('Europe');
      // Enter and Space leave the highlight on the branch, as FilterCascade (probed in step 6a
      // Task 10); ArrowRight goes in.
      await press(['Enter', ' ']);
      expect(active()).toBe('Europe');
      await press(['ArrowRight', 'ArrowLeft', 'Enter']);
      expect(active()).toBe('Europe');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(listbox()).not.toBe(null);
      unmount();
    }
  });

  it('reopening on a picked branch highlights its parent row', async () => {
    render(<NestedFixture parentLabel={allOf} defaultValue={[['us']]} />);
    await click(region());
    expect(active()).toBe('All of United States');
    expect(treeitem('United States')).toHaveAttribute('aria-expanded', 'true');
  });

  it('parent row and branch row check states as measured', async () => {
    render(<NestedFixture parentLabel={allOf} defaultValue={[['us']]} />);
    await click(region());
    // P3: the parent row is checked and the branch row is not; both are on the highlighted path.
    expect(parentRow('United States')).toHaveAttribute('data-state', 'checked');
    // A single cascade's treeitems carry no aria-selected, as Zag's: data-state says it.
    expect(parentRow('United States')).toHaveAttribute('data-highlighted');
    expect(treeitem('United States')).toHaveAttribute('data-state', 'unchecked');
    expect(treeitem('United States')).not.toHaveAttribute('aria-selected');
    expect(treeitem('United States')).toHaveAttribute('data-highlighted');
  });

  it('the parent row is outside search, closed keys and check states', async () => {
    let api: SelectInternals | undefined;
    const keep = (_state: SelectState, own: SelectInternals) => {
      api = own;
      return null;
    };
    const Grab = () => {
      useSelectState(keep);
      return null;
    };
    const onValueChange = rs.fn();
    const { unmount } = render(
      <NestedFixture parentLabel={allOf} onValueChange={onValueChange} field={<Grab />} />,
    );
    const values = (list: PathNode[]): string[] =>
      list.flatMap(node => [node.value, ...values(node.children ?? [])]);
    expect(values(api?.tree() ?? []).some(isParentKey)).toBe(false);
    expect(pathSearch(api?.tree() ?? [], 'All of', { branches: true })).toEqual([]);
    act(() => region().focus());
    await press(['ArrowRight']);
    expect(lastValue(onValueChange)).toEqual([['europe', 'amsterdam']]);
    await press(['End']);
    expect(lastValue(onValueChange)).toEqual([['singapore']]);
    expect(api?.leaves([['europe']]).map(leaf => leaf.value)).toEqual(['europe']);
    unmount();
    // Multiple: the parent row shows its branch's state, and the index never holds it.
    render(
      <NestedFixture
        parentLabel={allOf}
        multiple
        defaultValue={[['europe', 'amsterdam']]}
        field={<Grab />}
      />,
    );
    await click(region());
    expect(parentRow('Europe')).toHaveAttribute('data-state', 'indeterminate');
    expect(api?.checked([['europe']], true, parentKey('europe'))).toBe('checked');
    expect(api?.checked([['europe']], true, 'amsterdam')).toBe('checked');
    expect(api?.isBranch(parentKey('europe'))).toBe(false);
  });

  it('ids stay unique with parent rows', async () => {
    const { container } = render(<NestedFixture parentLabel={allOf} />);
    expect(await patternProblems(container, 'combobox', { act })).toEqual([]);
    await openRegion();
    await press(['ArrowRight']);
    const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(parentRow('Europe').id).not.toBe(treeitem('Europe').id);
  });

  it('multiple: the parent row toggles the branch path, dropping related ones', async () => {
    const onValueChange = rs.fn();
    render(
      <NestedFixture
        parentLabel={allOf}
        multiple
        defaultValue={[['europe', 'amsterdam'], ['singapore']]}
        onValueChange={onValueChange}
      />,
    );
    await click(region());
    expect(active()).toBe('Amsterdam');
    await press(['ArrowLeft', 'ArrowRight']);
    expect(active()).toBe('All of Europe');
    await press(['Enter']);
    await act(settle);
    expect(lastValue(onValueChange)).toEqual([['singapore'], ['europe']]);
    expect(listbox()).not.toBe(null);
    await press(['Enter']);
    await act(settle);
    expect(lastValue(onValueChange)).toEqual([['singapore']]);
  });

  it('with parentLabel a branch loaded empty keeps a level holding only its parent row', async () => {
    const onValueChange = rs.fn();
    render(
      <NestedFixture
        items={lazyTree}
        loadChildren={loadNow}
        parentLabel={allOf}
        onValueChange={onValueChange}
      />,
    );
    await click(region());
    fireEvent.pointerMove(treeitem('United States'), mouse);
    await act(settle);
    expect(treeitem('United States')).toHaveAttribute('aria-haspopup', 'menu');
    const rows = levelOf('United States')?.querySelectorAll('[role=treeitem]');
    expect([...(rows ?? [])]).toEqual([parentRow('United States')]);
    await click(parentRow('United States'));
    expect(lastValue(onValueChange)).toEqual([['us']]);
  });

  it('a controlled highlightedValue on a parent key opens its level', async () => {
    render(<NestedFixture parentLabel={allOf} open highlightedValue={parentKey('us')} />);
    await act(settle);
    expect(active()).toBe('All of United States');
    expect(treeitem('United States')).toHaveAttribute('aria-expanded', 'true');
  });
});

// A period select with a custom range (kernel spec §6.5): a content node opens a level of fields.
const PERIODS: PathNode[] = [
  { value: 'week', label: 'Week' },
  {
    value: 'quarter',
    label: 'Quarter',
    children: [
      { value: 'q1', label: 'Q1' },
      { value: 'q2', label: 'Q2' },
    ],
  },
  { value: 'custom', label: 'Custom range', content: true },
];
const periods = () => PERIODS;

// A field of the committed custom range, which the select keeps as `unknown`.
const rangeField = (custom: unknown, key: 'from' | 'to') => {
  const value = prop(custom, key);
  return typeof value === 'string' ? value : undefined;
};
const rangeOf = (state: SelectState, api: SelectInternals) => ({
  api,
  from: rangeField(state.custom, 'from'),
  to: rangeField(state.custom, 'to'),
});
// The custom range level: a form whose submit commits the range (R78).
function RangeLevel({ parent, extra }: { parent: string; extra?: ReactNode }) {
  const own = useSelectState(rangeOf);
  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    own?.api.commitContent(parent, { from: data.get('from'), to: data.get('to') });
  };
  return (
    <ContentLevel parent={parent} asChild>
      <form onSubmit={onSubmit}>
        <input name='from' aria-label='From' defaultValue={own?.from} />
        <input name='to' aria-label='To' defaultValue={own?.to} />
        {extra}
        <button type='submit'>Set</button>
      </form>
    </ContentLevel>
  );
}

function PeriodLevels({ extra }: { extra?: ReactNode }) {
  const { levels } = useSelectLevels();
  return levels.map(level =>
    level.kind === 'content' && level.parent !== null ? (
      <RangeLevel key={level.parent} parent={level.parent} extra={extra} />
    ) : (
      <Level key={level.parent ?? ''} parent={level.parent}>
        {level.items.map(node => (
          <Item key={node.value} value={node.value} disabled={node.disabled}>
            <ItemText>{node.label}</ItemText>
          </Item>
        ))}
      </Level>
    ),
  );
}

type PeriodProps = Partial<ComponentProps<typeof Root>> & { footer?: ReactNode; extra?: ReactNode };
function PeriodFixture({ footer, extra, ...props }: PeriodProps) {
  return (
    <Root items={periods} {...props}>
      <Trigger aria-label='Period'>
        <ValueText placeholder='Period' />
      </Trigger>
      <Portal>
        <Positioner>
          <Content>
            <PeriodLevels extra={extra} />
            {footer}
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const period = () => screen.getByRole('combobox', { name: 'Period' });
const rangeLevel = () => screen.queryByRole('dialog', { name: 'Custom range' });
const field = (name: string) => ofType(screen.getByRole('textbox', { name }), HTMLInputElement);
// Opens the select and highlights the Custom range row (the last top row).
async function toCustom() {
  act(() => period().focus());
  await press(['ArrowDown', 'End']);
  expect(active()).toBe('Custom range');
}
async function fillRange(from: string, to: string) {
  fireEvent.change(field('From'), { target: { value: from } });
  fireEvent.change(field('To'), { target: { value: to } });
}

describe('select primitive, content level', () => {
  it('Levels renders each open level and a ContentForm commits toValue(formData)', async () => {
    const onValueChange = rs.fn();
    const toValue = (data: FormData) => ({ from: data.get('from'), to: data.get('to') });
    render(
      <Root items={periods} onValueChange={onValueChange}>
        <Trigger aria-label='Period'>
          <ValueText placeholder='Period' />
        </Trigger>
        <Positioner>
          <Content>
            <SelectLevels>
              {level =>
                level.kind === 'content' ? (
                  <ContentLevel parent={level.parent ?? ''}>
                    <ContentForm toValue={toValue}>
                      <input name='from' aria-label='From' />
                      <input name='to' aria-label='To' />
                      <button type='submit'>Set</button>
                    </ContentForm>
                  </ContentLevel>
                ) : (
                  <Level parent={level.parent}>
                    {level.items.map(node => (
                      <Item key={node.value} value={node.value}>
                        <ItemText>{node.label}</ItemText>
                      </Item>
                    ))}
                  </Level>
                )
              }
            </SelectLevels>
          </Content>
        </Positioner>
      </Root>,
    );
    await toCustom();
    await press(['ArrowRight']);
    expect(rangeLevel()?.firstElementChild).toHaveAttribute('data-slot', 'select-content-form');
    await fillRange('1', '7');
    await click(button('Set'));
    expect(lastValue(onValueChange)).toEqual([['custom']]);
    expect(onValueChange.mock.lastCall?.[1].custom).toEqual({ from: '1', to: '7' });
  });

  it('ArrowRight, Enter and Space on a content row open its level and focus its first field', async () => {
    render(<PeriodFixture />);
    await toCustom();
    const row = treeitem('Custom range');
    expect(row).toHaveAttribute('aria-haspopup', 'dialog');
    expect(row).toHaveAttribute('aria-controls', rangeLevel()?.id);
    for (const key of ['ArrowRight', 'Enter', 'Space']) {
      await press([key]);
      const level = rangeLevel();
      expect(level).toHaveAttribute('tabindex', '-1');
      expect(level).toHaveAttribute('aria-labelledby', row.id);
      expect(row).toHaveAttribute('aria-expanded', 'true');
      expect(field('From')).toHaveFocus();
      await press(['Escape']);
      expect(rangeLevel()).toBe(null);
    }
  });

  it('keys inside the content level stay with the content', async () => {
    render(<PeriodFixture />);
    await toCustom();
    await press(['ArrowRight', '1', '2']);
    expect(field('From')).toHaveValue('12');
    for (const key of ['ArrowLeft', 'Home', 'End', 'ArrowDown', 'ArrowUp', 'ArrowRight']) {
      let proceeds = false;
      act(() => {
        proceeds = fireEvent.keyDown(field('From'), { key });
      });
      expect(proceeds).toBe(true);
      expect(field('From')).toHaveFocus();
      expect(rangeLevel()).not.toBe(null);
      expect(active()).toBe('Custom range');
    }
    // Letters type, with no typeahead; Tab moves through the fields natively.
    await press(['w', 'Tab']);
    expect(field('From')).toHaveValue('12w');
    expect(field('To')).toHaveFocus();
    await press(['Shift+Tab']);
    expect(field('From')).toHaveFocus();
    expect(active()).toBe('Custom range');
    expect(rangeLevel()).not.toBe(null);
  });

  it('Escape closes the level and highlights its row; a second Escape closes', async () => {
    render(<PeriodFixture />);
    await toCustom();
    await press(['ArrowRight', 'Escape']);
    expect(rangeLevel()).toBe(null);
    expect(listbox()).toHaveFocus();
    expect(active()).toBe('Custom range');
    expect(treeitem('Custom range')).toHaveAttribute('aria-expanded', 'false');
    // ArrowRight opens it again.
    await press(['ArrowRight']);
    expect(field('From')).toHaveFocus();
    await press(['Escape', 'Escape']);
    expect(period()).toHaveAttribute('aria-expanded', 'false');
    expect(period()).toHaveFocus();
  });

  it('hover-out keeps the level while it holds focus', async () => {
    render(<PeriodFixture />);
    await click(period());
    // Hover opens it as a branch's, without taking the focus.
    fireEvent.pointerMove(treeitem('Custom range'), mouse);
    await act(settle);
    expect(rangeLevel()).not.toBe(null);
    expect(listbox()).toHaveFocus();
    act(() => field('From').focus());
    fireEvent.pointerMove(treeitem('Quarter'), mouse);
    await act(settle);
    expect(rangeLevel()).not.toBe(null);
    expect(active()).toBe('Custom range');
    // A press inside keeps it too, until the pointer goes up.
    act(() => listbox()?.focus());
    rangeLevel()?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...mouse }));
    fireEvent.pointerMove(treeitem('Quarter'), mouse);
    await act(settle);
    expect(rangeLevel()).not.toBe(null);
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, ...mouse }));
    fireEvent.pointerMove(treeitem('Quarter'), mouse);
    await act(settle);
    expect(rangeLevel()).toBe(null);
    expect(active()).toBe('Quarter');
  });

  it('commitContent sets the path and the custom value, reports content-commit, closes and focuses the trigger', async () => {
    const onValueChange = rs.fn();
    render(<PeriodFixture onValueChange={onValueChange} />);
    await toCustom();
    await press(['ArrowRight']);
    await fillRange('1', '7');
    await click(button('Set'));
    expect(lastValue(onValueChange)).toEqual([['custom']]);
    const details = onValueChange.mock.lastCall?.[1];
    expect(details.reason).toBe('content-commit');
    expect(details.custom).toEqual({ from: '1', to: '7' });
    expect(listbox()).toBe(null);
    expect(period()).toHaveFocus();
    expect(period()).toHaveTextContent('Custom range');
    // The custom value stays: the level shows it on the next open.
    await press(['Enter', 'ArrowRight']);
    expect(field('From')).toHaveValue('1');
    // Picking an item drops it.
    await press(['Escape', 'Home', 'Enter']);
    expect(lastValue(onValueChange)).toEqual([['week']]);
    expect(onValueChange.mock.lastCall?.[1].custom).toBe(undefined);
  });

  it('with Apply, commitContent writes the draft and stays open', async () => {
    const onValueChange = rs.fn();
    const footer = <ApplyTrigger>Apply</ApplyTrigger>;
    render(<PeriodFixture onValueChange={onValueChange} footer={footer} />);
    await toCustom();
    await press(['ArrowRight']);
    await fillRange('2', '5');
    await click(button('Set'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(listbox()).not.toBe(null);
    expect(treeitem('Custom range')).toHaveAttribute('data-state', 'checked');
    await click(button('Apply'));
    expect(lastValue(onValueChange)).toEqual([['custom']]);
    expect(onValueChange.mock.lastCall?.[1].reason).toBe('action');
    expect(onValueChange.mock.lastCall?.[1].custom).toEqual({ from: '2', to: '5' });
    expect(listbox()).toBe(null);
  });

  it('a controlled custom value shows on reopen', async () => {
    const custom = { from: '3', to: '9' };
    render(<PeriodFixture value={[['custom']]} custom={custom} />);
    for (let round = 0; round < 2; round++) {
      act(() => period().focus());
      await press(['Enter']);
      expect(active()).toBe('Custom range');
      await press(['ArrowRight']);
      expect(field('From')).toHaveValue('3');
      expect(field('To')).toHaveValue('9');
      await press(['Escape', 'Escape']);
      expect(listbox()).toBe(null);
    }
  });

  it('a controlled custom value goes to undefined with a non-content value: the level reopens empty, no warning', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const { rerender } = render(
        <PeriodFixture value={[['custom']]} custom={{ from: '3', to: '9' }} />,
      );
      rerender(<PeriodFixture value={[['week']]} custom={undefined} />);
      await toCustom();
      await press(['ArrowRight']);
      expect(field('From')).toHaveValue('');
      // Only the value controlled: a non-content value still drops the custom value.
      await press(['Escape', 'Escape']);
      rerender(<PeriodFixture value={[['custom']]} custom={{ from: '1', to: '2' }} />);
      rerender(<PeriodFixture value={[['week']]} />);
      await toCustom();
      await press(['ArrowRight']);
      expect(field('From')).toHaveValue('');
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('a popover inside the content level does not close the select on a press inside it', async () => {
    const extra = (
      <PopoverRoot>
        <PopoverTrigger>Pick</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label='Calendar'>
              <button type='button'>Day 1</button>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    );
    render(<PeriodFixture extra={extra} />);
    await toCustom();
    await press(['ArrowRight']);
    await click(button('Pick'));
    expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeInTheDocument();
    await pressOutside(button('Day 1'));
    expect(listbox()).not.toBe(null);
    expect(rangeLevel()).not.toBe(null);
  });

  it('pathSearch and the closed trigger keys skip a content node', async () => {
    expect(pathSearch(PERIODS, 'custom')).toEqual([]);
    const onValueChange = rs.fn();
    render(<PeriodFixture defaultValue={[['week']]} onValueChange={onValueChange} />);
    act(() => period().focus());
    // The last leaf is Q2: the content node has no value to step onto.
    await press(['End', 'ArrowRight']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(lastValue(onValueChange)).toEqual([['quarter', 'q2']]);
  });

  it('multiple warns and disables the content row', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<PeriodFixture multiple />);
    await click(period());
    expect(treeitem('Custom range')).toHaveAttribute('aria-disabled', 'true');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('content'));
    warn.mockRestore();
  });

  it('checkPattern combobox with an open content level gives 0 problems beyond the content-level exemption', async () => {
    const { container } = render(<PeriodFixture />);
    const problems = await patternProblems(container, 'combobox', { act });
    expect(problems).toEqual([expect.stringContaining('is a content level')]);
    expect(
      await patternProblems(container, 'combobox', { act, exempt: ['content level'] }),
    ).toEqual([]);
  });
});

// A window over 1000 flat items: only `mounted` rows are in the page, each with its `index`.
const MANY: PathNode[] = Array.from({ length: 1000 }, (_, i) => ({
  value: `item-${i}`,
  label: `Item ${i}`,
}));
const FIRST_TEN = MANY.slice(0, 10);

// The highlighted key from the store: the content's idref names it only while it is mounted (R84).
const seen: { key?: string } = {};
function HighlightProbe() {
  // oxlint-disable-next-line react/immutability -- the probe hands the hook's value to the test
  seen.key = useSelectState(state => state.highlighted.at(-1));
  return null;
}
const activeKey = () => seen.key;
// The key the content's idref (`{id}-item-{key}`) names.
const idrefKey = () => listbox()?.getAttribute('aria-activedescendant')?.split('-item-').at(-1);

function WindowFixture({
  rows = FIRST_TEN,
  indexed = true,
  all = MANY,
  ...props
}: Partial<ComponentProps<typeof Root>> & {
  rows?: PathNode[];
  indexed?: boolean;
  /** The data the rows index into. */
  all?: PathNode[];
}) {
  return (
    <Root items={() => all} {...props}>
      <HighlightProbe />
      <Trigger aria-label='Framework'>Choose</Trigger>
      <Portal>
        <Positioner>
          <Content>
            {rows.map(node => (
              <Item
                key={node.value}
                value={node.value}
                index={indexed ? all.indexOf(node) : undefined}
              >
                <ItemText>{node.label}</ItemText>
              </Item>
            ))}
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

describe('select primitive, data order (items carry an index)', () => {
  it('End highlights item-999 though only 0..9 are mounted', async () => {
    render(<WindowFixture />);
    await openByKey();
    expect(activeKey()).toBe('item-0');
    await press(['End']);
    expect(activeKey()).toBe('item-999');
    await press(['ArrowUp']);
    expect(activeKey()).toBe('item-998');
  });

  it('Home and PageUp go to the first row, PageDown to the last', async () => {
    render(<WindowFixture />);
    await openByKey();
    await press(['PageDown']);
    expect(activeKey()).toBe('item-999');
    await press(['Home']);
    expect(activeKey()).toBe('item-0');
    await press(['End', 'PageUp']);
    expect(activeKey()).toBe('item-0');
  });

  it('typeahead reaches an unmounted row by its data label', async () => {
    render(<WindowFixture />);
    await openByKey();
    // `Item 70` is not in the page: only its data label can match.
    await press(['I', 't', 'e', 'm', ' ', '7', '0']);
    expect(activeKey()).toBe('item-70');
  });

  it('typeahead keeps its search while the window swaps out every row', async () => {
    const { rerender } = render(<WindowFixture />);
    await openByKey();
    await press(['I', 't', 'e', 'm', ' ', '5']);
    expect(activeKey()).toBe('item-5');
    // The window moves: all ten rows unmount, ten others mount, mid-search.
    rerender(<WindowFixture rows={MANY.slice(500, 510)} />);
    await act(settle);
    await press(['0']);
    expect(activeKey()).toBe('item-50');
  });

  it('an open on the last row (ArrowUp on the trigger) highlights item-999', async () => {
    render(<WindowFixture />);
    await openByKey('ArrowUp');
    expect(activeKey()).toBe('item-999');
  });

  it('items carry aria-posinset and aria-setsize only with index', async () => {
    const { unmount } = render(<WindowFixture />);
    await openByKey();
    expect(option('Item 3')).toHaveAttribute('aria-posinset', '4');
    expect(option('Item 3')).toHaveAttribute('aria-setsize', '1000');
    unmount();
    render(<WindowFixture indexed={false} />);
    await openByKey();
    expect(option('Item 3')).not.toHaveAttribute('aria-posinset');
    expect(option('Item 3')).not.toHaveAttribute('aria-setsize');
  });

  it('setsize is the filtered count', async () => {
    const one = [defined(MANY[5], 'item 5')];
    render(<WindowFixture items={() => one} rows={one} />);
    await openByKey();
    expect(option('Item 5')).toHaveAttribute('aria-setsize', '1');
    expect(option('Item 5')).toHaveAttribute('aria-posinset', '6');
  });

  it('a nested level walks its children in data order', async () => {
    const children = MANY.slice(0, 500);
    const branchTree: PathNode[] = [
      { value: 'big', label: 'Big', children },
      { value: 'small', label: 'Small' },
    ];
    function LevelWindow() {
      const { levels } = useSelectLevels();
      return levels.map(level => (
        <Level key={level.parent ?? ''} parent={level.parent}>
          {(level.parent === null ? level.items : level.items.slice(0, 10)).map((node, index) => (
            <Item key={node.value} value={node.value} index={index}>
              <ItemText>{node.label}</ItemText>
            </Item>
          ))}
        </Level>
      ));
    }
    render(
      <Root items={() => branchTree}>
        <HighlightProbe />
        <Trigger aria-label='Region'>Region</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <LevelWindow />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openRegion();
    expect(activeKey()).toBe('big');
    await press(['ArrowRight']);
    expect(activeKey()).toBe('item-0');
    expect(treeitem('Item 3')).toHaveAttribute('aria-setsize', '500');
    await press(['End']);
    expect(activeKey()).toBe('item-499');
    await press(['ArrowLeft', 'End']);
    expect(activeKey()).toBe('small');
  });

  it('the search results are the data order while a nested search runs', async () => {
    const results: { current?: ReturnType<SelectInternals['results']> } = {};
    const countries: PathNode[] = [
      {
        value: 'europe',
        label: 'Europe',
        children: [
          { value: 'russia', label: 'Russia' },
          { value: 'prussia', label: 'Prussia' },
        ],
      },
      { value: 'asia', label: 'Asia', children: [{ value: 'rusk', label: 'Rusk' }] },
      { value: 'brussels', label: 'Brussels' },
    ];
    function SearchList() {
      const found = useSelectState((_state, api) => api.results());
      // oxlint-disable-next-line react/immutability -- the probe hands the hook's value to the test
      results.current = found;
      // Only the first match is in the page.
      return (found ?? []).slice(0, 1).map((match, index) => (
        <Item key={match.value} value={match.value} index={index}>
          <ItemText>{match.labels.at(-1)}</ItemText>
        </Item>
      ));
    }
    render(
      <Root items={() => countries} search={() => ({ query: 'rus' })}>
        <HighlightProbe />
        <Trigger aria-label='Region'>Region</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Level parent={null} />
              <SearchList />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openRegion();
    expect(results.current?.map(match => match.value)).toEqual([
      'russia',
      'prussia',
      'rusk',
      'brussels',
    ]);
    expect(activeKey()).toBe('russia');
    expect(option('Russia')).toHaveAttribute('aria-setsize', '4');
    await press(['End']);
    expect(activeKey()).toBe('brussels');
    await press(['ArrowUp']);
    expect(activeKey()).toBe('rusk');
  });

  it('without index the open list keeps DOM order', async () => {
    // The DOM puts Node.js and Python (items 3, 4) before React and Vue (items 0, 1).
    render(
      <Root items={items}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              {[ITEMS[3], ITEMS[4], ITEMS[0], ITEMS[1]].map(node => (
                <ItemGroup key={node?.value}>
                  <Item value={node?.value ?? ''}>
                    <ItemText>{node?.label}</ItemText>
                  </Item>
                </ItemGroup>
              ))}
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    expect(highlighted()).toBe('Node.js');
    await press(['End']);
    expect(highlighted()).toBe('Vue');
  });
});

// 10 000 rows numbered from 1, so `item-5000` sits at index 4999.
const BIG: PathNode[] = Array.from({ length: 10_000 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Item ${i + 1}`,
}));
// Renders of a whole-state reader while a 20-option list opens by key and takes its first
// highlight, measured on the base commit (5780e6ed) before the mounts field (R84), plus one: the
// content's bind settles whether a List is inside (`listed`), so its first render is never a
// listbox around one.
const BASE_OPEN_RENDERS = 3;

describe('select primitive, highlights by index (onHighlight, R83, R84)', () => {
  it('End reports onHighlight with index 999 before the row mounts', async () => {
    const onHighlight = rs.fn();
    render(<WindowFixture onHighlight={onHighlight} />);
    await openByKey();
    await press(['End']);
    expect(onHighlight).toHaveBeenLastCalledWith('item-999', { index: 999 });
    expect(screen.queryByRole('option', { name: 'Item 999' })).toBe(null);
  });

  it('aria-activedescendant is absent until the row mounts, then names it', async () => {
    const { rerender } = render(<WindowFixture />);
    await openByKey();
    expect(idrefKey()).toBe('item-0');
    await press(['End']);
    expect(activeKey()).toBe('item-999');
    expect(listbox()).not.toHaveAttribute('aria-activedescendant');
    rerender(<WindowFixture rows={MANY.slice(990)} />);
    await act(settle);
    expect(idrefKey()).toBe('item-999');
  });

  it('Enter on an unmounted highlighted row picks it', async () => {
    const onValueChange = rs.fn();
    render(<WindowFixture onValueChange={onValueChange} />);
    await openByKey();
    await press(['End', 'Enter']);
    expect(lastValue(onValueChange)).toEqual([['item-999']]);
    expect(listbox()).toBe(null);
  });

  it('unmounting the highlighted row keeps it while its key is in the data; a search that drops it recovers', async () => {
    const onHighlightChange = rs.fn();
    const scrolled = MANY.slice(500, 510);
    const { rerender } = render(<WindowFixture onHighlightChange={onHighlightChange} />);
    await openByKey();
    await press(['ArrowDown']);
    expect(activeKey()).toBe('item-1');
    onHighlightChange.mockClear();
    // Scrolled out: the row unmounts, its key stays in the data.
    rerender(<WindowFixture onHighlightChange={onHighlightChange} rows={scrolled} />);
    await act(settle);
    expect(activeKey()).toBe('item-1');
    expect(onHighlightChange).not.toHaveBeenCalled();
    // Filtered out with the same rows in the page: the first row of the new data takes it.
    const fives = MANY.filter(node => node.label.startsWith('Item 5'));
    rerender(
      <WindowFixture onHighlightChange={onHighlightChange} rows={scrolled} items={() => fives} />,
    );
    await act(settle);
    expect(activeKey()).toBe('item-5');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'item-5',
      expect.objectContaining({ reason: 'item-removed' }),
    );
  });

  it('an open on a selected row outside the window reports its index, then names it once mounted', async () => {
    const onHighlight = rs.fn();
    const { rerender } = render(
      <WindowFixture
        all={BIG}
        rows={BIG.slice(0, 10)}
        defaultValue={[['item-5000']]}
        onHighlight={onHighlight}
      />,
    );
    await click(trigger());
    expect(activeKey()).toBe('item-5000');
    expect(onHighlight).toHaveBeenCalledTimes(1);
    expect(onHighlight).toHaveBeenLastCalledWith('item-5000', { index: 4999 });
    expect(listbox()).not.toHaveAttribute('aria-activedescendant');
    rerender(
      <WindowFixture
        all={BIG}
        rows={BIG.slice(4995, 5005)}
        defaultValue={[['item-5000']]}
        onHighlight={onHighlight}
      />,
    );
    await act(settle);
    expect(idrefKey()).toBe('item-5000');
  });

  it('a canceled highlight reports nothing; a controlled one reports its index', async () => {
    const onHighlight = rs.fn();
    const refuse = (value: string | null, details: { cancel(): void }) => {
      if (value === 'item-1') details.cancel();
    };
    const { unmount } = render(
      <WindowFixture onHighlight={onHighlight} onHighlightChange={refuse} />,
    );
    await openByKey();
    onHighlight.mockClear();
    await press(['ArrowDown']);
    expect(activeKey()).toBe('item-0');
    expect(onHighlight).not.toHaveBeenCalled();
    unmount();
    onHighlight.mockClear();
    const { rerender } = render(
      <WindowFixture onHighlight={onHighlight} highlightedValue='item-0' />,
    );
    await openByKey();
    rerender(<WindowFixture onHighlight={onHighlight} highlightedValue='item-700' />);
    await act(settle);
    expect(onHighlight).toHaveBeenLastCalledWith('item-700', { index: 700 });
  });

  it('a pointer move fires no onHighlight', async () => {
    const onHighlight = rs.fn();
    render(<WindowFixture onHighlight={onHighlight} />);
    await openByKey();
    onHighlight.mockClear();
    fireEvent.pointerMove(option('Item 3'), mouse);
    await act(settle);
    expect(activeKey()).toBe('item-3');
    expect(onHighlight).not.toHaveBeenCalled();
  });

  it('a controlled highlight a pointer asked for fires no onHighlight', async () => {
    const onHighlight = rs.fn();
    const { rerender } = render(
      <WindowFixture onHighlight={onHighlight} highlightedValue='item-0' />,
    );
    await openByKey();
    onHighlight.mockClear();
    fireEvent.pointerMove(option('Item 3'), mouse);
    rerender(<WindowFixture onHighlight={onHighlight} highlightedValue='item-3' />);
    await act(settle);
    expect(activeKey()).toBe('item-3');
    expect(onHighlight).not.toHaveBeenCalled();
  });

  it('a non-virtual list re-renders no more on mount than before', async () => {
    const twenty = MANY.slice(0, 20);
    let renders = 0;
    function Count() {
      useSelectState(state => state);
      // oxlint-disable-next-line react/globals -- the probe counts renders for the test
      renders += 1;
      return null;
    }
    render(
      <Root items={() => twenty}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <Count />
              {twenty.map(node => (
                <Item key={node.value} value={node.value}>
                  <ItemText>{node.label}</ItemText>
                </Item>
              ))}
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey();
    expect(highlighted()).toBe('Item 0');
    expect(renders).toBe(BASE_OPEN_RENDERS);
  });
});

// A scroller with a fixed size, as jsdom has no layout, scrolled to `top`.
function scrollEnd(el: HTMLElement, top = 160) {
  Object.defineProperties(el, {
    clientHeight: { configurable: true, get: () => 200 },
    scrollHeight: { configurable: true, get: () => 400 },
  });
  el.scrollTop = top;
  fireEvent.scroll(el);
}

const PAGE_2: PathNode[] = [
  { value: 'rust', label: 'Rust' },
  { value: 'go', label: 'Go' },
];

// UI SDK list.rows.spec.ts "loading more" and listbox-rows.test.ts, on the select primitive.
describe('select primitive, paging (onLoadMore, status)', () => {
  it('End to the last row asks once; the highlight stays on it after a page is appended', async () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} />);
    await openByKey();
    expect(onLoadMore).not.toHaveBeenCalled();
    await press(['End']);
    expect(highlighted()).toBe('MongoDB');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<Fixture onLoadMore={onLoadMore} status='loading' />);
    await press(['End']);
    const more = [...ITEMS, ...PAGE_2];
    rerender(<Fixture onLoadMore={onLoadMore} status='idle' items={() => more} list={more} />);
    await act(settle);
    expect(highlighted()).toBe('MongoDB');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await press(['End']);
    expect(highlighted()).toBe('Go');
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it('a new query whose page 0 lands at the asked count, with other rows, pages again', async () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} />);
    await openByKey();
    // Page 1 of query A is asked at the count of page 0.
    await press(['End']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // Query B lands: as many rows as query A's page 0, none of them the same.
    const other = ITEMS.map(node => ({
      ...node,
      value: `b-${node.value}`,
      label: `B ${node.label}`,
    }));
    rerender(<Fixture onLoadMore={onLoadMore} items={() => other} list={other} />);
    await act(settle);
    await press(['Home', 'End']);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    // Query B's own page asks no more until it lands.
    await press(['Home', 'End']);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it('hovering the last row asks once', async () => {
    const onLoadMore = rs.fn();
    render(<Fixture onLoadMore={onLoadMore} />);
    await openByKey();
    fireEvent.pointerMove(option('MongoDB'), mouse);
    fireEvent.pointerMove(option('SQL'), mouse);
    fireEvent.pointerMove(option('MongoDB'), mouse);
    await act(settle);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('a controlled highlight landing on the last row asks once', async () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} highlightedValue='react' />);
    await openByKey();
    rerender(<Fixture onLoadMore={onLoadMore} highlightedValue='mongodb' />);
    await act(settle);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('with a disabled last row, the last enabled row asks', async () => {
    const onLoadMore = rs.fn();
    const list = [...ITEMS, { value: 'cobol', label: 'COBOL', disabled: true }];
    render(<Fixture onLoadMore={onLoadMore} items={() => list} list={list} />);
    await openByKey();
    await press(['End']);
    expect(highlighted()).toBe('MongoDB');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('the last page (count unchanged) asks no more', async () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} status='loading' />);
    await openByKey();
    await press(['End']);
    expect(onLoadMore).not.toHaveBeenCalled();
    rerender(<Fixture onLoadMore={onLoadMore} status='idle' />);
    await press(['ArrowUp', 'End', 'ArrowDown', 'End']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<Fixture onLoadMore={onLoadMore} status='idle' />);
    await press(['Home', 'End', 'ArrowDown']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('aria-busy is on the listbox only while loading', async () => {
    const { rerender } = render(<Fixture onLoadMore={rs.fn()} status='loading' />);
    await openByKey();
    expect(listbox()).toHaveAttribute('aria-busy', 'true');
    rerender(<Fixture onLoadMore={rs.fn()} status='idle' />);
    expect(listbox()).not.toHaveAttribute('aria-busy');
    rerender(<Fixture onLoadMore={rs.fn()} status='error' />);
    expect(listbox()).not.toHaveAttribute('aria-busy');
    rerender(<Fixture />);
    expect(listbox()).not.toHaveAttribute('aria-busy');
  });

  it('after an error, End, ArrowDown at the end and a Retry with no parent each retry once', async () => {
    const onLoadMore = rs.fn();
    const retry = <RetryTrigger>Retry</RetryTrigger>;
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} footer={retry} />);
    await openByKey();
    await press(['End']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // Idle at the clamped end: the same count asks no more.
    await press(['End', 'ArrowDown']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<Fixture onLoadMore={onLoadMore} footer={retry} status='error' />);
    await press(['End']);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    rerender(<Fixture onLoadMore={onLoadMore} footer={retry} status='loading' />);
    rerender(<Fixture onLoadMore={onLoadMore} footer={retry} status='error' />);
    await press(['ArrowDown']);
    expect(onLoadMore).toHaveBeenCalledTimes(3);
    rerender(<Fixture onLoadMore={onLoadMore} footer={retry} status='loading' />);
    rerender(<Fixture onLoadMore={onLoadMore} footer={retry} status='error' />);
    await click(screen.getByRole('button', { name: 'Retry' }));
    expect(onLoadMore).toHaveBeenCalledTimes(4);
  });

  it('announces a page loading and failing politely while open', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      const { rerender } = render(<Fixture onLoadMore={rs.fn()} status='loading' />);
      await openByKey();
      expect(announced).not.toHaveBeenCalled();
      rerender(<Fixture onLoadMore={rs.fn()} status='idle' />);
      rerender(<Fixture onLoadMore={rs.fn()} status='loading' />);
      rerender(<Fixture onLoadMore={rs.fn()} status='error' />);
      expect(announced.mock.calls).toEqual([
        ['Loading', 'polite'],
        ['Couldn’t load more.', 'polite'],
      ]);
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('nested: a deep panel scrolled to its end asks nothing; the data-load-more top panel asks once', async () => {
    const onLoadMore = rs.fn();
    function MarkedLevels() {
      const { levels } = useSelectLevels();
      return levels.map(level => (
        <Level
          key={level.parent ?? ''}
          parent={level.parent}
          data-testid={`level-${level.parent ?? 'top'}`}
          data-load-more={level.parent === null ? '' : undefined}
        >
          {level.items.map(node => (
            <Item key={node.value} value={node.value}>
              <ItemText>{node.label}</ItemText>
            </Item>
          ))}
        </Level>
      ));
    }
    render(
      <Root items={tree} onLoadMore={onLoadMore}>
        <Trigger aria-label='Region'>Region</Trigger>
        <Portal>
          <Positioner>
            <Content data-testid='content'>
              <MarkedLevels />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openRegion();
    await press(['ArrowRight']);
    expect(active()).toBe('Amsterdam');
    // The deep panel's last row asks nothing either: only the top list pages.
    await press(['End']);
    expect(active()).toBe('Frankfurt');
    scrollEnd(screen.getByTestId('level-europe'));
    scrollEnd(screen.getByTestId('content'));
    expect(onLoadMore).not.toHaveBeenCalled();
    scrollEnd(screen.getByTestId('level-top'), 0);
    expect(onLoadMore).not.toHaveBeenCalled();
    scrollEnd(screen.getByTestId('level-top'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('nested: the top level is busy while loading, a deeper one is not', async () => {
    render(<NestedFixture onLoadMore={rs.fn()} status='loading' />);
    await openRegion();
    await press(['ArrowRight']);
    const [top, europe] = screen.getAllByRole('group');
    expect(top).toHaveAttribute('aria-busy', 'true');
    expect(europe).not.toHaveAttribute('aria-busy');
  });

  it('closes with parent-close, once, when its logical parent layer is removed', async () => {
    const parent = pushLayer({
      preset: 'dialog',
      element: document.body.appendChild(document.createElement('div')),
      onDismiss: () => undefined,
    });
    const onOpenChange = rs.fn();
    render(
      <LayerParentContext value={() => parent}>
        <Fixture defaultOpen onOpenChange={onOpenChange} />
      </LayerParentContext>,
    );
    await act(settle);
    act(() => parent.remove());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});

describe('SelectReason', () => {
  it('lists exactly the words its senders send', () => {
    const exact: Equals<
      SelectReason,
      | 'trigger-press'
      | 'item-press'
      | 'list-navigation'
      | 'escape-key'
      | 'back'
      | 'outside-press'
      | 'focus-out'
      | 'action'
      | 'clear-press'
      | 'remove-press'
      | 'reset'
      | 'content-commit'
      | 'parent-close'
      | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });
});

// A button that asks the api to pick a row with the given event (none: a plain api call).
function PickProbe({ value, event }: { value: string; event?: () => Event }) {
  const select = useSelectState((_state, api) => api.select);
  const pick = () => select?.(value, event?.());
  return (
    <button type='button' onClick={pick}>
      pick
    </button>
  );
}

describe('select primitive, highlight reasons (R221)', () => {
  it('SelectHighlightReason lists exactly the words its senders send', () => {
    const exact: Equals<
      SelectHighlightReason,
      | 'item-hover'
      | 'item-press'
      | 'list-navigation'
      | 'trigger-press'
      | 'item-removed'
      | 'close'
      | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });

  it('a branch row click highlights with item-press', async () => {
    const onHighlightChange = rs.fn();
    render(<NestedFixture onHighlightChange={onHighlightChange} />);
    await click(region());
    // A touch press: no hover highlighted the row first.
    await click(treeitem('United States'));
    expect(active()).toBe('United States');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'us',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('a picked branch row click highlights with pointer', async () => {
    const onHighlightChange = rs.fn();
    render(<NestedFixture allowParentSelection onHighlightChange={onHighlightChange} />);
    await click(region());
    await click(treeitem('Europe'));
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'europe',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('a content row click highlights with item-press', async () => {
    const onHighlightChange = rs.fn();
    render(<PeriodFixture onHighlightChange={onHighlightChange} />);
    await click(period());
    await click(treeitem('Custom range'));
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'custom',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('a pick with a key event highlights with item-press; the api with no event stays imperative', async () => {
    const onHighlightChange = rs.fn();
    const key = () => new KeyboardEvent('keydown', { key: 'Enter' });
    const { rerender } = render(
      <NestedFixture
        onHighlightChange={onHighlightChange}
        field={<PickProbe value='us' event={key} />}
      />,
    );
    await click(region());
    act(() => screen.getByRole('button', { name: 'pick' }).click());
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'us',
      expect.objectContaining({ reason: 'item-press' }),
    );
    rerender(
      <NestedFixture onHighlightChange={onHighlightChange} field={<PickProbe value='europe' />} />,
    );
    act(() => screen.getByRole('button', { name: 'pick' }).click());
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'europe',
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('a pointer open highlights the selected row with trigger-press', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture defaultValue={[['vue']]} onHighlightChange={onHighlightChange} />);
    await click(trigger());
    expect(highlighted()).toBe('Vue');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('closing clears the highlight with close', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture onHighlightChange={onHighlightChange} />);
    await openByKey();
    expect(highlighted()).toBe('React');
    await press(['Escape']);
    expect(listbox()).toBe(null);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'close' }),
    );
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
  it("Enter on an option reports the person's keyboard, not the click the select makes for it", async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await openByKey('ArrowDown');
    personKey('Enter');
    await act(settle);
    expect(onValueChange).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ reason: 'item-press', source: 'keyboard' }),
    );
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 select fix, titled by its commit subject.
// Ours has no search field of its own: the app filters `list` and owns its input (the lab's
// SelectSearchInput), and a search keeps the highlight while its option shows (Zag's), moving it
// to the first match only once the search hides it.
describe('UI SDK 64223f12 select fixes', () => {
  // f29cbc41, from tests/specs/select.spec.ts; its popover half is in Popover.test.tsx.
  it("handle escape on a popup's content before its ancestors", async () => {
    const heard = rs.fn();
    const onKeyDown = (event: KeyboardEvent) => heard(event.key, event.defaultPrevented);
    render(<Fixture />);
    await openByKey();
    document.body.addEventListener('keydown', onKeyDown);
    try {
      await press(['Escape']);
      expect(listbox()).toBe(null);
      expect(heard.mock.calls).toEqual([['Escape', true]]);
    } finally {
      document.body.removeEventListener('keydown', onKeyDown);
    }
  });

  // 6d432b03, from tests/specs/select.search.spec.ts: results arriving after typing take the
  // first match once the highlighted option left, and a highlight the arrows moved stays.
  it("highlight the first match when a searchable select's results arrive", async () => {
    const onValueChange = rs.fn();
    const search = <input aria-label='Search' />;
    const { rerender } = render(<Fixture header={search} onValueChange={onValueChange} />);
    await openByKey();
    expect(highlighted()).toBe('React');
    rerender(<Fixture header={search} onValueChange={onValueChange} list={[item(1), item(3)]} />);
    await act(settle);
    expect(highlighted()).toBe('Vue');
    await press(['Enter']);
    expect(lastValue(onValueChange)).toEqual([['vue']]);
    rerender(<Fixture header={search} onValueChange={onValueChange} />);
    await openByKey();
    // The open highlights the value, Vue.
    await press(['ArrowDown']);
    expect(highlighted()).toBe('Node.js');
    rerender(<Fixture header={search} onValueChange={onValueChange} list={[item(4), item(3)]} />);
    await act(settle);
    expect(highlighted()).toBe('Node.js');
  });

  // 6d432b03's second half: results arriving after a search with no match. Skipped by R288:
  // Zag 1.43.3 keeps the highlighted value through a search (collection changes never touch
  // `highlightedValue`), so a DS list whose results arrive after no match highlights nothing.
  it.skip('highlight results that arrive after a search with no matches', async () => {
    const search = <input aria-label='Search' />;
    const { rerender } = render(<Fixture header={search} />);
    await openByKey();
    rerender(<Fixture header={search} list={[]} />);
    await act(settle);
    expect(highlighted()).toBe(null);
    rerender(<Fixture header={search} list={[item(4)]} />);
    await act(settle);
    expect(highlighted()).toBe('Python');
  });

  // b1dcc335, from packages/react/test/select-resting-pointer.test.tsx. Skipped by R288: Zag
  // 1.43.3's item `onPointerMove` highlights on any mouse pointermove (no movement check), so a
  // DS list scrolled under a resting pointer in WebKit moves its highlight too.
  it.skip("keep a select's highlight when the list scrolls under a resting pointer", async () => {
    render(<Fixture />);
    await click(trigger());
    const move = (name: string, clientX: number) =>
      fireEvent.pointerMove(option(name), { ...mouse, clientX, clientY: 30 });
    move('Node.js', 10);
    expect(highlighted()).toBe('Node.js');
    move('Python', 10);
    expect(highlighted()).toBe('Node.js');
    move('Python', 11);
    expect(highlighted()).toBe('Python');
  });

  // f1f87a34, from packages/react/test/select-search-flush-sync.test.tsx. Ours moves the
  // highlight only off an option the search hides, so the query hides the highlighted one.
  it("keep a select search field's text when its onChange flushes a render", async () => {
    render(<FlushedSearch />);
    await openByKey();
    await press(['ArrowDown', 'ArrowDown', 'ArrowDown']);
    expect(highlighted()).toBe('Python');
    const input = ofType(screen.getByRole('textbox', { name: 'Search' }), HTMLInputElement);
    const setValue = defined(
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set,
      'the value setter',
    );
    await act(async () => {
      setValue.call(input, 'ja');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    });
    expect(input.value).toBe('ja');
    expect(screen.getAllByRole('option').map(el => el.textContent?.replace('✓', ''))).toEqual([
      'Java',
      'JavaScript',
    ]);
    expect(highlighted()).toBe('Java');
  });

  // f884ac52, from packages/react/test/select-value-icon-items.test.tsx. Ours has no value icon
  // part: the lab's icon, like the label, comes from `items()`, which a closed select reads.
  it("show a select's value icon with items before it opens", () => {
    const value = <ValueText data-testid='value' />;
    const { rerender } = render(<Fixture field={value} value={[['vue']]} />);
    expect(screen.getByTestId('value')).toHaveTextContent('Vue');
    rerender(<Fixture field={value} value={[]} />);
    rerender(<Fixture field={value} value={[['java']]} />);
    expect(screen.getByTestId('value')).toHaveTextContent('Java');
    expect(listbox()).toBe(null);
  });

  // 35162ea9, from packages/react/test/command-empty-announced-once.test.tsx. Ours announces no
  // result count, so the app's empty part (the lab's SelectEmptyState) is the only voice.
  it("read a search with no match once, by the list's empty part", async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      const search = <input aria-label='Search' />;
      const { rerender } = render(<Fixture header={search} />);
      await openByKey();
      rerender(<Fixture header={search} list={[]} />);
      await act(() => new Promise(resolve => setTimeout(resolve, 1500)));
      expect(announced).not.toHaveBeenCalled();
    } finally {
      setAnnouncer(undefined);
    }
  });

  // 145936f7, from packages/core/test/busy-click.test.ts (its select half). Ours opens on click,
  // as Zag's, with no press-and-hold to time; the case guards against one: a release that lands
  // late on the option the press opened under it picks nothing.
  it('time a trigger press hold by when the input happened', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    const init = { bubbles: true, composed: true, ...mouse, clientX: 10, clientY: 10 };
    trigger().dispatchEvent(new PointerEvent('pointerdown', init));
    fireEvent.click(trigger());
    await act(settle);
    option('React').dispatchEvent(new PointerEvent('pointerup', init));
    await act(settle);
    expect(listbox()).not.toBe(null);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

// f1f87a34's app: a search field whose onChange renders the filtered list at once.
function FlushedSearch() {
  const [query, setQuery] = useState('');
  const shown = ITEMS.filter(node => node.label?.toLowerCase().includes(query.toLowerCase()));
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.currentTarget.value;
    flushSync(() => setQuery(next));
  };
  return (
    <Fixture
      list={shown}
      header={<input aria-label='Search' value={query} onChange={onChange} />}
    />
  );
}

describe('select on the listbox engine', () => {
  const kept: { api?: SelectInternals; path?: string } = {};
  const keepApi = (state: SelectState, api: SelectInternals) => {
    kept.api = api;
    return state.highlighted.join('/');
  };
  function Keep() {
    // oxlint-disable-next-line react/immutability -- the probe hands the hook's value to the test
    kept.path = useSelectState(keepApi);
    return null;
  }
  const keysOf = (level: string | null) =>
    kept.api
      ?.levelListbox(level)
      .entries()
      .map(entry => entry.key);

  it('each open level moves through its own engine', async () => {
    render(<NestedFixture field={<Keep />} />);
    await openRegion();
    await press(['ArrowRight']);
    expect(active()).toBe('Amsterdam');
    const top = kept.api?.levelListbox(null);
    const europe = kept.api?.levelListbox('europe');
    expect(top).toBeDefined();
    expect(top).not.toBe(europe);
    expect(keysOf(null)).toEqual(['europe', 'us', 'singapore']);
    expect(keysOf('europe')).toEqual(['amsterdam', 'frankfurt']);
    expect(kept.path).toBe('europe/amsterdam');
    await press(['ArrowDown']);
    expect(active()).toBe('Frankfurt');
    // Only level 2 moved: the top level keeps Europe on the open path.
    expect(kept.path).toBe('europe/frankfurt');
  });

  it('an unmounting highlighted item calls no onHighlightChange and moves no focus', async () => {
    const onHighlightChange = rs.fn();
    const onHighlight = rs.fn();
    const view = render(
      <WindowFixture onHighlightChange={onHighlightChange} onHighlight={onHighlight} />,
    );
    await openByKey();
    await press(['ArrowDown']);
    expect(activeKey()).toBe('item-1');
    onHighlightChange.mockClear();
    onHighlight.mockClear();
    const focused = document.activeElement;
    view.rerender(
      <WindowFixture
        onHighlightChange={onHighlightChange}
        onHighlight={onHighlight}
        rows={MANY.slice(500, 510)}
      />,
    );
    await act(settle);
    expect(activeKey()).toBe('item-1');
    expect(onHighlightChange).not.toHaveBeenCalled();
    expect(onHighlight).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(focused);
    expect(focused).toBe(listbox());
  });
});

// UI SDK ae79760a (`tests/specs/select.spec.ts`, "Android's back gesture").
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });

  it('Back closes the list and returns focus to the trigger', async () => {
    undo = emulateAndroidBack();
    render(<Fixture />);
    await openByKey();
    expect(listbox()).not.toBe(null);
    act(() => pressBack());
    await act(settle);
    expect(listbox()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });
});

// A List inside the content: the search field and the footer sit beside it, not in the listbox.
function ListFixture({ panels = false }: { panels?: boolean }) {
  const [query, setQuery] = useState('');
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);
  const shown = ITEMS.filter(node => node.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <Root items={items} multiple>
      <Trigger aria-label='Framework'>Choose</Trigger>
      <Portal>
        <Positioner>
          <Content data-testid='content'>
            <input aria-label='Search' value={query} onChange={handleChange} />
            <List data-testid='list'>
              {shown.map(node => (
                <Item key={node.value} value={node.value} disabled={node.disabled}>
                  <ItemText>{node.label}</ItemText>
                </Item>
              ))}
            </List>
            {panels && <div data-testid='panel' />}
            <CancelTrigger>Cancel</CancelTrigger>
            <ApplyTrigger>Apply</ApplyTrigger>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

// The top level in a List in the first panel; the deeper levels in panels of their own.
function PanelsFixture() {
  const { levels } = useSelectLevels();
  return levels.map((level, depth) => {
    const rows = level.items.map(node => (
      <Item key={node.value} value={node.value}>
        <ItemText>{node.label}</ItemText>
      </Item>
    ));
    const own = (
      <Level key={level.parent ?? ''} parent={level.parent}>
        {rows}
      </Level>
    );
    return (
      <div key={level.parent ?? ''} data-testid='panel'>
        {depth === 0 ? <List>{own}</List> : own}
      </div>
    );
  });
}

describe('select primitive, List part', () => {
  it('the List is the listbox; the content is only the popup around it', async () => {
    render(<ListFixture />);
    await openByKey('ArrowDown');
    const content = screen.getByTestId('content');
    const list = screen.getByTestId('list');
    expect(content).toHaveAttribute('role', 'presentation');
    expect(content).not.toHaveAttribute('tabindex');
    expect(content).not.toHaveAttribute('aria-activedescendant');
    expect(listbox()).toBe(list);
    expect(list).toHaveAttribute('aria-labelledby', trigger().id);
    expect(list).toHaveAttribute('aria-multiselectable', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', list.id);
    // The search field takes the first stop; the footer buttons are outside the listbox.
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Search' }));
    expect(list.contains(screen.getByRole('button', { name: 'Apply' }))).toBe(false);
  });

  it('the content is never a listbox around the List, from the first open commit', async () => {
    // What the List finds around it as it attaches (the open commit, before any re-render), and
    // every `role` the content ever had.
    const around: (string | null)[] = [];
    const seeList = (el: HTMLElement | null) => {
      if (el) around.push(el.parentElement?.closest('[role]')?.getAttribute('role') ?? null);
    };
    const roles: (string | null)[] = [];
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') roles.push(record.oldValue);
        for (const node of record.addedNodes) {
          const content =
            node instanceof Element ? node.querySelector('[data-testid="content"]') : null;
          if (content) roles.push(content.getAttribute('role'));
        }
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['role'],
      attributeOldValue: true,
    });
    render(
      <Root items={items}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content data-testid='content'>
              <List ref={seeList}>
                {ITEMS.map(node => (
                  <Item key={node.value} value={node.value}>
                    <ItemText>{node.label}</ItemText>
                  </Item>
                ))}
              </List>
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey('ArrowDown');
    await act(settle);
    observer.disconnect();
    expect(around).toEqual([null]);
    expect(roles.filter(role => role === 'listbox' || role === 'tree')).toEqual([]);
    expect(screen.getByTestId('content')).toHaveAttribute('role', 'presentation');
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
  });

  it('Tab goes field, List, footer; the arrows in the List move its active descendant', async () => {
    render(<ListFixture />);
    await openByKey('ArrowDown');
    const list = screen.getByTestId('list');
    await press(['Tab']);
    expect(document.activeElement).toBe(list);
    await press(['ArrowDown']);
    expect(list).toHaveAttribute('aria-activedescendant', option('Vue').id);
    await press(['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    await press(['Shift+Tab']);
    expect(document.activeElement).toBe(list);
  });

  it('without a List the content is the listbox again', async () => {
    const { rerender } = render(<ListFixture />);
    await openByKey('ArrowDown');
    expect(listbox()).toBe(screen.getByTestId('list'));
    rerender(<Fixture open />);
    await act(settle);
    expect(listbox()).toHaveAttribute('data-slot', 'select-content');
  });

  it('a level outside the List joins its tree through aria-owns', async () => {
    render(
      <Root items={() => REGIONS_FOR_LIST}>
        <Trigger aria-label='Framework'>Choose</Trigger>
        <Portal>
          <Positioner>
            <Content>
              <PanelsFixture />
            </Content>
          </Positioner>
        </Portal>
      </Root>,
    );
    await openByKey('ArrowDown');
    const tree = screen.getByRole('tree');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'tree');
    const groups = screen.getAllByRole('group');
    expect(groups).toHaveLength(2);
    expect(tree.contains(defined(groups[1], 'second group'))).toBe(false);
    expect(tree).toHaveAttribute('aria-owns', groups[1]?.id);
    await press(['ArrowRight']);
    expect(tree).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('treeitem', { name: 'Frankfurt' }).id,
    );
    expect(document.activeElement).toBe(tree);
    // A press on an item in the other panel keeps the focus in the List; one inside it doesn't.
    const frankfurt = screen.getByRole('treeitem', { name: 'Frankfurt' });
    expect(fireEvent.mouseDown(frankfurt)).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole('treeitem', { name: 'Europe' }))).toBe(true);
    expect(await patternProblems(document.body, 'combobox', { act })).toEqual([]);
  });
});

const REGIONS_FOR_LIST: PathNode[] = [
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'fra', label: 'Frankfurt' },
      { value: 'ams', label: 'Amsterdam' },
    ],
  },
  { value: 'sg', label: 'Singapore' },
];

describe('UI SDK c6507be6 select fixes', () => {
  // f128ea6e, as in Popover.test.tsx: focus goes back to the trigger a frame on, as Zag's
  // `focusTriggerEl`, so the content holds its exit until then.
  it.each([
    ['controlled', true],
    ['uncontrolled', false],
  ])(
    'closing a %s select moves focus to the trigger before the content leaves',
    async (_, controlled) => {
      function Controlled() {
        const [open, setOpen] = useState(true);
        return <Fixture open={open} onOpenChange={setOpen} />;
      }
      render(controlled ? <Controlled /> : <Fixture defaultOpen />);
      await act(settle);
      const inside = openList();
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
});
