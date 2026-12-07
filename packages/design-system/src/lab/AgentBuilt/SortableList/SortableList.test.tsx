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
import { SortableList, SortableListHandle, SortableListItem, sortableList } from './index';

const RULES = [
  { id: 'a', label: 'Rule A' },
  { id: 'b', label: 'Rule B' },
  { id: 'c', label: 'Rule C' },
];
const ORDER = RULES.map(rule => rule.id);
const markup =
  '<root aria-label="Rules"><description>Hint</description>' +
  RULES.map(rule => `<item value="${rule.id}"><handle></handle>${rule.label}</item>`).join('') +
  '</root>';
const root = (element: { container: Element }) => element.container.firstElementChild as Element;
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

it('Alt+ArrowDown moves the focused item, keeps focus on it and announces it', async () => {
  const view = mount(sortableList, { defaultValue: ORDER }, markup);
  try {
    await view.keys('Tab', 'Alt+ArrowDown');
    expect(view.state.value).toEqual(['b', 'a', 'c']);
    expect(view.changes.at(-1)).toMatchObject({
      details: { reason: 'keyboard', source: 'keyboard', item: 'a' },
    });
    expect(document.activeElement).toBe(view.part('item', 'a'));
    expect(view.announced.at(-1)).toBe('Rule A, position 2 of 3');
    await view.keys('Alt+ArrowUp');
    expect(view.state.value).toEqual(ORDER);
    await view.keys('Alt+ArrowUp');
    expect(view.state.value).toEqual(ORDER);
    expect(view.changes).toHaveLength(2);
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
    const box = view.part('item', 'c')?.getBoundingClientRect();
    expect(box).toBeDefined();
    if (!box) return;
    const handle = view.part('handle');
    if (!handle) throw new Error('no handle');
    await view.drag(handle, { x: box.left + 1, y: box.bottom - 1 });
    expect(view.state.value).toEqual(['b', 'c', 'a']);
    expect(view.changes.at(-1)).toMatchObject({ details: { reason: 'drag', item: 'a' } });
    expect(view.announced.at(-1)).toBe('Rule A, position 3 of 3');
    expect(view.state.dragging).toBeNull();
  } finally {
    view.unmount();
  }
});

it('disabled refuses moves', async () => {
  const view = mount(sortableList, { defaultValue: ORDER, disabled: true }, markup);
  try {
    await view.keys('Tab', 'Alt+ArrowDown');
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
    await keys(document, ['Alt+ArrowDown']);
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
    await keys(document, ['Alt+ArrowUp']);
    await settle();
  });
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(['b', 'a', 'c']);
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'keyboard', item: 'b' });
  expect(texts()).toEqual(['Rule B', 'Rule A', 'Rule C']);
  expect(document.activeElement).toBe(b);
});

it('React: a parent that keeps its value keeps the order', async () => {
  render(<Rules value={ORDER} onValueChange={() => undefined} />);
  await act(async () => {
    screen.getByTestId('rules--item-a').focus();
    await keys(document, ['Alt+ArrowDown']);
    await settle();
  });
  expect(texts()).toEqual(['Rule A', 'Rule B', 'Rule C']);
});

it('the listbox pattern holds and names its keys', async () => {
  render(<Rules defaultValue={ORDER} />);
  const list = screen.getByRole('listbox', { name: 'Rules' });
  await checkPattern(list, 'listbox', { exempt: ['Space should select'], act });
  const hint = document.getElementById(list.getAttribute('aria-describedby') ?? '');
  expect(hint?.textContent).toBe('Alt and arrow keys move the focused item.');
});

it('an agent can move an item', async () => {
  const agent = createAgent();
  render(<Rules defaultValue={ORDER} />);
  const entries = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of entries)
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  expect(entries.map(entry => entry.label)).toContain('Rules');
  const result = await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'move', args: ['c', 1] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(texts()).toEqual(['Rule C', 'Rule A', 'Rule B']);
  const bad = await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'setValue', args: [['a', 'z', 'b']] }] }),
  );
  expect(bad.ok).toBe(false);
});
