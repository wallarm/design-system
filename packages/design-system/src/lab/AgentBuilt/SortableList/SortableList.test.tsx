import { useState } from 'react';

import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  fixture,
  formatReport,
  keys,
  mount,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import { SortableList, SortableListHandle, SortableListItem, sortableList } from './index';

const RULES = [
  { id: 'a', label: 'Rule A' },
  { id: 'b', label: 'Rule B' },
  { id: 'c', label: 'Rule C' },
];
const ORDER = RULES.map(rule => rule.id);
const markup = `<root aria-label="Rules"><description>Hint</description>${RULES.map(
  rule => `<item value="${rule.id}"><handle></handle>${rule.label}</item>`,
).join('')}</root>`;
const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
const texts = () => screen.getAllByRole('option').map(option => option.textContent);

function Rules(props: Partial<Parameters<typeof SortableList>[0]>) {
  return (
    <SortableList aria-label='Rules' data-testid='rules' {...props}>
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          <SortableListHandle />
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  );
}

it('SortableList passes checkComponent', async () => {
  const report = await checkComponent(
    extra => root(render(<Rules defaultValue={ORDER} {...extra} />)),
    {
      name: 'SortableList',
      pattern: 'listbox',
      // The items are focused and moved, never selected.
      exempt: ['Space should select'],
      act,
      parts: {
        SortableListItem: (extra, part) =>
          root(
            render(
              <SortableList aria-label='Rules' defaultValue={['a']} {...extra}>
                <SortableListItem value='a' {...part}>
                  Rule A
                </SortableListItem>
              </SortableList>,
            ),
          ),
        SortableListHandle: (extra, part) =>
          root(
            render(
              <SortableList aria-label='Rules' defaultValue={['a']} {...extra}>
                <SortableListItem value='a'>
                  <SortableListHandle {...part} />
                  Rule A
                </SortableListItem>
              </SortableList>,
            ),
          ),
      },
      primitive: fixture(sortableList, { defaultValue: ORDER }, markup),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('Space picks the item up, arrows move a draft, Space drops it as one change, all announced', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    await view.keys('Tab', 'Space');
    expect(view.state.draft).toMatchObject({ key: 'a', pointer: false });
    expect(view.part('item', 'a')?.getAttribute('aria-selected')).toBe('true');
    expect(view.announced.at(-1)).toBe('Picked up Rule A, position 1 of 3.');
    await view.keys('ArrowDown', 'ArrowDown');
    expect(view.state.draft?.order).toEqual(['b', 'c', 'a']);
    expect(view.state.value).toEqual(ORDER);
    expect(view.changes).toEqual([]);
    expect(view.announced.at(-1)).toBe('Rule A, position 3 of 3.');
    await view.keys('Space');
    expect(view.state.value).toEqual(['b', 'c', 'a']);
    expect(view.changes).toHaveLength(1);
    expect(view.changes.at(-1)).toMatchObject({
      reason: 'move-key',
      source: 'keyboard',
    });
    expect(view.announced.at(-1)).toBe('Dropped Rule A at position 3 of 3.');
    expect(document.activeElement).toBe(view.part('item', 'a'));
  } finally {
    view.unmount();
  }
});

it('Escape puts a picked-up item back without a change', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    await view.keys('Tab', 'Enter', 'End');
    expect(view.state.draft?.order).toEqual(['b', 'c', 'a']);
    await view.keys('Escape');
    expect(view.state.draft).toBeNull();
    expect(view.state.value).toEqual(ORDER);
    expect(view.changes).toEqual([]);
    expect(view.announced.at(-1)).toBe('Moved Rule A back to position 1 of 3.');
  } finally {
    view.unmount();
  }
});

it('plain arrows move focus without reordering', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    await view.keys('Tab', 'ArrowDown');
    expect(document.activeElement).toBe(view.part('item', 'b'));
    await view.keys('End');
    expect(document.activeElement).toBe(view.part('item', 'c'));
    expect(view.changes).toEqual([]);
    expect(view.container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  } finally {
    view.unmount();
  }
});

it('dragging the handle drops the item where the pointer lands', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    // Past the middle of the last row: rows are 40px apart from the first's middle at 20.
    await view.drag('handle', { by: { x: 0, y: 99 } });
    expect(view.state.value).toEqual(['b', 'c', 'a']);
    expect(view.changes).toHaveLength(1);
    expect(view.changes.at(-1)).toMatchObject({ reason: 'drag' });
    expect(view.announced.at(-1)).toBe('Dropped Rule A at position 3 of 3.');
    expect(view.state.draft).toBeNull();
  } finally {
    view.unmount();
  }
});

it('a press anywhere on the row drags it, as in UI SDK', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    await view.drag('item:a', { by: { x: 0, y: 99 } });
    expect(view.state.value).toEqual(['b', 'c', 'a']);
    expect(view.changes.at(-1)).toMatchObject({ reason: 'drag' });
  } finally {
    view.unmount();
  }
});

it('disabled refuses moves', async () => {
  const view = mount(sortableList, { defaultValue: ORDER, disabled: true }, markup);
  try {
    await view.keys('Tab', 'Space', 'ArrowDown', 'Space');
    expect(view.state.draft).toBeNull();
    expect(view.state.value).toEqual(ORDER);
  } finally {
    view.unmount();
  }
});

it('React: uncontrolled order renders in state order and focus survives the move', async () => {
  render(<Rules defaultValue={['c', 'a', 'b']} />);
  expect(texts()).toEqual(['Rule C', 'Rule A', 'Rule B']);
  const c = screen.getByTestId('rules--item-c');
  await act(async () => {
    c.focus();
    await keys(document, ['Space', 'ArrowDown', 'Space']);
    await settle();
  });
  expect(texts()).toEqual(['Rule A', 'Rule C', 'Rule B']);
  expect(document.activeElement).toBe(c);
  expect(screen.getByTestId('rules--item-c--handle')).toBeTruthy();
});

it('React: controlled value and onValueChange(value, details)', async () => {
  const onValueChange = rstest.fn();
  function Controlled() {
    const [order, setOrder] = useState(ORDER);
    return (
      <Rules
        value={order}
        onValueChange={(next, details) => {
          onValueChange(next, details);
          setOrder(next);
        }}
      />
    );
  }
  render(<Controlled />);
  const b = screen.getByTestId('rules--item-b');
  await act(async () => {
    b.focus();
    await keys(document, ['Space', 'ArrowUp', 'Space']);
    await settle();
  });
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(['b', 'a', 'c']);
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'move-key', item: 'b' });
  expect(texts()).toEqual(['Rule B', 'Rule A', 'Rule C']);
  expect(document.activeElement).toBe(b);
});

it('React: a parent that keeps its value keeps the order', async () => {
  render(<Rules value={ORDER} onValueChange={() => undefined} />);
  await act(async () => {
    screen.getByTestId('rules--item-a').focus();
    await keys(document, ['Space', 'ArrowDown', 'Space']);
    // The old value shows again once the late-value wait (1 s) passes.
    await new Promise(resolve => setTimeout(resolve, 1000));
  });
  expect(texts()).toEqual(['Rule A', 'Rule B', 'Rule C']);
});

it('the listbox pattern holds and names its keys', async () => {
  render(<Rules defaultValue={ORDER} />);
  const list = screen.getByRole('listbox', { name: 'Rules' });
  await checkPattern(list, 'listbox', { exempt: ['Space should select'], act });
  const hint = list.querySelector('[hidden]');
  expect(hint?.textContent).toMatch(/^Press Space to pick up an item/);
  const option = screen.getAllByRole('option')[0];
  expect(option?.getAttribute('aria-describedby')).toBe(hint?.id);
});

it('an agent can move an item', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(<Rules defaultValue={ORDER} onValueChange={onValueChange} />);
  const entries = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of entries) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  expect(entries.map(entry => entry.label)).toContain('Rules');
  const result = await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'move', args: ['c', 1] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(texts()).toEqual(['Rule C', 'Rule A', 'Rule B']);
  expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: 'imperative', item: 'c' });
  const bad = await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'setValue', args: [['a', 'z', 'b']] }] }),
  );
  expect(bad.ok).toBe(false);
});

const pointerAt = (type: string, x: number, y: number, buttons = 1) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: type === 'pointermove' ? -1 : 0,
    buttons,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  });
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const stubRows = () =>
  ORDER.forEach((id, i) => {
    screen.getByTestId(`rules--item-${id}`).getBoundingClientRect = () =>
      DOMRect.fromRect({ x: 0, y: i * 40, width: 200, height: 32 });
  });

it('with preview a drag floats a copy of the row, keeps the row as the slot it drops into, and Escape puts it back', async () => {
  const onValueChange = rstest.fn();
  render(<Rules defaultValue={ORDER} onValueChange={onValueChange} preview />);
  stubRows();
  const handle = screen.getByTestId('rules--item-a--handle');
  // Read before the drag: the copy is a clone, test ids included.
  const row = screen.getByTestId('rules--item-a');
  await act(async () => {
    handle.dispatchEvent(pointerAt('pointerdown', 10, 16));
    for (const y of [24, 40, 60]) document.dispatchEvent(pointerAt('pointermove', 10, y));
    await frame();
  });
  const preview = document.querySelector('[data-drag-preview]');
  expect(preview?.textContent).toBe('Rule A');
  expect(preview?.getAttribute('aria-hidden')).toBe('true');
  // The row moved past B's middle: the list shows it there, as the slot it would drop into.
  expect(texts()).toEqual(['Rule B', 'Rule A', 'Rule C']);
  expect(row.hasAttribute('data-dragging')).toBe(true);
  expect(preview?.hasAttribute('data-dragging')).toBe(false);

  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frame();
    await frame();
  });
  expect(texts()).toEqual(['Rule A', 'Rule B', 'Rule C']);
  expect(onValueChange).not.toHaveBeenCalled();
  expect(document.querySelector('[data-drag-preview]')).toBeNull();
  expect(row.hasAttribute('data-dragging')).toBe(false);
});

it('without preview the row rides the pointer, and a drop commits the draft order once', async () => {
  const onValueChange = rstest.fn();
  render(<Rules defaultValue={ORDER} onValueChange={onValueChange} />);
  stubRows();
  const handle = screen.getByTestId('rules--item-a--handle');
  const row = screen.getByTestId('rules--item-a');
  await act(async () => {
    handle.dispatchEvent(pointerAt('pointerdown', 10, 16));
    for (const y of [24, 60, 100]) document.dispatchEvent(pointerAt('pointermove', 10, y));
    await frame();
  });
  expect(document.querySelector('[data-drag-preview]')).toBeNull();
  expect(row.hasAttribute('data-dragging')).toBe(true);
  expect(row.style.getPropertyValue('--drag-y')).toBe('84px');
  expect(onValueChange).not.toHaveBeenCalled();
  await act(async () => {
    document.dispatchEvent(pointerAt('pointerup', 10, 100, 0));
    await frame();
    await frame();
  });
  expect(texts()).toEqual(['Rule B', 'Rule C', 'Rule A']);
  expect(onValueChange.mock.lastCall?.[0]).toEqual(['b', 'c', 'a']);
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: 'drag', item: 'a' });
  expect(row.style.getPropertyValue('--drag-y')).toBe('');
});
