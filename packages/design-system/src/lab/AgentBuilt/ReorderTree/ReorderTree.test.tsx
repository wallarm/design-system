import { afterEach, beforeEach, describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, drag, fixture, formatReport, keys } from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  ReorderTree,
  ReorderTreeHandle,
  ReorderTreeItem,
  type ReorderTreeNode,
  ReorderTreeToggle,
} from './index';
import { reorderTree } from './reorderTreePrimitive';
import { allNodes, toRows, toTree } from './treeOps';

const DATA: ReorderTreeNode[] = [
  {
    value: 'block',
    label: 'Blocking',
    children: [
      { value: 'sqli', label: 'SQL injection' },
      { value: 'xss', label: 'Cross-site scripting' },
    ],
  },
  { value: 'monitor', label: 'Monitoring', children: [] },
  { value: 'rate', label: 'Rate limit' },
];

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
// Within the tree: a drag's copy in the page carries the row's test id too.
const item = (id: string) =>
  within(screen.getByTestId('reorder-tree')).getByTestId(`reorder-tree--item-${id}`);
const ids = () =>
  screen
    .getAllByRole('treeitem')
    .map(el => el.getAttribute('data-testid')?.replace('reorder-tree--item-', ''));

type Props = Partial<Parameters<typeof ReorderTree>[0]>;

function renderTree(props: Props = {}) {
  return render(
    <ReorderTree
      aria-label='Rules'
      data-testid='reorder-tree'
      defaultValue={DATA}
      defaultExpanded={['block']}
      {...props}
    >
      {rows =>
        rows.map(row => (
          <ReorderTreeItem key={row.item.value} value={row.item.value}>
            <ReorderTreeToggle />
            {row.item.label}
            <ReorderTreeHandle />
          </ReorderTreeItem>
        ))
      }
    </ReorderTree>,
  );
}

const announced: string[] = [];
beforeEach(() => {
  announced.length = 0;
  setAnnouncer(text => announced.push(text));
});
afterEach(() => setAnnouncer(undefined));

it('ReorderTree passes checkComponent', async () => {
  const report = await checkComponent(
    extra =>
      root(
        render(
          <ReorderTree
            aria-label='Rules'
            defaultValue={DATA}
            defaultExpanded={['block']}
            {...extra}
          >
            {rows =>
              rows.map(row => (
                <ReorderTreeItem key={row.item.value} value={row.item.value}>
                  <ReorderTreeToggle />
                  {row.item.label}
                  <ReorderTreeHandle />
                </ReorderTreeItem>
              ))
            }
          </ReorderTree>,
        ),
      ),
    {
      name: 'ReorderTree',
      pattern: 'tree',
      act,
      parts: {
        ReorderTreeItem: (extra, part) =>
          root(
            render(
              <ReorderTree
                aria-label='Rules'
                defaultValue={[{ value: 'a', label: 'A' }]}
                {...extra}
              >
                {() => (
                  <ReorderTreeItem value='a' {...part}>
                    A
                  </ReorderTreeItem>
                )}
              </ReorderTree>,
            ),
          ),
        ReorderTreeToggle: (extra, part) =>
          root(
            render(
              <ReorderTree
                aria-label='Rules'
                defaultValue={[{ value: 'a', label: 'A', children: [] }]}
                {...extra}
              >
                {() => (
                  <ReorderTreeItem value='a'>
                    <ReorderTreeToggle {...part} />A
                  </ReorderTreeItem>
                )}
              </ReorderTree>,
            ),
          ),
        ReorderTreeHandle: (extra, part) =>
          root(
            render(
              <ReorderTree
                aria-label='Rules'
                defaultValue={[{ value: 'a', label: 'A' }]}
                {...extra}
              >
                {() => (
                  <ReorderTreeItem value='a'>
                    A<ReorderTreeHandle {...part} />
                  </ReorderTreeItem>
                )}
              </ReorderTree>,
            ),
          ),
      },
      primitive: fixture(
        reorderTree,
        { defaultValue: DATA, defaultExpanded: ['block'] },
        '<root aria-label="Rules"><item value="block">Blocking</item><item value="sqli">SQL injection</item><item value="xss">Cross-site scripting</item><item value="monitor">Monitoring</item><item value="rate">Rate limit</item></root>',
        ['ArrowRight', 'ArrowLeft'],
      ),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 20)));

describe('keyboard', () => {
  it('Space picks a row up, arrows move a draft, Space drops it as one change', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    act(() => item('sqli').focus());
    await act(() => keys(document, ['Space']));
    expect(item('sqli').hasAttribute('data-moving')).toBe(true);
    expect(announced.at(-1)).toBe('Picked up SQL injection, level 2 in Blocking, position 1 of 2.');

    await act(() => keys(document, ['ArrowDown']));
    expect(ids()).toEqual(['block', 'xss', 'sqli', 'monitor', 'rate']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(announced.at(-1)).toBe('SQL injection, level 2 in Blocking, position 2 of 2.');

    await act(() => keys(document, ['Space']));
    await tick();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'move-key',
      key: 'sqli',
      parent: 'block',
      index: 1,
    });
    expect(ids()).toEqual(['block', 'xss', 'sqli', 'monitor', 'rate']);
    expect(item('sqli').hasAttribute('data-moving')).toBe(false);
    expect(document.activeElement).toBe(item('sqli'));
    expect(announced.at(-1)).toBe('Dropped SQL injection at level 2 in Blocking, position 2 of 2.');
  });

  it('Escape puts a picked-up row back and changes nothing', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    act(() => item('rate').focus());
    await act(() => keys(document, ['Enter', 'ArrowUp']));
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'rate', 'monitor']);
    await act(() => keys(document, ['Escape']));
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(item('rate'));
    expect(announced.at(-1)).toBe('Moved Rate limit back to level 1, position 3 of 3.');
  });

  it('ArrowRight takes a picked-up row into the folder above, which opens on drop; ArrowLeft takes it out', async () => {
    renderTree();
    act(() => item('rate').focus());
    await act(() => keys(document, ['Space', 'ArrowRight', 'Space']));
    await tick();
    expect(item('monitor').getAttribute('aria-expanded')).toBe('true');
    expect(item('rate').getAttribute('aria-level')).toBe('2');
    expect(document.activeElement).toBe(item('rate'));
    expect(announced.at(-1)).toBe('Dropped Rate limit at level 2 in Monitoring, position 1 of 1.');

    await act(() => keys(document, ['Space', 'ArrowLeft', 'Space']));
    await tick();
    expect(item('rate').getAttribute('aria-level')).toBe('1');
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
  });

  it('right to left, ArrowLeft takes a picked-up row into the folder above', async () => {
    render(
      <div dir='rtl' style={{ direction: 'rtl' }}>
        <ReorderTree aria-label='Rules' data-testid='reorder-tree' defaultValue={DATA}>
          {rows =>
            rows.map(row => (
              <ReorderTreeItem key={row.item.value} value={row.item.value}>
                {row.item.label}
              </ReorderTreeItem>
            ))
          }
        </ReorderTree>
      </div>,
    );
    act(() => item('rate').focus());
    await act(() => keys(document, ['Space', 'ArrowLeft', 'Space']));
    await tick();
    expect(item('rate').getAttribute('aria-level')).toBe('2');
  });

  it('a folder moves with its rows', async () => {
    renderTree();
    act(() => item('block').focus());
    await act(() => keys(document, ['Space', 'ArrowDown']));
    expect(ids()).toEqual(['monitor', 'block', 'sqli', 'xss', 'rate']);
    expect(item('xss').hasAttribute('data-moving')).toBe(true);
    await act(() => keys(document, ['Space']));
    await tick();
    expect(ids()).toEqual(['monitor', 'block', 'sqli', 'xss', 'rate']);
    expect(item('sqli').getAttribute('aria-level')).toBe('2');
  });

  it('arrows without a picked-up row move focus as an APG tree, and Left/Right close and open a folder', async () => {
    renderTree();
    act(() => item('block').focus());
    await act(() => keys(document, ['ArrowDown']));
    expect(document.activeElement).toBe(item('sqli'));
    await act(() => keys(document, ['ArrowLeft', 'ArrowLeft']));
    expect(item('block').getAttribute('aria-expanded')).toBe('false');
    expect(ids()).toEqual(['block', 'monitor', 'rate']);
    expect(screen.getAllByRole('treeitem').filter(el => el.tabIndex === 0)).toHaveLength(1);
  });

  it('a controlled tree keeps its value when the parent does', async () => {
    const onValueChange = rstest.fn();
    renderTree({ value: DATA, defaultValue: undefined, onValueChange });
    act(() => item('sqli').focus());
    await act(() => keys(document, ['Space', 'ArrowDown', 'Space']));
    // The old value shows again once the late-value wait (1 s) passes.
    await act(() => new Promise(resolve => setTimeout(resolve, 1000)));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
  });
});

describe('drag', () => {
  const ROW = 32;
  let restore: () => void;
  beforeEach(() => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const row = this.closest('[role="treeitem"]');
      const at = row ? [...document.querySelectorAll('[role="treeitem"]')].indexOf(row) : -1;
      if (at < 0) return original.call(this);
      const top = at * ROW;
      return {
        x: 0,
        y: top,
        left: 0,
        top,
        right: 200,
        bottom: top + ROW,
        width: 200,
        height: ROW,
        toJSON: () => ({}),
      };
    };
    restore = () => {
      Element.prototype.getBoundingClientRect = original;
    };
  });
  afterEach(() => restore());

  const pointer = (type: string, x: number, y: number, target: EventTarget = document) =>
    act(() => {
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          buttons: 1,
          pointerId: 1,
          isPrimary: true,
          pointerType: 'mouse',
          clientX: x,
          clientY: y,
        }),
      );
    });

  it('drags a rule sideways into the folder above, as one change, then announces it', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    const handle = screen.getByTestId('reorder-tree--item-rate--handle');
    await pointer('pointerdown', 10, 4 * ROW + 16, handle);
    for (const x of [14, 22, 30]) await pointer('pointermove', x, 4 * ROW + 16);
    await tick();
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
    expect(item('rate').getAttribute('aria-level')).toBe('2');
    expect(onValueChange).not.toHaveBeenCalled();
    await pointer('pointerup', 30, 4 * ROW + 16);
    await tick();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'drag',
      key: 'rate',
      parent: 'monitor',
      index: 0,
    });
    expect(item('monitor').getAttribute('aria-expanded')).toBe('true');
    expect(announced.at(-1)).toBe('Dropped Rate limit at level 2 in Monitoring, position 1 of 1.');
  });

  it('shows a preview and the draft order mid-drag; Escape puts the row back', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    const handle = screen.getByTestId('reorder-tree--item-rate--handle');
    await pointer('pointerdown', 10, 4 * ROW + 16, handle);
    // A frame per step: moves are read once a frame.
    for (const y of [4 * ROW + 6, 3 * ROW, ROW + 4]) {
      await pointer('pointermove', 10, y);
      await tick();
    }
    expect(item('rate').hasAttribute('data-dragging')).toBe(true);
    expect(ids()).toEqual(['block', 'rate', 'sqli', 'xss', 'monitor']);
    expect(document.querySelector('[data-drag-preview]')).not.toBeNull();

    await act(() => keys(document, ['Escape']));
    await pointer('pointerup', 10, ROW + 4);
    await tick();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
  });
});

it('an agent finds the tree by name and moves a rule', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  renderTree({ onValueChange });
  const entry = agent.snapshot().find(e => e.label === 'Rules');
  expect(entry?.actions).toEqual(expect.arrayContaining(['move', 'setExpanded']));
  const result = await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'move', args: ['xss', 'block', 'before'] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({
    source: 'agent',
    reason: 'imperative',
    key: 'xss',
    parent: null,
    index: 0,
  });
  expect(ids()).toEqual(['xss', 'block', 'sqli', 'monitor', 'rate']);
  await act(() =>
    agent.act({ steps: [{ ref: 'Rules', action: 'move', args: ['rate', 'block', 'inside'] }] }),
  );
  expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ parent: 'block', index: 1 });
  expect(ids()).toEqual(['xss', 'block', 'sqli', 'rate', 'monitor']);
});

it('toRows and toTree round-trip, and a rule that rows went under becomes a folder', () => {
  const byId = Object.fromEntries(allNodes(DATA).map(node => [node.value, node]));
  expect(toTree(toRows(DATA), byId)).toEqual(DATA);
  expect(
    toTree(
      [
        { key: 'rate', depth: 0 },
        { key: 'sqli', depth: 1 },
      ],
      byId,
    ),
  ).toEqual([
    { value: 'rate', label: 'Rate limit', children: [{ value: 'sqli', label: 'SQL injection' }] },
  ]);
});
