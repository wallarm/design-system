import {
  type ComponentProps,
  type ReactElement,
  StrictMode,
  startTransition,
  useEffect,
} from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { hydrateRoot, type Root as ReactRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import {
  type TreeItemData,
  type TreeRow,
  visibleTreeRows,
} from '../../../collections/treeCollection';
import { withSource } from '../../../kernel/source';
import { checkPattern, patternProblems } from '../../../testing';
import type { Assignable } from '../../../testing/typeEquals';
import { queryAll } from '../../../tests/dom';
import { Checkbox, Group, Item, Root, Row, Toggle, useTreeItem, useTreeState } from './Tree';

interface Node {
  value: string;
  children?: Node[];
}

const DATA: Node[] = [
  { value: 'docs', children: [{ value: 'guide' }, { value: 'api' }] },
  { value: 'src', children: [{ value: 'lib' }, { value: 'index' }] },
  { value: 'readme' },
];

type FixtureProps = ComponentProps<typeof Root> & {
  data?: Node[];
  off?: string[];
  checks?: boolean;
};

function Nodes({ nodes, off, checks }: { nodes: Node[]; off: string[]; checks: boolean }) {
  return nodes.map(node => (
    <Item
      key={node.value}
      value={node.value}
      branch={node.children !== undefined}
      disabled={off.includes(node.value)}
      data-testid={node.value}
    >
      <Row data-testid={`${node.value}-row`}>
        {node.children && <Toggle aria-label='Toggle' data-testid={`${node.value}-toggle`} />}
        {checks && (
          <Checkbox data-testid={`${node.value}-check`} aria-label={`Check ${node.value}`} />
        )}
        {node.value}
      </Row>
      {node.children && (
        <Group className='data-[state=closed]:hidden'>
          <Nodes nodes={node.children} off={off} checks={checks} />
        </Group>
      )}
    </Item>
  ));
}

function Fixture({ data = DATA, off = [], checks = false, ...props }: FixtureProps) {
  return (
    <Root data-testid='tree' aria-label='Files' {...props}>
      <Nodes nodes={data} off={off} checks={checks} />
    </Root>
  );
}

const item = (key: string) => screen.getByTestId(key);
const items = () => screen.getAllByRole('treeitem');
// The rows Tab can reach: a closed branch's group is inert.
const stops = () => items().filter(el => el.tabIndex === 0 && !el.closest('[inert]'));
const selected = () =>
  items()
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.dataset.testid);
const checkedOf = (key: string) => item(`${key}-check`).getAttribute('aria-checked');
// What components/TreeView does that an APG tree doesn't: a tab stop per pressable row, no arrows
// between rows, no typeahead, and a toggle button a click can focus.
const DS_KEYS = [
  'inside a tree, which owns only treeitem',
  'a composite has one, and arrows move within it',
  'should move focus',
  'the item whose name starts with it',
];

async function keys(start: string, sequence: string) {
  act(() => item(start).focus());
  await userEvent.keyboard(sequence);
  return document.activeElement;
}
const click = (key: string) => userEvent.click(screen.getByText(key, { selector: 'div' }));

// Whether the spied add/removeEventListener ran for 'scroll' on `el`.
const scrollOn = (spy: { mock: { calls: unknown[][]; contexts: unknown[] } }, el: Element) =>
  spy.mock.calls.some((call, i) => call[0] === 'scroll' && spy.mock.contexts[i] === el);

const listeners: ((event: Event) => void)[] = [];
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('Tree primitive', () => {
  it('is checked as an APG tree minus what components/TreeView does differently', async () => {
    const cases: FixtureProps[] = [
      {},
      { defaultExpanded: ['docs'] },
      { selectable: true, defaultValue: 'api', defaultExpanded: ['docs', 'src'] },
      { selectable: true, multiple: true, defaultValue: ['guide', 'readme'] },
      { off: ['docs'] },
      { dir: 'rtl', defaultExpanded: ['src'] },
      { checks: true, defaultChecked: ['guide'], defaultExpanded: ['docs'] },
      { off: ['docs', 'src', 'readme'] },
      { disabled: true },
    ];
    for (const props of cases) {
      const { unmount } = render(<Fixture {...props} />);
      // Right opens and Left closes whatever the direction, as components/TreeView.
      const rtl = ['should expand a closed branch', 'should collapse an open branch'];
      const exempt = props.dir === 'rtl' ? [...DS_KEYS, ...rtl] : DS_KEYS;
      await checkPattern(item('tree'), 'tree', { act, exempt });
      unmount();
    }
  });

  it('breaking aria-expanded is reported: an item with a group but branch={false}', async () => {
    render(
      <Root data-testid='tree' aria-label='Files' defaultExpanded={['docs']}>
        <Item value='docs' branch={false}>
          <Row>docs</Row>
          {/* Open, so the group isn't inert: an inert one hides its items from the check. */}
          <Group>
            <Item value='guide'>
              <Row>guide</Row>
            </Item>
          </Group>
        </Item>
      </Root>,
    );
    const problems = await patternProblems(item('tree'), 'tree', { act });
    expect(problems.join('\n')).toMatch(/aria-expanded/);
  });

  it('renders a named tree: treeitems, groups, aria-expanded on branches, a closed group inert', () => {
    render(<Fixture defaultExpanded={['docs']} />);
    expect(screen.getByRole('tree')).toHaveAttribute('data-slot', 'tree-view');
    expect(items()).toHaveLength(3 + 2 + 2);
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
    expect(item('readme')).not.toHaveAttribute('aria-expanded');
    const [open, closed] = screen.getAllByRole('group', { hidden: true });
    expect(open).toHaveAttribute('data-state', 'open');
    expect(open).not.toHaveAttribute('inert');
    expect(closed).toHaveAttribute('data-state', 'closed');
    expect(closed).toHaveAttribute('inert');
    expect(item('docs-row')).toHaveAttribute('data-state', 'open');
    expect(item('tree')).not.toHaveAttribute('aria-multiselectable');
  });

  it('the toggle opens and closes its branch with (value, details), and keeps the focus a click gives it', async () => {
    const onExpandedChange = rs.fn();
    render(<Fixture onExpandedChange={onExpandedChange} />);
    expect(item('docs-toggle')).toHaveAttribute('tabindex', '-1');
    expect(item('docs-toggle')).not.toHaveAttribute('aria-hidden');
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(item('docs-toggle')).toHaveFocus();
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('Right and Left on a row (the JSX-children fallback) report list-navigation, not imperative (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(<Fixture onExpandedChange={onExpandedChange} />);
    await keys('docs', '{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'list-navigation', event: expect.any(KeyboardEvent) }),
    );
    await keys('docs', '{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
  });

  it('keys on the focused toggle are its row’s: Right/Left open and close, Enter presses the row', async () => {
    render(<Fixture />);
    await userEvent.click(item('docs-toggle'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{ArrowRight}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    expect(item('docs-toggle')).toHaveFocus();
  });

  it('not selectable: pressing a branch row toggles it, a leaf row does nothing but takes focus', async () => {
    render(<Fixture />);
    await click('docs');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(item('docs')).toHaveFocus();
    // A click in the subtree belongs to the child row, not to the branch around it.
    await click('guide');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(item('guide')).toHaveFocus();
    await keys('docs', '{Enter}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    expect(item('readme')).not.toHaveAttribute('aria-selected');
  });

  it('single: a press selects the row, pressing it again clears it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable onValueChange={onValueChange} />);
    await click('readme');
    expect(selected()).toEqual(['readme']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'readme',
      expect.objectContaining({ reason: 'item-press' }),
    );
    await click('src');
    expect(selected()).toEqual(['src']);
    // Selecting a branch row doesn't open it; the toggle does.
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
    await click('src');
    expect(selected()).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
  });

  it('multiple: each press toggles its row, Shift+click too (no ranges)', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture selectable multiple defaultExpanded={['docs']} onValueChange={onValueChange} />,
    );
    expect(item('tree')).toHaveAttribute('aria-multiselectable', 'true');
    await click('readme');
    await click('guide');
    expect(selected()).toEqual(['guide', 'readme']);
    await click('readme');
    expect(onValueChange).toHaveBeenLastCalledWith(['guide'], expect.anything());
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(screen.getByText('src', { selector: 'div' }));
    await user.keyboard('{/Shift}');
    expect(selected()).toEqual(['guide', 'src']);
  });

  it('an item with selectable={false}: no aria-selected, no tab stop, a press does nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <Root data-testid='tree' aria-label='Files' selectable multiple onValueChange={onValueChange}>
        <Item value='a' data-testid='a'>
          <Row>a</Row>
        </Item>
        <Item value='folder' branch selectable={false} data-testid='folder'>
          <Row>folder</Row>
          <Group />
        </Item>
      </Root>,
    );
    expect(item('folder')).not.toHaveAttribute('aria-selected');
    expect(stops()).toEqual([item('a')]);
    await click('folder');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item('folder')).toHaveAttribute('aria-expanded', 'false');
    expect(item('folder')).toHaveFocus();
  });

  it('the toggle does not select its row', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable onValueChange={onValueChange} />);
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('tab stops: every branch, or in a selectable tree every row; shown and enabled only', async () => {
    const { unmount } = render(<Fixture defaultExpanded={['docs']} />);
    expect(stops()).toEqual([item('docs'), item('src')]);
    unmount();
    render(
      <>
        <button type='button'>before</button>
        <Fixture selectable defaultValue='api' defaultExpanded={['docs']} off={['guide']} />
      </>,
    );
    expect(stops()).toEqual([item('docs'), item('api'), item('src'), item('readme')]);
    await userEvent.tab();
    await userEvent.tab();
    expect(item('docs')).toHaveFocus();
    await userEvent.tab();
    expect(item('api')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(item('docs')).toHaveFocus();
  });

  it('Enter and Space press the focused row; Right opens and Left closes a branch, focus stays', async () => {
    render(<Fixture selectable />);
    await keys('readme', '{Enter}');
    expect(selected()).toEqual(['readme']);
    await keys('docs', ' ');
    expect(selected()).toEqual(['docs']);
    expect(await keys('docs', '{ArrowRight}')).toBe(item('docs'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(await keys('docs', '{ArrowRight}')).toBe(item('docs'));
    expect(await keys('docs', '{ArrowLeft}')).toBe(item('docs'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('Up/Down/Home/End, * and letters do nothing', async () => {
    render(<Fixture defaultExpanded={['docs']} />);
    for (const key of ['{ArrowDown}', '{ArrowUp}', '{Home}', '{End}', '*', 'r']) {
      expect(await keys('docs', key)).toBe(item('docs'));
    }
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
  });

  it('a key a row does not take goes on to the rows around it', async () => {
    const { unmount } = render(<Fixture defaultExpanded={['docs']} />);
    // guide is a leaf of an unselectable tree: Left and Enter close docs around it.
    await keys('guide', '{ArrowLeft}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(item('docs-toggle'));
    await keys('guide', '{Enter}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    unmount();
    // A selectable row takes Enter and Space itself; Left goes on from a leaf.
    render(<Fixture selectable defaultExpanded={['docs']} off={['api']} />);
    await keys('guide', '{Enter}');
    expect(selected()).toEqual(['guide']);
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    // A disabled row takes nothing: Enter presses docs around it.
    await keys('api', '{Enter}');
    expect(selected()).toEqual(['docs']);
    await keys('guide', '{ArrowLeft}');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('a disabled row is marked, no tab stop, not pressable, its toggle disabled, a click still focuses it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable off={['src']} onValueChange={onValueChange} />);
    expect(item('src')).toHaveAttribute('aria-disabled', 'true');
    expect(item('src')).not.toHaveAttribute('aria-selected');
    expect(item('src')).toHaveAttribute('tabindex', '-1');
    expect(item('src-row')).toHaveAttribute('data-disabled');
    expect(item('src-toggle')).toBeDisabled();
    await click('src');
    expect(item('src')).toHaveFocus();
    await userEvent.keyboard('{Enter}{ArrowRight}');
    await userEvent.click(item('src-toggle'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
  });

  it('a disabled Root disables every row and marks the tree', async () => {
    render(<Fixture selectable disabled />);
    expect(item('tree')).toHaveAttribute('aria-disabled', 'true');
    expect(stops()).toEqual([]);
    await click('readme');
    expect(selected()).toEqual([]);
  });

  it('controlled expanded stays when the consumer ignores the change; cancel() vetoes it uncontrolled', async () => {
    const { unmount } = render(<Fixture expanded={[]} />);
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
    unmount();
    render(<Fixture onExpandedChange={(_value, details) => details.cancel()} />);
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('a value that names no row: no crash, a press replaces it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable value='missing' off={['docs']} onValueChange={onValueChange} />);
    expect(selected()).toEqual([]);
    expect(stops()).toEqual([item('src'), item('readme')]);
    await click('readme');
    expect(onValueChange).toHaveBeenCalledWith('readme', expect.anything());
  });

  it('children that load after a branch opens keep selection and checks by key', async () => {
    const tree = (src: Node[]) => (
      <Fixture
        data={[{ value: 'src', children: src }]}
        selectable
        multiple
        checks
        defaultValue={['lib']}
        defaultChecked={['lib']}
      />
    );
    const { rerender } = render(tree([]));
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
    await keys('src', '{ArrowRight}');
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    rerender(tree([{ value: 'lib' }, { value: 'index' }]));
    expect(stops()).toContain(item('lib'));
    expect(selected()).toEqual(['lib']);
    expect(checkedOf('lib')).toBe('true');
    expect(checkedOf('src')).toBe('mixed');
  });

  it('checks: a leaf checks, its branch shows mixed, the branch checks everything under it', async () => {
    const onCheckedChange = rs.fn();
    render(<Fixture checks defaultExpanded={['docs']} onCheckedChange={onCheckedChange} />);
    expect(checkedOf('guide')).toBe('false');
    expect(item('guide-check')).toHaveAttribute('role', 'checkbox');
    await userEvent.click(item('guide-check'));
    expect(item('guide-check')).toHaveFocus();
    expect(checkedOf('guide')).toBe('true');
    expect(checkedOf('docs')).toBe('mixed');
    expect(item('docs-check')).toHaveAttribute('data-state', 'indeterminate');
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      ['guide'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(item('docs-check'));
    expect(onCheckedChange).toHaveBeenLastCalledWith(['guide', 'api'], expect.anything());
    expect(checkedOf('docs')).toBe('true');
    expect(item('api-check')).toHaveAttribute('data-state', 'checked');
    // The checkbox click is not a row press: docs stays open.
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
  });

  it('checks: each enabled checkbox is a tab stop after its row; Space checks it, Enter presses the row', async () => {
    render(<Fixture checks selectable defaultExpanded={['docs']} off={['api']} />);
    const order = queryAll(document, '[tabindex="0"]', HTMLElement).filter(
      el => !el.closest('[inert]'),
    );
    expect(order.map(el => el.dataset.testid)).toEqual([
      'docs',
      'docs-check',
      'guide',
      'guide-check',
      'src',
      'src-check',
      'readme',
      'readme-check',
    ]);
    await keys('guide-check', ' ');
    expect(checkedOf('guide')).toBe('true');
    expect(selected()).toEqual([]);
    await keys('guide-check', '{Enter}');
    expect(selected()).toEqual(['guide']);
    expect(checkedOf('guide')).toBe('true');
    // api is disabled, so docs is fully checked once guide is: its toggle unchecks guide only.
    await userEvent.click(item('docs-check'));
    expect(checkedOf('guide')).toBe('false');
    await userEvent.click(item('api-check'));
    expect(checkedOf('api')).toBe('false');
  });

  it('checks: Space on a row presses the row, not its checkbox', async () => {
    render(<Fixture checks selectable />);
    await keys('readme', ' ');
    expect(selected()).toEqual(['readme']);
    expect(checkedOf('readme')).toBe('false');
  });

  it('checks: checkStrategy independent checks one row without cascading', async () => {
    render(<Fixture checks checkStrategy='independent' defaultExpanded={['docs']} />);
    await userEvent.click(item('docs-check'));
    expect(checkedOf('docs')).toBe('true');
    expect(checkedOf('guide')).toBe('false');
  });

  it('the treeitem carries no aria-checked; the checkbox does', () => {
    render(<Fixture checks defaultChecked={['readme']} />);
    expect(item('readme')).not.toHaveAttribute('aria-checked');
    expect(checkedOf('readme')).toBe('true');
  });

  it('StrictMode keeps the tab stops and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture selectable onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([item('docs'), item('src'), item('readme')]);
    await click('readme');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('cascades data-testid: tree--item, --row, --toggle, --group, --checkbox', () => {
    render(
      <Root data-testid='tree' aria-label='Files'>
        <Item value='docs' branch>
          <Row>
            <Toggle aria-label='Toggle' />
            <Checkbox aria-label='Check' />
            docs
          </Row>
          <Group>
            <Item value='guide'>
              <Row>guide</Row>
            </Item>
          </Group>
        </Item>
      </Root>,
    );
    expect(screen.getAllByTestId('tree--item')).toEqual(items());
    for (const slot of ['toggle', 'group', 'checkbox']) {
      expect(screen.getByTestId(`tree--${slot}`)).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('tree--row')).toHaveLength(2);
  });

  it('forwards data-analytics-id and data-analytics-props to the treeitem', async () => {
    const captured = rs.fn();
    const listener = (event: Event) => {
      const target =
        event.target instanceof Element ? event.target.closest('[data-analytics-id]') : null;
      if (target) captured(target.getAttribute('data-analytics-id'));
    };
    document.addEventListener('click', listener, true);
    listeners.push(listener);
    render(
      <Root aria-label='Files'>
        <Item value='readme' data-analytics-id='OPEN_README' data-analytics-props='{"a":1}'>
          <Row>readme</Row>
        </Item>
      </Root>,
    );
    const row = screen.getByRole('treeitem');
    expect(row).toHaveAttribute('data-analytics-props', '{"a":1}');
    await userEvent.click(screen.getByText('readme'));
    expect(captured).toHaveBeenCalledWith('OPEN_README');
  });

  it('keeps options and item inputs off the DOM', () => {
    render(<Fixture selectable multiple checkStrategy='leaf' defaultValue={['readme']} />);
    const root = item('tree');
    for (const attr of ['multiple', 'selectable', 'checkstrategy', 'value', 'expanded']) {
      expect(root).not.toHaveAttribute(attr);
    }
    for (const attr of ['branch', 'parent', 'value']) {
      expect(item('docs')).not.toHaveAttribute(attr);
    }
  });

  it('useTreeState and useTreeItem read the Root and the enclosing Item', async () => {
    function Probe() {
      const key = useTreeItem()?.value ?? '';
      const open = useTreeState(state => state.expanded.includes(key));
      return <output>{`${key}:${open}`}</output>;
    }
    render(
      <Root aria-label='Files'>
        <Item value='docs' branch>
          <Row>
            <Toggle aria-label='Toggle' data-testid='toggle' />
            docs <Probe />
          </Row>
        </Item>
      </Root>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('docs:false');
    await userEvent.click(item('toggle'));
    expect(screen.getByRole('status')).toHaveTextContent('docs:true');
  });

  it('types the value by multiple and requires an item value', () => {
    const itemNeedsValue: Assignable<{ children: string }, ComponentProps<typeof Item>> = false;
    const multipleTakesArray: Assignable<
      { 'aria-label': string; multiple: true; defaultValue: 'a' },
      ComponentProps<typeof Root>
    > = false;
    const itemWithValue: Assignable<
      { value: string; children: string },
      ComponentProps<typeof Item>
    > = true;
    const multipleWithArray: Assignable<
      { 'aria-label': string; multiple: true; defaultValue: string[] },
      ComponentProps<typeof Root>
    > = true;
    expect([itemNeedsValue, multipleTakesArray, itemWithValue, multipleWithArray]).toEqual([
      false,
      false,
      true,
      true,
    ]);
    // What an untyped caller may pass anyway.
    const item: ComponentProps<typeof Item> = { value: 'a', children: 'a' };
    Reflect.deleteProperty(item, 'value');
    const stringValue: ComponentProps<typeof Root> = { 'aria-label': 'Multiple', multiple: true };
    Reflect.set(stringValue, 'defaultValue', 'a');
    render(
      <>
        <Root aria-label='Single' defaultValue='a' onValueChange={(value: string | null) => value}>
          <Item {...item} />
        </Root>
        <Root {...stringValue} />
        <Root aria-label='Multiple' multiple onValueChange={(value: string[]) => value} />
        <Root aria-label='Expanded' onExpandedChange={(value: string[]) => value} />
      </>,
    );
    expect(screen.getAllByRole('tree')).toHaveLength(4);
  });

  describe('flat mode (items)', () => {
    // The UI SDK example: 100 folders of 100 files each.
    const FOLDERS: TreeItemData[] = Array.from({ length: 100 }, (_, f) => ({
      value: `folder-${f + 1}`,
      label: `folder-${f + 1}`,
      children: Array.from({ length: 100 }, (_, i) => ({
        value: `folder-${f + 1}/file-${i + 1}`,
        label: `file-${i + 1}`,
      })),
    }));
    const renders = new Map<string, number>();
    const flush = () => act(() => Promise.resolve());

    // Counts its renders: it reads the Root's state, so any store change re-renders it.
    function Counter({ value }: { value: string }) {
      useTreeState(state => state.expanded);
      renders.set(value, (renders.get(value) ?? 0) + 1);
      return null;
    }

    type FlatProps = ComponentProps<typeof Root> & {
      from?: number;
      to?: number;
      checks?: boolean;
    };

    // A window of the visible rows, as a virtualized list renders them: flat sibling Items. Each
    // row's element is kept, so React re-renders a mounted row only for a store change.
    const elements = new Map<string, ReactElement>();
    const rowElement = (row: TreeRow, checks: boolean) => {
      const at = `${row.item.value}:${checks}`;
      let element = elements.get(at);
      if (!element) {
        element = (
          <Item key={row.item.value} value={row.item.value} data-testid={row.item.value}>
            <Row>
              {checks && (
                <Checkbox
                  data-testid={`${row.item.value}-check`}
                  aria-label={`Check ${row.item.value}`}
                />
              )}
              {row.item.label}
              <Counter value={row.item.value} />
            </Row>
          </Item>
        );
        elements.set(at, element);
      }
      return element;
    };
    function Rows({ from, to, checks }: { from: number; to: number; checks: boolean }) {
      const expanded = useTreeState(state => state.expanded) ?? [];
      return visibleTreeRows(FOLDERS, expanded)
        .slice(from, to)
        .map(row => rowElement(row, checks));
    }

    function Flat({ from = 0, to = 10, checks = false, children, ...props }: FlatProps) {
      return (
        <Root data-testid='tree' aria-label='Files' items={FOLDERS} {...props}>
          {children}
          <Rows from={from} to={to} checks={checks} />
        </Root>
      );
    }

    afterEach(() => {
      renders.clear();
      elements.clear();
    });

    it('End reports the last visible row and focuses it once it renders', async () => {
      const onHighlight = rs.fn();
      const view = render(<Flat defaultExpanded={['folder-1']} onHighlight={onHighlight} />);
      act(() => item('folder-1').focus());
      await userEvent.keyboard('{End}');
      expect(onHighlight).toHaveBeenLastCalledWith(
        'folder-100',
        expect.objectContaining({ index: 199 }),
      );
      view.rerender(
        <Flat defaultExpanded={['folder-1']} onHighlight={onHighlight} from={190} to={200} />,
      );
      await flush();
      expect(document.activeElement).toBe(item('folder-100'));
      expect(item('folder-100')).toHaveAttribute('tabindex', '0');
    });

    it('aria-level, aria-posinset and aria-setsize come from the data', () => {
      let api: { rows(): unknown; row(key: string): unknown } | undefined;
      function Probe() {
        // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
        api = useTreeState((_state, a) => a);
        return null;
      }
      render(
        <Flat defaultExpanded={['folder-1']}>
          <Probe />
        </Flat>,
      );
      expect(item('folder-1')).toHaveAttribute('aria-level', '1');
      expect(item('folder-1')).toHaveAttribute('aria-posinset', '1');
      expect(item('folder-1')).toHaveAttribute('aria-setsize', '100');
      expect(item('folder-1')).toHaveAttribute('aria-expanded', 'true');
      expect(item('folder-1/file-3')).toHaveAttribute('aria-level', '2');
      expect(item('folder-1/file-3')).toHaveAttribute('aria-posinset', '3');
      expect(item('folder-1/file-3')).toHaveAttribute('aria-setsize', '100');
      expect(item('folder-1/file-3')).not.toHaveAttribute('aria-expanded');
      expect(api?.rows()).toHaveLength(200);
      expect(api?.rows()).toBe(api?.rows());
      expect(api?.row('folder-2')).toMatchObject({ level: 1, index: 101, parent: null });
    });

    it('Right on a closed folder opens it; Left on a file goes to its folder', async () => {
      const onExpandedChange = rs.fn();
      render(<Flat defaultExpanded={['folder-1']} onExpandedChange={onExpandedChange} />);
      expect(await keys('folder-1/file-2', '{ArrowLeft}')).toBe(item('folder-1'));
      await userEvent.keyboard('{ArrowLeft}');
      expect(onExpandedChange).toHaveBeenLastCalledWith([], expect.anything());
      expect(item('folder-2')).toHaveAttribute('aria-expanded', 'false');
      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(item('folder-2'));
      await userEvent.keyboard('{ArrowRight}');
      expect(onExpandedChange).toHaveBeenLastCalledWith(['folder-2'], expect.anything());
      expect(item('folder-2')).toHaveAttribute('aria-expanded', 'true');
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(item('folder-2/file-1'));
    });

    it('the cascade over unmounted children gives the folder mixed', async () => {
      const onCheckedChange = rs.fn();
      render(
        <Flat checks defaultChecked={['folder-2/file-1']} onCheckedChange={onCheckedChange} />,
      );
      expect(checkedOf('folder-2')).toBe('mixed');
      expect(checkedOf('folder-3')).toBe('false');
      await userEvent.click(item('folder-2-check'));
      expect(onCheckedChange.mock.lastCall?.[0]).toHaveLength(100);
      expect(checkedOf('folder-2')).toBe('true');
    });

    it('with checkboxes it stays one tab stop: Space checks, the treeitem carries aria-checked', async () => {
      const small: TreeItemData[] = DATA.map(n => ({
        value: n.value,
        label: n.value,
        children: n.children?.map(c => ({ value: c.value, label: c.value })),
      }));
      function Checked({ checks }: { checks: boolean }) {
        const expanded = useTreeState(state => state.expanded) ?? [];
        return visibleTreeRows(small, expanded).map(({ item: node }) => (
          <Item key={node.value} value={node.value} data-testid={node.value}>
            <Row>
              {node.children && <Toggle data-testid={`${node.value}-toggle`} />}
              {checks && <Checkbox data-testid={`${node.value}-check`} />}
              {node.label}
            </Row>
          </Item>
        ));
      }
      const onCheckedChange = rs.fn();
      const view = render(
        <Root
          data-testid='tree'
          aria-label='Files'
          items={small}
          defaultExpanded={['docs']}
          onCheckedChange={onCheckedChange}
        >
          <Checked checks />
        </Root>,
      );
      expect(item('guide-check')).not.toHaveAttribute('tabindex');
      expect(item('guide-check')).toHaveAttribute('aria-hidden', 'true');
      expect(item('docs-toggle')).toHaveAttribute('aria-hidden', 'true');
      await keys('docs', '{ArrowDown} ');
      expect(onCheckedChange).toHaveBeenLastCalledWith(
        ['guide'],
        expect.objectContaining({ reason: 'item-press' }),
      );
      expect(item('guide')).toHaveAttribute('aria-checked', 'true');
      expect(item('docs')).toHaveAttribute('aria-checked', 'mixed');
      expect(item('readme')).toHaveAttribute('aria-checked', 'false');
      await userEvent.click(item('readme-check'));
      expect(document.activeElement).toBe(item('readme'));
      await userEvent.click(item('src-toggle'));
      expect(document.activeElement).toBe(item('src'));
      expect(item('src')).toHaveAttribute('aria-expanded', 'true');
      expect(item('readme')).toHaveAttribute('aria-checked', 'true');
      await keys('docs', '{Enter}');
      expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
      await checkPattern(item('tree'), 'tree', { act });
      view.rerender(
        <Root data-testid='tree' aria-label='Files' items={small}>
          <Checked checks={false} />
        </Root>,
      );
      expect(item('docs')).not.toHaveAttribute('aria-checked');
    });

    it('typeahead reaches an unmounted row', async () => {
      const onHighlight = rs.fn();
      render(<Flat onHighlight={onHighlight} />);
      await keys('folder-1', 'folder-50');
      expect(onHighlight).toHaveBeenLastCalledWith(
        'folder-50',
        expect.objectContaining({ index: 49 }),
      );
    });

    it('Space continues a typeahead query instead of pressing the row', async () => {
      const onValueChange = rs.fn();
      const data = [
        { value: 'a', label: 'new file' },
        { value: 'b', label: 'new folder' },
      ];
      render(
        <Root aria-label='Files' items={data} selectable onValueChange={onValueChange}>
          {data.map(d => (
            <Item key={d.value} value={d.value} data-testid={d.value}>
              <Row>{d.label}</Row>
            </Item>
          ))}
        </Root>,
      );
      expect(await keys('a', 'new fo')).toBe(item('b'));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('mounting rows does not re-render every row in flat mode', () => {
      const view = render(<Flat />);
      const first = renders.get('folder-1');
      view.rerender(<Flat to={20} />);
      expect(renders.get('folder-1')).toBe(first);
      expect(renders.get('folder-15')).toBe(1);
    });

    it('one tab stop in flat mode', async () => {
      render(<Flat defaultExpanded={['folder-1']} />);
      expect(stops().map(el => el.dataset.testid)).toEqual(['folder-1']);
      await keys('folder-1', '{ArrowDown}{ArrowDown}');
      expect(stops().map(el => el.dataset.testid)).toEqual(['folder-1/file-2']);
      expect(item('folder-1/file-2').getAttribute('aria-selected')).toBeNull();
    });

    it('Enter and Space activate: a selectable flat tree selects the row', async () => {
      const onValueChange = rs.fn();
      render(<Flat selectable onValueChange={onValueChange} />);
      await keys('folder-1', '{ArrowDown}{Enter}');
      expect(onValueChange).toHaveBeenLastCalledWith('folder-2', expect.anything());
      await userEvent.keyboard('{ArrowDown} ');
      expect(onValueChange).toHaveBeenLastCalledWith('folder-3', expect.anything());
    });

    it('an item disabled in the data is disabled, and still takes focus', async () => {
      const data = FOLDERS.map((f, i) => (i === 1 ? { ...f, disabled: true } : f));
      const onValueChange = rs.fn();
      render(
        <Root aria-label='Files' items={data} selectable onValueChange={onValueChange}>
          {data.slice(0, 3).map(f => (
            <Item key={f.value} value={f.value} data-testid={f.value}>
              <Row>{f.label}</Row>
            </Item>
          ))}
        </Root>,
      );
      expect(item('folder-2')).toHaveAttribute('aria-disabled', 'true');
      await keys('folder-1', '{ArrowDown}{Enter}');
      expect(document.activeElement).toBe(item('folder-2'));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("an item's own disabled prop blocks Enter, Space and its checkbox in flat mode", async () => {
      const onValueChange = rs.fn();
      const onCheckedChange = rs.fn();
      render(
        <Root
          aria-label='Files'
          items={FOLDERS}
          selectable
          onValueChange={onValueChange}
          onCheckedChange={onCheckedChange}
        >
          {FOLDERS.slice(0, 3).map(f => (
            <Item
              key={f.value}
              value={f.value}
              disabled={f.value === 'folder-2'}
              data-testid={f.value}
            >
              <Row>
                <Checkbox data-testid={`${f.value}-check`} aria-label={`Check ${f.value}`} />
                {f.label}
              </Row>
            </Item>
          ))}
        </Root>,
      );
      expect(item('folder-2')).toHaveAttribute('aria-disabled', 'true');
      await keys('folder-1', '{ArrowDown}{Enter} ');
      expect(document.activeElement).toBe(item('folder-2'));
      await userEvent.click(item('folder-2-check'));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    describe('paging (onLoadMore, status)', () => {
      const scrollTo = (el: Element, top: number) => {
        Object.defineProperties(el, {
          clientHeight: { configurable: true, get: () => 200 },
          scrollHeight: { configurable: true, get: () => 400 },
        });
        el.scrollTop = top;
        fireEvent.scroll(el);
      };

      it('End onto the last visible row asks once; the same count asks no more', async () => {
        const onLoadMore = rs.fn();
        const view = render(<Flat onLoadMore={onLoadMore} />);
        act(() => item('folder-1').focus());
        await userEvent.keyboard('{End}');
        expect(onLoadMore).toHaveBeenCalledTimes(1);
        view.rerender(<Flat onLoadMore={onLoadMore} from={90} to={100} />);
        await flush();
        await userEvent.keyboard('{End}{ArrowDown}');
        expect(onLoadMore).toHaveBeenCalledTimes(1);
      });

      it('after an error, ArrowDown and End at the last row each retry once', async () => {
        const onLoadMore = rs.fn();
        const view = render(<Flat onLoadMore={onLoadMore} from={90} to={100} />);
        act(() => item('folder-100').focus());
        await userEvent.keyboard('{ArrowDown}');
        expect(onLoadMore).toHaveBeenCalledTimes(1);
        view.rerender(<Flat onLoadMore={onLoadMore} status='error' from={90} to={100} />);
        await userEvent.keyboard('{ArrowDown}');
        expect(onLoadMore).toHaveBeenCalledTimes(2);
        view.rerender(<Flat onLoadMore={onLoadMore} status='loading' from={90} to={100} />);
        await userEvent.keyboard('{End}');
        expect(onLoadMore).toHaveBeenCalledTimes(2);
        view.rerender(<Flat onLoadMore={onLoadMore} status='error' from={90} to={100} />);
        await userEvent.keyboard('{End}');
        expect(onLoadMore).toHaveBeenCalledTimes(3);
      });

      it('a disabled last row still takes focus, so End onto it pages (UI SDK focusableWhenDisabled)', async () => {
        const onLoadMore = rs.fn();
        const items: TreeItemData[] = [
          { value: 'a', label: 'a' },
          { value: 'b', label: 'b' },
          { value: 'c', label: 'c', disabled: true },
        ];
        render(
          <Root data-testid='tree' aria-label='Files' items={items} onLoadMore={onLoadMore}>
            {items.map(row => (
              <Item key={row.value} value={row.value} data-testid={row.value}>
                <Row>{row.label}</Row>
              </Item>
            ))}
          </Root>,
        );
        act(() => item('a').focus());
        await userEvent.keyboard('{End}');
        expect(document.activeElement).toBe(item('c'));
        expect(onLoadMore).toHaveBeenCalledTimes(1);
      });

      it('a scroll of the root within 40px of its end asks once', () => {
        const onLoadMore = rs.fn();
        render(<Flat onLoadMore={onLoadMore} />);
        scrollTo(item('tree'), 159);
        expect(onLoadMore).not.toHaveBeenCalled();
        scrollTo(item('tree'), 160);
        expect(onLoadMore).toHaveBeenCalledTimes(1);
      });

      it('aria-busy is on the tree only while loading', () => {
        const { rerender } = render(<Flat onLoadMore={rs.fn()} status='loading' />);
        expect(item('tree')).toHaveAttribute('aria-busy', 'true');
        rerender(<Flat onLoadMore={rs.fn()} status='idle' />);
        expect(item('tree')).not.toHaveAttribute('aria-busy');
        rerender(<Flat />);
        expect(item('tree')).not.toHaveAttribute('aria-busy');
      });

      it('without the props: no scroll listener', () => {
        const add = rs.spyOn(HTMLElement.prototype, 'addEventListener');
        try {
          render(<Flat />);
          expect(scrollOn(add, item('tree'))).toBe(false);
        } finally {
          add.mockRestore();
        }
      });
    });

    it('is checked as an APG tree when every row renders', async () => {
      const small: TreeItemData[] = DATA.map(n => ({
        value: n.value,
        label: n.value,
        children: n.children?.map(c => ({ value: c.value, label: c.value })),
      }));
      function All() {
        const expanded = useTreeState(state => state.expanded) ?? [];
        return visibleTreeRows(small, expanded).map(row => (
          <Item key={row.item.value} value={row.item.value}>
            <Row>{row.item.label}</Row>
          </Item>
        ));
      }
      render(
        <Root data-testid='tree' aria-label='Files' items={small} defaultExpanded={['docs']}>
          <All />
        </Root>,
      );
      await checkPattern(item('tree'), 'tree', { act });
    });
  });
  it('nested mode ignores onLoadMore, with one dev warning per mount', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const add = rs.spyOn(HTMLElement.prototype, 'addEventListener');
    try {
      const onLoadMore = rs.fn();
      const { rerender, unmount } = render(<Fixture onLoadMore={onLoadMore} />);
      rerender(<Fixture onLoadMore={onLoadMore} status='error' />);
      await keys('docs', '{End}{ArrowDown}');
      expect(onLoadMore).not.toHaveBeenCalled();
      expect(scrollOn(add, item('tree'))).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain('onLoadMore');
      unmount();
      render(<Fixture onLoadMore={onLoadMore} />);
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
      add.mockRestore();
    }
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 tree fix, titled by its commit subject. `current`
// (87353eeb) is probed with the c0159a7b ports below.
describe('UI SDK 64223f12 tree fixes', () => {
  function Leaf({ value }: { value: string }) {
    return (
      <Item value={value} data-testid={value}>
        <Row>
          <Checkbox data-testid={`${value}-check`} aria-label={`Check ${value}`} />
          {value}
        </Row>
      </Item>
    );
  }
  function Rows({ gen, values }: { gen: number; values: string[] }) {
    return (
      <Root aria-label='Files' defaultExpanded={['env']}>
        <Item value='env' branch data-testid='env'>
          <Row>
            <Checkbox data-testid='env-check' aria-label='Check env' />
            env
          </Row>
          <Group>
            {values.map(value => (
              <Leaf key={`${gen}-${value}`} value={value} />
            ))}
          </Group>
        </Item>
      </Root>
    );
  }

  // 0df3568a, from packages/web/test/tree-rows.test.ts. Nested mode has no aria-posinset (the
  // groups give the place), so the rows' place shows as the tree's shape: the branch's check
  // reaches every row, and its mixed state counts each once.
  it("keep a tree row's place when it is written again as a new element", async () => {
    const { rerender } = render(<Rows gen={1} values={['a', 'b']} />);
    rerender(<Rows gen={2} values={['new', 'a', 'b']} />);
    expect(items().map(el => el.dataset.testid)).toEqual(['env', 'new', 'a', 'b']);
    await userEvent.click(item('a-check'));
    expect(checkedOf('env')).toBe('mixed');
    await userEvent.click(item('env-check'));
    expect(['new', 'a', 'b'].map(checkedOf)).toEqual(['true', 'true', 'true']);
    expect(checkedOf('env')).toBe('true');
  });

  // 6c1ea680, from packages/react/test/tree-hydration.test.tsx. Ours takes an item's parent from
  // the Item around it (context), not from the parent's props, and renders no aria-level in nested
  // mode, so the depth shows as the parent the check cascade follows.
  it("keep a tree item's depth when a render yields inside its branch", async () => {
    // Longer than React's 5ms time slice, so hydration yields between a branch and its items.
    function Slow() {
      const until = performance.now() + 10;
      while (performance.now() < until) {
        // Busy: hold the render past the slice.
      }
      return null;
    }
    let done: () => void = () => undefined;
    const hydrated = new Promise<void>(resolve => {
      done = resolve;
    });
    function App() {
      useEffect(() => done(), []);
      return (
        <Root aria-label='Files' defaultExpanded={['src', 'components']}>
          <Item value='src' branch data-testid='src'>
            <Row>
              <Checkbox data-testid='src-check' aria-label='Check src' />
              src
            </Row>
            <Group>
              <Item value='components' branch data-testid='components'>
                <Row>
                  <Checkbox data-testid='components-check' aria-label='Check components' />
                  components
                </Row>
                <Group>
                  <Slow />
                  <Leaf value='button.tsx' />
                </Group>
              </Item>
            </Group>
          </Item>
        </Root>
      );
    }
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<App />);
    const errors = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    let root: ReactRoot | undefined;
    try {
      startTransition(() => {
        root = hydrateRoot(container, <App />);
      });
      await hydrated;
      expect(errors.mock.calls).toEqual([]);
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
      errors.mockRestore();
    }
    await userEvent.click(item('src-check'));
    expect(checkedOf('button.tsx')).toBe('true');
    expect(checkedOf('components')).toBe('true');
    act(() => root?.unmount());
    container.remove();
  });
});

// Ported from UI SDK c0159a7b packages/core/test/tree.test.ts ("the current item takes the stop",
// "a key on a child never reaches its parent's handler", "onAction hears how its item was chosen",
// "loading children"), on our parts.
describe('UI SDK c0159a7b: onAction, current and loadChildren', () => {
  const flush = () => act(() => Promise.resolve());
  const small: TreeItemData[] = [
    {
      value: 'src',
      label: 'src',
      children: [
        { value: 'index.ts', label: 'index.ts' },
        { value: 'lib', label: 'lib', children: [{ value: 'util.ts', label: 'util.ts' }] },
      ],
    },
    { value: 'docs', label: 'docs', children: [{ value: 'README.md', label: 'README.md' }] },
  ];
  function Rows() {
    const expanded = useTreeState(state => state.expanded) ?? [];
    return visibleTreeRows(small, expanded).map(row => (
      <Item key={row.item.value} value={row.item.value} data-testid={row.item.value}>
        <Row>{row.item.label}</Row>
      </Item>
    ));
  }
  function All(props: ComponentProps<typeof Root>) {
    return (
      <Root data-testid='tree' aria-label='Files' items={small} {...props}>
        <Rows />
      </Root>
    );
  }

  it('the current item takes the stop, and its ancestors start expanded', () => {
    const onExpandedChange = rs.fn();
    render(<All current='util.ts' onExpandedChange={onExpandedChange} />);
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    expect(item('lib')).toHaveAttribute('aria-expanded', 'true');
    expect(stops().map(el => el.dataset.testid)).toEqual(['util.ts']);
    expect(item('util.ts')).toHaveAttribute('aria-current', 'page');
    expect(item('util.ts')).toHaveAttribute('data-current', '');
    expect(item('util.ts')).not.toHaveAttribute('aria-selected');
    // At first is no change.
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('a new current item expands its ancestors through onExpandedChange (imperative)', async () => {
    const onExpandedChange = rs.fn();
    const { rerender } = render(<All onExpandedChange={onExpandedChange} />);
    rerender(<All current='README.md' onExpandedChange={onExpandedChange} />);
    await flush();
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(item('README.md')).toHaveAttribute('aria-current', 'page');
  });

  it('nested mode: the current row’s ancestors expand once it mounts, every row stays a stop', async () => {
    const data: Node[] = [
      { value: 'src', children: [{ value: 'lib', children: [{ value: 'util' }] }] },
      { value: 'readme' },
    ];
    render(<Fixture data={data} current='util' />);
    await flush();
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    expect(item('lib')).toHaveAttribute('aria-expanded', 'true');
    expect(item('util')).toHaveAttribute('aria-current', 'page');
    // Left on the current leaf still closes its parent: the reveal ran once, at mount.
    await keys('util', '{ArrowLeft}');
    expect(item('lib')).toHaveAttribute('aria-expanded', 'false');
  });

  it("a key on a child never reaches its parent's handler", async () => {
    const onAction = rs.fn();
    render(<Fixture defaultExpanded={['src']} onAction={onAction} />);
    await keys('lib', '{Enter}');
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith('lib', expect.anything());
    await click('lib');
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(onAction).toHaveBeenLastCalledWith('lib', expect.anything());
  });

  it('onAction hears how its item was chosen; it makes every row a stop and runs after the branch toggles', async () => {
    const sources: string[] = [];
    const onExpandedChange = rs.fn();
    render(
      <Fixture
        onExpandedChange={onExpandedChange}
        onAction={(_value, { source }) => {
          sources.push(source);
        }}
      />,
    );
    expect(stops().map(el => el.dataset.testid)).toEqual(['docs', 'src', 'readme']);
    // As upstream: a synthetic key is `programmatic`; an agent's click says so.
    await keys('readme', '{Enter}');
    act(() => withSource('agent', () => screen.getByText('docs', { selector: 'div' }).click()));
    expect(sources).toEqual(['programmatic', 'agent']);
    // A row press on a branch is UI SDK's item-press.
    expect(onExpandedChange).toHaveBeenCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('a pending action marks its item busy and ignores presses until it settles', async () => {
    let settle: () => void = () => undefined;
    const onAction = rs.fn(() => new Promise<void>(done => (settle = done)));
    render(<Fixture onAction={onAction} />);
    await keys('readme', '{Enter}');
    expect(item('readme')).toHaveAttribute('aria-busy', 'true');
    expect(item('readme')).toHaveAttribute('data-pending', '');
    await userEvent.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalledTimes(1);
    await act(async () => settle());
    expect(item('readme')).not.toHaveAttribute('data-pending');
    await userEvent.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  describe('loading children', () => {
    const remote: Node[] = [{ value: 'remote', children: [] }];

    it('a branch with no children loads them, then expands', async () => {
      let resolve: () => void = () => undefined;
      const loadChildren = rs.fn(() => new Promise<void>(done => (resolve = done)));
      render(<Fixture data={remote} loadChildren={loadChildren} />);
      await click('remote');
      expect(loadChildren).toHaveBeenCalledWith('remote', { signal: expect.any(AbortSignal) });
      expect(item('remote')).toHaveAttribute('aria-busy', 'true');
      expect(item('remote')).toHaveAttribute('data-loading', '');
      expect(item('remote')).toHaveAttribute('aria-expanded', 'false');
      await act(async () => resolve());
      expect(item('remote')).toHaveAttribute('aria-expanded', 'true');
      expect(item('remote')).not.toHaveAttribute('data-loading');
    });

    it('a failed load marks the branch, and the next expand tries again', async () => {
      const loadChildren = rs
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(undefined);
      render(<Fixture data={remote} loadChildren={loadChildren} />);
      await click('remote');
      await flush();
      expect(item('remote')).toHaveAttribute('data-failed', '');
      expect(item('remote')).toHaveAttribute('aria-expanded', 'false');
      await click('remote');
      await flush();
      expect(loadChildren).toHaveBeenCalledTimes(2);
      expect(item('remote')).toHaveAttribute('aria-expanded', 'true');
      expect(item('remote')).not.toHaveAttribute('data-failed');
    });

    it('expanding again while loading cancels', async () => {
      let signal: AbortSignal | undefined;
      const loadChildren = (_value: string, details: { signal: AbortSignal }) => {
        signal = details.signal;
        return new Promise<void>(() => undefined);
      };
      render(<Fixture data={remote} loadChildren={loadChildren} />);
      await click('remote');
      await click('remote');
      expect(signal?.aborted).toBe(true);
      expect(item('remote')).not.toHaveAttribute('data-loading');
    });

    it('`*` keeps the other branches open when a load settles at once', async () => {
      render(
        <Fixture navigation='apg' data={[...DATA, ...remote]} loadChildren={() => undefined} />,
      );
      await keys('docs', '*');
      for (const key of ['docs', 'src', 'remote']) {
        expect(item(key)).toHaveAttribute('aria-expanded', 'true');
      }
    });

    it('flat mode: Right on a folder with `children: []` loads it; a branch with children never loads', async () => {
      const loadChildren = rs.fn(() => undefined);
      const data: TreeItemData[] = [
        { value: 'empty', label: 'empty', children: [] },
        { value: 'full', label: 'full', children: [{ value: 'a', label: 'a' }] },
      ];
      function Rows() {
        const expanded = useTreeState(state => state.expanded) ?? [];
        return visibleTreeRows(data, expanded).map(row => (
          <Item key={row.item.value} value={row.item.value} data-testid={row.item.value}>
            <Row>{row.item.label}</Row>
          </Item>
        ));
      }
      render(
        <Root aria-label='Files' items={data} loadChildren={loadChildren}>
          <Rows />
        </Root>,
      );
      await keys('empty', '{ArrowRight}');
      expect(loadChildren).toHaveBeenCalledTimes(1);
      expect(item('empty')).toHaveAttribute('aria-expanded', 'true');
      await keys('full', '{ArrowRight}');
      expect(loadChildren).toHaveBeenCalledTimes(1);
    });
  });
});

describe("navigation: 'apg' in the nested mode", () => {
  it('one tab stop, Up/Down/Home/End over the rows that show, Right/Left as the APG says', async () => {
    render(<Fixture navigation='apg' />);
    expect(stops().map(el => el.dataset.testid)).toEqual(['docs']);
    expect(await keys('docs', '{ArrowDown}')).toBe(item('src'));
    await userEvent.keyboard('{ArrowRight}');
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('lib'));
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(item('readme'));
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(item('docs'));
    await userEvent.keyboard('r');
    expect(document.activeElement).toBe(item('readme'));
    expect(stops().map(el => el.dataset.testid)).toEqual(['readme']);
  });

  it('Left on a nested row moves to its parent, not past it; the toggle is hidden', async () => {
    render(<Fixture navigation='apg' defaultExpanded={['src']} />);
    expect(await keys('lib', '{ArrowLeft}')).toBe(item('src'));
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    expect(item('src-toggle')).toHaveAttribute('aria-hidden', 'true');
  });

  it('checkboxes: Space checks the treeitem, which carries aria-checked', async () => {
    render(<Fixture navigation='apg' checks />);
    await keys('readme', ' ');
    expect(item('readme')).toHaveAttribute('aria-checked', 'true');
    expect(item('readme-check')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is checked as an APG tree', async () => {
    render(<Fixture navigation='apg' defaultExpanded={['docs']} />);
    await checkPattern(item('tree'), 'tree', { act });
  });
});
