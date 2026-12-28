import { useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type TreeItemData, visibleTreeRows } from '../../collections/treeCollection';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { createParts } from '../../react/createParts';
import { createRovingFocus } from '../focus-and-keys/rovingFocus';
import { createDisclosure } from '../motion/disclosure';
import { createTreeNavigation } from './treeNavigation';

interface TreeOptions {
  items: TreeItemData[];
  expanded?: string[];
  onExpandedChange?: (value: string[], details: ChangeDetails) => void;
}

// A flat tree: the test renders the visible rows, the primitive reads them from the same data.
const tree = definePrimitive({
  name: 'tree',
  state: (options: TreeOptions): { stop: string | null; expanded: string[] } => ({
    stop: null,
    expanded: options.expanded ?? [],
  }),
  options: { items: 'value' },
  api: ctx => {
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      skipDisabled: false,
      typeahead: () => true,
    });
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    const rows = () => visibleTreeRows(ctx.options().items, ctx.store.get().expanded);
    return { roving, nav: createTreeNavigation({ roving, rows, expanded }) };
  },
  slots: {
    root: { role: 'tree' },
    item: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string; parent: string | null; branch: boolean }>({
        value: true,
        parent: true,
        branch: true,
      }),
      attrs: (state, view) => ({
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        'aria-expanded': view.props.branch ? state.expanded.includes(String(view.key)) : undefined,
      }),
      on: { keydown: (event, ctx) => ctx.api.nav.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: false,
          fallback: ctx.props.parent ?? undefined,
        }),
    },
  },
});

const { Root, Item } = createParts(tree, { root: 'div', item: 'div' });

const data = (docs = ['guide', 'api'], src?: string[]): TreeItemData[] => [
  { value: 'docs', label: 'docs', children: docs.map(value => ({ value, label: value })) },
  { value: 'src', label: 'src', children: src?.map(value => ({ value, label: value })) ?? [] },
  { value: 'readme', label: 'readme' },
];

type TreeProps = {
  items: TreeItemData[];
  initial?: string[];
  onExpandedChange?: TreeOptions['onExpandedChange'];
};

function Tree({ items, initial = [], onExpandedChange }: TreeProps) {
  const [expanded, setExpanded] = useState(initial);
  const handleExpandedChange = (next: string[], details: ChangeDetails) => {
    onExpandedChange?.(next, details);
    setExpanded(next);
  };
  return (
    <Root items={items} expanded={expanded} onExpandedChange={handleExpandedChange}>
      {visibleTreeRows(items, expanded).map(row => (
        <Item
          key={row.item.value}
          value={row.item.value}
          parent={row.parent}
          branch={row.item.children !== undefined}
        >
          {row.item.label}
        </Item>
      ))}
    </Root>
  );
}

const row = (name: string) => screen.getByRole('treeitem', { name });

async function press(start: string, keys: string) {
  act(() => row(start).focus());
  await userEvent.keyboard(keys);
  return document.activeElement;
}

describe('createTreeNavigation', () => {
  it('Right expands a closed node', async () => {
    render(<Tree items={data()} />);
    expect(row('docs')).toHaveAttribute('aria-expanded', 'false');
    expect(await press('docs', '{ArrowRight}')).toBe(row('docs'));
    expect(row('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(row('guide')).toBeInTheDocument();
  });

  it('Right on an open node focuses its first child', async () => {
    render(<Tree items={data()} initial={['docs']} />);
    expect(await press('docs', '{ArrowRight}')).toBe(row('guide'));
    // A leaf: nothing to open, nowhere to go.
    expect(await press('guide', '{ArrowRight}')).toBe(row('guide'));
  });

  it('Left on a child focuses its parent', async () => {
    render(<Tree items={data()} initial={['docs']} />);
    expect(await press('api', '{ArrowLeft}')).toBe(row('docs'));
    // Left on the open parent collapses it; on a closed top-level node it does nothing.
    expect(await press('docs', '{ArrowLeft}')).toBe(row('docs'));
    expect(row('docs')).toHaveAttribute('aria-expanded', 'false');
    expect(await press('docs', '{ArrowLeft}')).toBe(row('docs'));
  });

  it('* expands all siblings', async () => {
    render(<Tree items={data()} />);
    expect(await press('readme', '*')).toBe(row('readme'));
    expect(row('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(row('src')).toHaveAttribute('aria-expanded', 'true');
  });

  it('Right, Left and * report list-navigation, not imperative (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(<Tree items={data()} onExpandedChange={onExpandedChange} />);
    await press('docs', '{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'list-navigation', event: expect.any(KeyboardEvent) }),
    );
    await press('docs', '{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await press('readme', '*');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs', 'src'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    expect(onExpandedChange).toHaveBeenCalledTimes(3);
  });

  it('Up/Down move through visible rows, Home/End jump', async () => {
    render(<Tree items={data()} initial={['docs']} />);
    expect(await press('docs', '{ArrowDown}')).toBe(row('guide'));
    expect(await press('api', '{ArrowDown}')).toBe(row('src'));
    expect(await press('src', '{ArrowUp}')).toBe(row('api'));
    expect(await press('guide', '{End}')).toBe(row('readme'));
    expect(await press('readme', '{Home}')).toBe(row('docs'));
    // No wrap at the ends.
    expect(await press('docs', '{ArrowUp}')).toBe(row('docs'));
  });

  it('swaps Left and Right in rtl', async () => {
    render(
      <div dir='rtl'>
        <Tree items={data()} />
      </div>,
    );
    await press('docs', '{ArrowLeft}');
    expect(row('docs')).toHaveAttribute('aria-expanded', 'true');
  });

  it('rows added after expand are reachable by Down', async () => {
    const { rerender } = render(<Tree items={data()} />);
    // `src` is a branch with no children yet; they load once it opens.
    await press('src', '{ArrowRight}');
    expect(row('src')).toHaveAttribute('aria-expanded', 'true');
    rerender(<Tree items={data(undefined, ['lib', 'index'])} />);
    expect(await press('src', '{ArrowDown}')).toBe(row('lib'));
    expect(await press('lib', '{ArrowDown}')).toBe(row('index'));
    expect(await press('index', '{ArrowLeft}')).toBe(row('src'));
  });

  it('focused row removed → focus moves to its parent', async () => {
    // The parent is not the first row, so landing on the stop (`docs`) would fail this.
    const { rerender } = render(
      <Tree items={data(undefined, ['lib', 'index'])} initial={['src']} />,
    );
    act(() => row('index').focus());
    rerender(<Tree items={data(undefined, ['lib'])} />);
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(row('src'));
    expect(row('src')).toHaveAttribute('tabindex', '0');
  });

  it('other keys fall through to roving typeahead', async () => {
    render(<Tree items={data()} initial={['docs']} />);
    expect(await press('docs', 'a')).toBe(row('api'));
  });
});
