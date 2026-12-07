import { afterEach, beforeEach, describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, drag, fixture, formatReport, keys } from '@wallarm-org/behaviors/testing';
import {
  ReorderTree,
  ReorderTreeHandle,
  ReorderTreeItem,
  type ReorderTreeNode,
  ReorderTreeToggle,
} from './index';
import { reorderTree } from './reorderTreePrimitive';
import { moveNode } from './treeOps';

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

const root = (element: { container: Element }) => element.container.firstElementChild as Element;
const item = (id: string) => screen.getByTestId(`reorder-tree--item-${id}`);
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

describe('keyboard', () => {
  it('Alt+ArrowDown moves the row below its next sibling, keeps focus and says where', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    act(() => item('sqli').focus());
    await act(() => keys(document, ['Alt+ArrowDown']));
    expect(ids()).toEqual(['block', 'xss', 'sqli', 'monitor', 'rate']);
    expect(document.activeElement).toBe(item('sqli'));
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({
      reason: 'keyboard',
      id: 'sqli',
      target: 'xss',
      position: 'after',
    });
    expect(announced.at(-1)).toBe('SQL injection moved in Blocking, position 2 of 2');
  });

  it('Alt+ArrowUp at the first sibling changes nothing and says so', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    act(() => item('sqli').focus());
    await act(() => keys(document, ['Alt+ArrowUp']));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(announced.at(-1)).toBe("SQL injection can't move further");
  });

  it('Alt+ArrowRight moves into the folder above, opening it; Alt+ArrowLeft moves back out', async () => {
    renderTree();
    act(() => item('rate').focus());
    await act(() => keys(document, ['Alt+ArrowRight']));
    expect(item('monitor').getAttribute('aria-expanded')).toBe('true');
    expect(item('rate').getAttribute('aria-level')).toBe('2');
    expect(document.activeElement).toBe(item('rate'));
    expect(announced.at(-1)).toBe('Rate limit moved in Monitoring, position 1 of 1');

    await act(() => keys(document, ['Alt+ArrowLeft']));
    expect(item('rate').getAttribute('aria-level')).toBe('1');
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
    expect(announced.at(-1)).toBe('Rate limit moved at the top level, position 3 of 3');
  });

  it('right to left, Alt+ArrowLeft moves into the folder above', async () => {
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
    await act(() => keys(document, ['Alt+ArrowLeft']));
    expect(item('rate').getAttribute('aria-level')).toBe('2');
  });

  it('arrows without Alt move focus as an APG tree, and Left/Right close and open a folder', async () => {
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
    await act(() => keys(document, ['Alt+ArrowDown']));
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

  it('drops a rule into a folder by the middle of its row, then announces it', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    await act(() =>
      drag(screen.getByTestId('reorder-tree--item-rate--handle'), { to: item('monitor') }),
    );
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({
      reason: 'drag',
      id: 'rate',
      target: 'monitor',
      position: 'inside',
    });
    expect(ids()).toEqual(['block', 'sqli', 'xss', 'monitor', 'rate']);
    expect(item('rate').getAttribute('aria-level')).toBe('2');
    expect(announced.at(-1)).toBe('Rate limit moved in Monitoring, position 1 of 1');
  });

  it('shows a preview, the dragged slot and a drop line mid-drag; Escape drops nothing', async () => {
    const onValueChange = rstest.fn();
    renderTree({ onValueChange });
    const handle = screen.getByTestId('reorder-tree--item-rate--handle');
    const pointer = (type: string, y: number, target: EventTarget = document) =>
      act(() => {
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            button: 0,
            buttons: 1,
            pointerId: 1,
            isPrimary: true,
            pointerType: 'mouse',
            clientX: 10,
            clientY: y,
          }),
        );
      });
    await pointer('pointerdown', 4 * ROW + 16, handle);
    // Upper quarter of the first child row: a line before it.
    for (const y of [4 * ROW + 6, 3 * ROW, ROW + 4, ROW + 4]) await pointer('pointermove', y);
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    expect(item('rate').hasAttribute('data-dragging')).toBe(true);
    expect(item('sqli').getAttribute('data-drop')).toBe('before');
    expect(document.querySelector('[data-drag-preview]')).not.toBeNull();

    await act(() => keys(document, ['Escape']));
    await pointer('pointerup', ROW + 4);
    await act(() => new Promise(resolve => setTimeout(resolve, 400)));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item('sqli').hasAttribute('data-drop')).toBe(false);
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
  });
  expect(ids()).toEqual(['xss', 'block', 'sqli', 'monitor', 'rate']);
});

it('moveNode refuses a folder into its own child and a no-op move', () => {
  expect(moveNode(DATA, 'block', 'sqli', 'inside')).toBeUndefined();
  expect(moveNode(DATA, 'block', 'sqli', 'after')).toBeUndefined();
  expect(moveNode(DATA, 'sqli', 'xss', 'before')).toBeUndefined();
  expect(moveNode(DATA, 'rate', 'sqli', 'inside')).toBeUndefined();
  const nested: ReorderTreeNode[] = [
    {
      value: 'outer',
      label: 'Outer',
      children: [{ value: 'inner', label: 'Inner', children: [] }],
    },
  ];
  expect(moveNode(nested, 'outer', 'inner', 'inside')).toBeUndefined();
});
