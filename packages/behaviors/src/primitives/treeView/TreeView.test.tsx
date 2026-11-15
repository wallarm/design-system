import { type ComponentProps, StrictMode } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { checkPattern, patternProblems } from '../../testing';
import {
  Checkbox,
  Group,
  Item,
  Root,
  Row,
  Toggle,
  useTreeViewItem,
  useTreeViewState,
} from './TreeView';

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
      <Row>
        {node.children && <Toggle aria-label='Toggle' data-testid={`${node.value}-toggle`} />}
        {checks && <Checkbox data-testid={`${node.value}-check`} />}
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
const checkedOf = (key: string) => item(key).getAttribute('aria-checked');

async function keys(start: string, sequence: string) {
  act(() => item(start).focus());
  await userEvent.keyboard(sequence);
  return document.activeElement;
}
const click = (key: string) => userEvent.click(screen.getByText(key, { selector: 'div' }));

const listeners: ((event: Event) => void)[] = [];
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('TreeView primitive', () => {
  it('passes checkPattern tree: plain, open, selectable single and multiple, disabled, rtl, checks', async () => {
    const cases: FixtureProps[] = [
      {},
      { defaultExpanded: ['docs'] },
      { selectable: true, defaultValue: 'api', defaultExpanded: ['docs', 'src'] },
      { selectable: true, multiple: true, defaultValue: ['guide', 'readme'] },
      { off: ['docs'] },
      { dir: 'rtl', defaultExpanded: ['src'] },
      { checks: true, defaultChecked: ['guide'], defaultExpanded: ['docs'] },
    ];
    for (const props of cases) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(item('tree'), 'tree', { act });
      unmount();
    }
  });

  it('passes checkPattern tree when every item, or the tree, is disabled', async () => {
    for (const props of [
      { off: ['docs', 'src', 'readme'] },
      { disabled: true },
    ] as FixtureProps[]) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(item('tree'), 'tree', { act });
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
    expect(item('docs').querySelector('[data-slot="tree-view-row"]')).toHaveAttribute(
      'data-state',
      'open',
    );
    expect(item('tree')).not.toHaveAttribute('aria-multiselectable');
  });

  it('the toggle opens and closes its branch with (value, details)', async () => {
    const onExpandedChange = rs.fn();
    render(<Fixture onExpandedChange={onExpandedChange} />);
    expect(item('docs-toggle')).toHaveAttribute('tabindex', '-1');
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['docs'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('not selectable: pressing a branch row toggles it, a leaf row does nothing', async () => {
    render(<Fixture />);
    await click('docs');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    // A click in the subtree belongs to the child row, not to the branch around it.
    await click('guide');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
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

  it('multiple: each press toggles its row; Shift+click selects the shown range', async () => {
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
    await click('guide');
    await click('guide');
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(screen.getByText('src', { selector: 'div' }));
    await user.keyboard('{/Shift}');
    // From guide to src over the rows that show: lib and index stay hidden under src.
    expect(selected()).toEqual(['guide', 'api', 'src']);
  });

  it('an item with selectable={false}: no aria-selected, a press does nothing, ranges skip it, still focusable', async () => {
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
        <Item value='b' data-testid='b'>
          <Row>b</Row>
        </Item>
      </Root>,
    );
    expect(item('folder')).not.toHaveAttribute('aria-selected');
    await click('folder');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item('folder')).toHaveAttribute('aria-expanded', 'false');
    await click('a');
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(screen.getByText('b', { selector: 'div' }));
    await user.keyboard('{/Shift}');
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b'], expect.anything());
    expect(await keys('a', '{ArrowDown}')).toBe(item('folder'));
    await checkPattern(item('tree'), 'tree', { act });
  });

  it('the toggle does not select its row', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable onValueChange={onValueChange} />);
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a toggle click leaves focus on its row, so the arrows keep working', async () => {
    render(<Fixture />);
    await userEvent.click(item('docs-toggle'));
    expect(item('docs')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(item('guide')).toHaveFocus();
  });

  it('selecting a nested row puts the one tab stop on it; Shift+Tab leaves the tree', async () => {
    render(
      <>
        <button type='button'>before</button>
        <Fixture selectable defaultExpanded={['docs']} />
      </>,
    );
    await keys('docs', '{ArrowDown}{ArrowDown}{Enter}');
    expect(item('api')).toHaveFocus();
    expect(stops()).toEqual([item('api')]);
    await userEvent.tab({ shift: true });
    expect(screen.getByText('before')).toHaveFocus();
    await userEvent.click(screen.getByText('guide', { selector: 'div' }));
    expect(stops()).toEqual([item('guide')]);
  });

  it('Right on an open branch whose first child is disabled moves to the first enabled child', async () => {
    render(<Fixture defaultExpanded={['docs']} off={['guide']} />);
    expect(await keys('docs', '{ArrowRight}')).toBe(item('api'));
  });

  it('Enter and Space press the focused row', async () => {
    render(<Fixture selectable />);
    await keys('readme', '{Enter}');
    expect(selected()).toEqual(['readme']);
    await keys('docs', ' ');
    expect(selected()).toEqual(['docs']);
  });

  it('Up/Down/Home/End move over the rows that show; Right/Left open, close, go to child and parent', async () => {
    render(<Fixture defaultExpanded={['docs']} />);
    expect(await keys('docs', '{ArrowDown}')).toBe(item('guide'));
    expect(await keys('api', '{ArrowDown}')).toBe(item('src'));
    // src is closed: its children are mounted but skipped.
    expect(await keys('src', '{ArrowDown}')).toBe(item('readme'));
    expect(await keys('readme', '{Home}')).toBe(item('docs'));
    expect(await keys('docs', '{End}')).toBe(item('readme'));
    expect(await keys('src', '{ArrowRight}')).toBe(item('src'));
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
    expect(await keys('src', '{ArrowRight}')).toBe(item('lib'));
    expect(await keys('lib', '{ArrowLeft}')).toBe(item('src'));
    expect(await keys('src', '{ArrowLeft}')).toBe(item('src'));
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
  });

  it('* opens every sibling branch', async () => {
    render(<Fixture />);
    await keys('readme', '*');
    expect(item('docs')).toHaveAttribute('aria-expanded', 'true');
    expect(item('src')).toHaveAttribute('aria-expanded', 'true');
  });

  it('typeahead matches the row text of shown rows only', async () => {
    const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 600)));
    render(<Fixture />);
    expect(await keys('docs', 'r')).toBe(item('readme'));
    await settle();
    // `index` hides under the closed `src`; the row text of `docs` is "docs", not "docs guide api".
    expect(await keys('docs', 'i')).toBe(item('docs'));
    await settle();
    expect(await keys('readme', 'g')).toBe(item('readme'));
    await settle();
    await keys('src', '{ArrowRight}');
    expect(await keys('src', 'i')).toBe(item('index'));
  });

  it('the tab stop is the selected row, else the first enabled one; Tab back lands on it', async () => {
    render(
      <>
        <button type='button'>before</button>
        <Fixture selectable defaultValue='readme' />
      </>,
    );
    expect(stops()).toEqual([item('readme')]);
    await keys('readme', '{ArrowUp}');
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    expect(item('readme')).toHaveFocus();
  });

  it('a selected row hidden under a closed branch: the first enabled row is the stop', () => {
    render(<Fixture selectable defaultValue='api' off={['docs']} />);
    expect(stops()).toEqual([item('src')]);
  });

  it('a disabled row is marked, skipped by arrows, not pressable, and its toggle is disabled', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable off={['src']} onValueChange={onValueChange} />);
    expect(item('src')).toHaveAttribute('aria-disabled', 'true');
    expect(item('src')).not.toHaveAttribute('aria-selected');
    expect(item('src').querySelector('[data-slot="tree-view-row"]')).toHaveAttribute(
      'data-disabled',
    );
    expect(item('src-toggle')).toBeDisabled();
    await click('src');
    await userEvent.click(item('src-toggle'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item('src')).toHaveAttribute('aria-expanded', 'false');
    expect(await keys('docs', '{ArrowDown}')).toBe(item('readme'));
  });

  it('every row disabled: no tab stop, keys do nothing, no error', async () => {
    render(<Fixture selectable off={['docs', 'src', 'readme']} />);
    expect(stops()).toEqual([]);
    await keys('docs', '{ArrowDown}{Enter}{ArrowRight}');
    expect(selected()).toEqual([]);
    expect(item('docs')).toHaveAttribute('aria-expanded', 'false');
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

  it('a value that names no row: no crash, the first enabled row is the stop, value kept', async () => {
    const onValueChange = rs.fn();
    render(<Fixture selectable value='missing' off={['docs']} onValueChange={onValueChange} />);
    expect(selected()).toEqual([]);
    expect(stops()).toEqual([item('src')]);
    await userEvent.tab();
    expect(item('src')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a focused, selected row removed: focus goes to its parent, value kept', async () => {
    const onValueChange = rs.fn();
    const tree = (src: Node[]) => (
      <Fixture
        data={[DATA[0] as Node, { value: 'src', children: src }, DATA[2] as Node]}
        selectable
        value='index'
        expanded={['src']}
        onValueChange={onValueChange}
      />
    );
    const { rerender } = render(tree([{ value: 'lib' }, { value: 'index' }]));
    act(() => item('index').focus());
    rerender(tree([{ value: 'lib' }]));
    await act(() => Promise.resolve());
    expect(item('src')).toHaveFocus();
    expect(stops()).toEqual([item('src')]);
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(tree([{ value: 'lib' }, { value: 'index' }]));
    expect(selected()).toEqual(['index']);
  });

  it('children that load after a branch opens are reachable, and keep selection and checks by key', async () => {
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
    expect(await keys('src', '{ArrowDown}')).toBe(item('lib'));
    expect(await keys('lib', '{ArrowDown}')).toBe(item('index'));
    expect(selected()).toEqual(['lib']);
    expect(checkedOf('lib')).toBe('true');
    expect(checkedOf('src')).toBe('mixed');
  });

  it('checks: a leaf checks, its branch shows mixed, the branch checks everything under it', async () => {
    const onCheckedChange = rs.fn();
    render(<Fixture checks defaultExpanded={['docs']} onCheckedChange={onCheckedChange} />);
    expect(checkedOf('guide')).toBe('false');
    expect(item('guide-check')).toHaveAttribute('aria-hidden', 'true');
    await userEvent.click(item('guide-check'));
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

  it('checks: Space toggles the focused row, a disabled row keeps its state', async () => {
    render(<Fixture checks selectable defaultExpanded={['docs']} off={['api']} />);
    await keys('guide', ' ');
    expect(checkedOf('guide')).toBe('true');
    expect(selected()).toEqual([]);
    // api is disabled, so docs is fully checked once guide is: its toggle unchecks guide only.
    await userEvent.click(item('docs-check'));
    expect(checkedOf('guide')).toBe('false');
    await userEvent.click(item('api-check'));
    expect(checkedOf('api')).toBe('false');
  });

  it('checks: checkStrategy independent checks one row without cascading', async () => {
    render(<Fixture checks checkStrategy='independent' defaultExpanded={['docs']} />);
    await userEvent.click(item('docs-check'));
    expect(checkedOf('docs')).toBe('true');
    expect(checkedOf('guide')).toBe('false');
  });

  it('rows without a Checkbox carry no aria-checked', () => {
    render(<Fixture defaultChecked={['readme']} />);
    expect(item('readme')).not.toHaveAttribute('aria-checked');
  });

  it('StrictMode keeps one tab stop and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture selectable onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([item('docs')]);
    await click('readme');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(await keys('docs', '{ArrowDown}')).toBe(item('src'));
    expect(stops()).toEqual([item('src')]);
  });

  it('cascades data-testid: tree--item, --row, --toggle, --group, --checkbox', () => {
    render(
      <Root data-testid='tree' aria-label='Files'>
        <Item value='docs' branch>
          <Row>
            <Toggle aria-label='Toggle' />
            <Checkbox />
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
    for (const slot of ['toggle', 'group', 'checkbox'])
      expect(screen.getByTestId(`tree--${slot}`)).toBeInTheDocument();
    expect(screen.getAllByTestId('tree--row')).toHaveLength(2);
  });

  it('forwards data-analytics-id and data-analytics-props to the treeitem', async () => {
    const captured = rs.fn();
    const listener = (event: Event) => {
      const target = (event.target as Element).closest('[data-analytics-id]');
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
    for (const attr of ['multiple', 'selectable', 'checkstrategy', 'value', 'expanded'])
      expect(root).not.toHaveAttribute(attr);
    for (const attr of ['branch', 'parent', 'value'])
      expect(item('docs')).not.toHaveAttribute(attr);
  });

  it('useTreeViewState and useTreeViewItem read the Root and the enclosing Item', async () => {
    function Probe() {
      const key = useTreeViewItem()?.value ?? '';
      const open = useTreeViewState(state => state.expanded.includes(key));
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
    render(
      <>
        <Root aria-label='Single' defaultValue='a' onValueChange={(value: string | null) => value}>
          {/* @ts-expect-error an item needs its value */}
          <Item>a</Item>
        </Root>
        {/* @ts-expect-error multiple takes an array */}
        <Root aria-label='Multiple' multiple defaultValue='a' />
        <Root aria-label='Multiple' multiple onValueChange={(value: string[]) => value} />
        <Root aria-label='Expanded' onExpandedChange={(value: string[]) => value} />
      </>,
    );
    expect(screen.getAllByRole('tree')).toHaveLength(4);
  });
});
