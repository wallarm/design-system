// Ported from components/TreeView/TreeView.test.tsx: all 26 scenarios, on the new API (item
// `value` instead of `id`, the tree's `expanded` / `onExpandedChange` instead of each item's
// `open` / `onOpenChange`, `value` / `onValueChange(value, details)` instead of `selectedIds` /
// `onSelectionChange(ids)`, `multiple` instead of `multiSelect`). None dropped: the counterpart is
// hand-written, so no scenario asserts Zag internals. The data-slot scenarios find elements by role
// or test id and assert the slot on them. Look parity: every components/TreeView story is rebuilt
// on the lab API and compared slot by slot; WithCheckboxes uses TreeCheckbox, which pairs with
// the Ark Checkbox parts by alias; it is the `role="checkbox"` itself (Ark's is a hidden input).
import type { ComponentType, ReactElement, Ref } from 'react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type {
  ChangeDetails,
  ListHighlightDetails,
  TreeCheckStrategy,
} from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Checkbox as ArkCheckbox } from '../../components/Checkbox';
import { CheckboxIndicator as ArkCheckboxIndicator } from '../../components/Checkbox/CheckboxIndicator';
import { Input } from '../../components/Input';
import { Text } from '../../components/Text';
import { TreeView as DsTreeView, TreeViewItem as DsTreeViewItem } from '../../components/TreeView';
import * as DsStories from '../../components/TreeView/TreeView.stories';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Folder,
  PanelRightClose,
  Search,
} from '../../icons';
import { stubFindInPage, textNodes } from '../testing/findInPage';
import { lookParity } from '../testing/lookParity';
import { scrollTo, stubScrollers } from '../testing/stubScrollers';
import type { Equals } from '../testing/typeEquals';
import {
  Tree,
  TreeCheckbox,
  type TreeCheckboxProps,
  type TreeCheckedChangeDetails,
  type TreeCheckedChangeReason,
  type TreeExpandedChangeDetails,
  type TreeExpandedChangeReason,
  type TreeHighlightDetails,
  TreeItem,
  type TreeItemData,
  type TreeItemProps,
  type TreeProps,
  type TreeValueChangeDetails,
  type TreeValueChangeReason,
  visibleTreeRows,
} from './index';
import * as LabStories from './Tree.stories';

const treeitem = (text: string) =>
  screen.getByText(text).closest('[role="treeitem"]') as HTMLElement;

describe('Node rendering', () => {
  it('renders leaf and branch items', () => {
    render(
      <Tree defaultExpanded={['parent']}>
        <TreeItem value='parent'>
          Parent
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
        <TreeItem value='sibling'>Sibling</TreeItem>
      </Tree>,
    );

    expect(screen.getByText('Parent')).toBeInTheDocument();
    expect(screen.getByText('Child')).toBeInTheDocument();
    expect(screen.getByText('Sibling')).toBeInTheDocument();
  });

  it('renders composed children (icon, badge, text) as row content', () => {
    render(
      <Tree>
        <TreeItem value='endpoint'>
          <span data-testid='icon' />
          <span data-testid='badge'>new</span>
          Endpoint
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toHaveTextContent('new');
    expect(screen.getByText('Endpoint')).toBeInTheDocument();
    expect(
      screen.getByTestId('badge').compareDocumentPosition(screen.getByText('Endpoint')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('data-slot attributes', () => {
  it('renders data-slot="tree-view" on the root', () => {
    render(
      <Tree>
        <TreeItem value='item'>Item</TreeItem>
      </Tree>,
    );

    expect(screen.getByRole('tree')).toHaveAttribute('data-slot', 'tree-view');
  });

  it('renders data-slot="tree-view-item" on items', () => {
    render(
      <Tree>
        <TreeItem value='a'>A</TreeItem>
        <TreeItem value='b'>B</TreeItem>
      </Tree>,
    );

    const items = screen.getAllByRole('treeitem');
    expect(items).toHaveLength(2);
    for (const item of items) expect(item).toHaveAttribute('data-slot', 'tree-view-item');
  });

  it('renders a toggle on branches and a spacer on leaves', () => {
    render(
      <Tree data-testid='tv' defaultExpanded={['branch']}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='leaf'>Leaf</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tv--toggle')).toHaveAttribute('data-slot', 'tree-view-toggle');
    expect(screen.getByTestId('tv--toggle-spacer')).toHaveAttribute(
      'data-slot',
      'tree-view-toggle-spacer',
    );
    expect(within(treeitem('Leaf')).queryByTestId('tv--toggle')).toBeNull();
  });
});

describe('ARIA roles', () => {
  it('applies tree, treeitem and group roles', () => {
    render(
      <Tree defaultExpanded={['parent']}>
        <TreeItem value='parent'>
          Parent
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
    expect(screen.getByRole('group')).toBeInTheDocument();
  });

  it('sets aria-expanded on branch items only', () => {
    render(
      <Tree>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='leaf'>Leaf</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(treeitem('Branch')).toHaveAttribute('aria-expanded', 'false');
    expect(treeitem('Leaf')).not.toHaveAttribute('aria-expanded');
  });
});

describe('data-testid', () => {
  it('forwards and cascades data-testid', () => {
    render(
      <Tree data-testid='files'>
        <TreeItem value='item'>Item</TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('files')).toBeInTheDocument();
    expect(screen.getByTestId('files--item')).toBe(screen.getByRole('treeitem'));
  });

  it('does not render data-testid when none is provided', () => {
    const { container } = render(
      <Tree>
        <TreeItem value='item'>
          Item
          <TreeItem value='child'>
            <TreeCheckbox />
            Child
          </TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('cascades --item, --toggle, --group, --checkbox; a consumer test id wins', () => {
    render(
      <Tree data-testid='tv' defaultExpanded={['a']}>
        <TreeItem value='a'>
          <TreeCheckbox />A
          <TreeItem value='b' data-testid='own'>
            B
          </TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tv--item')).toBe(treeitem('A'));
    expect(screen.getByTestId('own')).toBe(treeitem('B'));
    for (const slot of ['toggle', 'group', 'checkbox'])
      expect(screen.getByTestId(`tv--${slot}`)).toBeInTheDocument();
  });
});

describe('Analytics-readiness', () => {
  it('forwards arbitrary data-* attributes to the treeitem root', () => {
    render(
      <Tree>
        <TreeItem value='node' data-analytics-id='node-1' data-analytics-props='{"a":1}'>
          Item
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByRole('treeitem')).toHaveAttribute('data-analytics-id', 'node-1');
    expect(screen.getByRole('treeitem')).toHaveAttribute('data-analytics-props', '{"a":1}');
  });

  it('calls the consumer onClick', async () => {
    const onClick = rs.fn();
    render(
      <Tree>
        <TreeItem value='item' onClick={onClick}>
          Item
        </TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByText('Item'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('puts ref on the treeitem', () => {
    const ref = rs.fn();
    render(
      <Tree>
        <TreeItem value='item' ref={ref}>
          Item
        </TreeItem>
      </Tree>,
    );

    expect(ref).toHaveBeenCalledWith(screen.getByRole('treeitem'));
  });
});

describe('Expand / collapse', () => {
  it('hides the group when closed', () => {
    render(
      <Tree data-testid='tv'>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'closed');
    expect(screen.getByTestId('tv--group')).toHaveAttribute('inert');
  });

  it('toggles open state when the toggle is clicked', async () => {
    render(
      <Tree data-testid='tv'>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    const toggle = screen.getByTestId('tv--toggle');
    const group = screen.getByTestId('tv--group');

    expect(group).toHaveAttribute('data-state', 'closed');
    expect(toggle).toHaveAttribute('aria-label', 'Expand');
    await userEvent.click(toggle);
    expect(group).toHaveAttribute('data-state', 'open');
    expect(toggle).toHaveAttribute('aria-label', 'Collapse');
  });

  it('a toggle click focuses the toggle, as today; Left there closes its branch', async () => {
    render(
      <Tree data-testid='tv' defaultExpanded={['branch']}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );
    await userEvent.click(screen.getByTestId('tv--toggle'));
    expect(screen.getByTestId('tv--toggle')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'open');
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'closed');
  });

  it('calls onExpandedChange when toggled', async () => {
    const onExpandedChange = rs.fn();
    render(
      <Tree data-testid='tv' onExpandedChange={onExpandedChange}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByTestId('tv--toggle'));
    expect(onExpandedChange).toHaveBeenCalledWith(
      ['branch'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('Right and Left on a row report trigger-key, not imperative (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(
      <Tree data-testid='tv' onExpandedChange={onExpandedChange}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );
    act(() => treeitem('Branch').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['branch'],
      expect.objectContaining({ reason: 'trigger-key' }),
    );
    await userEvent.keyboard('{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'trigger-key' }),
    );
  });

  it('respects controlled expanded state', () => {
    render(
      <Tree data-testid='tv' expanded={['branch']}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'open');
  });
});

describe('Selection', () => {
  it('selects a row on click and marks aria-selected', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable onValueChange={onValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
        <TreeItem value='b'>Beta</TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByText('Alpha'));

    expect(onValueChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(treeitem('Alpha')).toHaveAttribute('aria-selected', 'true');
  });

  it('replaces selection in single-select mode', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable onValueChange={onValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
        <TreeItem value='b'>Beta</TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    await userEvent.click(screen.getByText('Beta'));

    expect(onValueChange).toHaveBeenLastCalledWith('b', expect.anything());
  });

  it('accumulates selection in multiple mode', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable multiple onValueChange={onValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
        <TreeItem value='b'>Beta</TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    await userEvent.click(screen.getByText('Beta'));

    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b'], expect.anything());
  });

  it('does not select the row when the toggle is clicked', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree data-testid='tv' selectable onValueChange={onValueChange}>
        <TreeItem value='a'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByTestId('tv--toggle'));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('selectable={false} keeps a row out of the selection, as an id-less row today', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable onValueChange={onValueChange}>
        <TreeItem value='folder' selectable={false}>
          Folder
          <TreeItem value='file'>File</TreeItem>
        </TreeItem>
      </Tree>,
    );

    expect(treeitem('Folder')).not.toHaveAttribute('aria-selected');
    await userEvent.click(screen.getByText('Folder'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('cancel() keeps the selection', async () => {
    const handleValueChange = (_value: string | null, details: TreeValueChangeDetails) =>
      details.cancel();
    render(
      <Tree selectable onValueChange={handleValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    expect(treeitem('Alpha')).toHaveAttribute('aria-selected', 'false');
  });
});

describe('Disabled', () => {
  it('marks the row aria-disabled and does not select on click', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable onValueChange={onValueChange}>
        <TreeItem value='a' disabled>
          Alpha
        </TreeItem>
      </Tree>,
    );

    expect(treeitem('Alpha')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(screen.getByText('Alpha'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does not toggle a disabled branch and disables its toggle button', async () => {
    render(
      <Tree data-testid='tv'>
        <TreeItem value='branch' disabled>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    const toggle = screen.getByTestId('tv--toggle');
    const group = screen.getByTestId('tv--group');

    expect(toggle).toBeDisabled();
    await userEvent.click(toggle);
    expect(group).toHaveAttribute('data-state', 'closed');
  });

  it('a disabled Tree disables every row', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable disabled onValueChange={onValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
      </Tree>,
    );

    expect(treeitem('Alpha')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByText('Alpha'));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('Keyboard', () => {
  it('toggles a branch with ArrowRight / ArrowLeft', async () => {
    render(
      <Tree data-testid='tv'>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );

    const group = screen.getByTestId('tv--group');

    act(() => treeitem('Branch').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(group).toHaveAttribute('data-state', 'open');

    await userEvent.keyboard('{ArrowLeft}');
    expect(group).toHaveAttribute('data-state', 'closed');
  });

  it('selects a row with Enter', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable onValueChange={onValueChange}>
        <TreeItem value='a'>Alpha</TreeItem>
      </Tree>,
    );

    act(() => treeitem('Alpha').focus());
    await userEvent.keyboard('{Enter}');

    expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
  });

  it('tab stops as today: each branch, or each selectable row; arrows only open and close', async () => {
    const { unmount } = render(
      <Tree aria-label='Files' defaultExpanded={['src']}>
        <TreeItem value='src'>
          src
          <TreeItem value='index'>index.ts</TreeItem>
        </TreeItem>
        <TreeItem value='utils'>
          utils
          <TreeItem value='cn'>cn.ts</TreeItem>
        </TreeItem>
        <TreeItem value='readme'>README.md</TreeItem>
      </Tree>,
    );

    await userEvent.tab();
    expect(treeitem('src')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{End}{Home}*r');
    expect(treeitem('src')).toHaveFocus();
    await userEvent.tab();
    expect(treeitem('utils')).toHaveFocus();
    // Leaves aren't tab stops in a tree that doesn't select.
    expect(treeitem('README.md')).toHaveAttribute('tabindex', '-1');
    unmount();

    render(
      <Tree aria-label='Files' selectable defaultValue='b'>
        <TreeItem value='a'>Alpha</TreeItem>
        <TreeItem value='b'>Beta</TreeItem>
      </Tree>,
    );
    await userEvent.tab();
    expect(treeitem('Alpha')).toHaveFocus();
    await userEvent.tab();
    expect(treeitem('Beta')).toHaveFocus();
  });

  it('a key a row does not take goes on to its parent, as today: Left on a child closes the branch', async () => {
    render(
      <Tree data-testid='tv' defaultExpanded={['branch']}>
        <TreeItem value='branch'>
          Branch
          <TreeItem value='child'>Child</TreeItem>
        </TreeItem>
      </Tree>,
    );
    await userEvent.click(screen.getByText('Child'));
    expect(treeitem('Child')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'closed');
  });
});

describe('Empty state', () => {
  it('renders "No results" when there are no items', () => {
    render(
      <Tree>
        <div>chrome</div>
      </Tree>,
    );

    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('renders "No results" when there are no children at all', () => {
    render(<Tree />);

    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('does not render the empty state when items exist', () => {
    render(
      <Tree>
        <TreeItem value='item'>Item</TreeItem>
      </Tree>,
    );

    expect(screen.queryByText('No results')).not.toBeInTheDocument();
  });
});

describe('Checks', () => {
  it('TreeCheckbox cascades: a branch shows mixed and checks everything under it', async () => {
    const onCheckedChange = rs.fn();
    render(
      <Tree data-testid='tv' defaultExpanded={['all']} onCheckedChange={onCheckedChange}>
        <TreeItem value='all'>
          <TreeCheckbox data-testid='all-check' />
          All
          <TreeItem value='a'>
            <TreeCheckbox data-testid='a-check' />A
          </TreeItem>
          <TreeItem value='b'>
            <TreeCheckbox />B
          </TreeItem>
        </TreeItem>
      </Tree>,
    );

    await userEvent.click(screen.getByTestId('a-check'));
    expect(screen.getByTestId('a-check')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('all-check')).toHaveAttribute('aria-checked', 'mixed');
    expect(treeitem('All')).not.toHaveAttribute('aria-checked');
    expect(screen.getByTestId('all-check')).toHaveAttribute('data-state', 'indeterminate');
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      ['a'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(screen.getByTestId('all-check'));
    expect(onCheckedChange).toHaveBeenLastCalledWith(['a', 'b'], expect.anything());
    // The check is not a row press: the branch stays open.
    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'open');
  });

  it('the checkbox is a tab stop after its row, as today; Space checks it, Space on the row presses the row', async () => {
    render(
      <Tree selectable data-testid='tv'>
        <TreeItem value='a'>
          <TreeCheckbox />A
        </TreeItem>
      </Tree>,
    );

    await userEvent.tab();
    expect(treeitem('A')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByTestId('tv--checkbox')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(screen.getByTestId('tv--checkbox')).toHaveAttribute('aria-checked', 'true');
    expect(treeitem('A')).toHaveAttribute('aria-selected', 'false');
    act(() => treeitem('A').focus());
    await userEvent.keyboard(' ');
    expect(treeitem('A')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('tv--checkbox')).toHaveAttribute('aria-checked', 'true');
  });
});

describe('Review focus', () => {
  it('a value that names no item: no crash, the enabled row is the tab stop, value kept', async () => {
    const onValueChange = rs.fn();
    render(
      <Tree selectable value='missing' onValueChange={onValueChange}>
        <TreeItem value='a' disabled>
          Alpha
        </TreeItem>
        <TreeItem value='b'>Beta</TreeItem>
      </Tree>,
    );

    await userEvent.tab();
    expect(treeitem('Beta')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('children loaded on expand keep selection, expansion and checks by key', async () => {
    const loaded = ['lib', 'index'];
    const tree = (children: string[]) => (
      <Tree selectable defaultValue='lib' defaultChecked={['lib']}>
        <TreeItem value='src' expandable>
          <TreeCheckbox />
          src
          {children.map(child => (
            <TreeItem key={child} value={child}>
              <TreeCheckbox />
              {child}
            </TreeItem>
          ))}
        </TreeItem>
      </Tree>
    );
    const { rerender } = render(tree([]));
    act(() => treeitem('src').focus());
    await userEvent.keyboard('{ArrowRight}');
    rerender(tree(loaded));
    expect(treeitem('src')).toHaveAttribute('aria-expanded', 'true');
    expect(within(treeitem('src')).getAllByRole('checkbox')[0]).toHaveAttribute(
      'aria-checked',
      'mixed',
    );
    expect(treeitem('lib')).toHaveAttribute('aria-selected', 'true');
    expect(treeitem('lib')).toHaveAttribute('tabindex', '0');
  });
});

describe('Pattern', () => {
  it('passes checkPattern tree minus what today does differently: plain, selectable, multiple, disabled, checks', async () => {
    // Today's keys, not the APG's: a tab stop per pressable row, no arrows between rows, no
    // typeahead; and a toggle and checkbox a click or Tab can focus.
    const exempt = [
      'inside a tree, which owns only treeitem',
      'a composite has one, and arrows move within it',
      'should move focus',
      'the item whose name starts with it',
    ];
    const cases: TreeProps[] = [
      {},
      { selectable: true, defaultValue: 'button', defaultExpanded: ['components'] },
      { selectable: true, multiple: true, defaultValue: ['input'] },
      { disabled: true },
      { defaultChecked: ['button'], defaultExpanded: ['components'] },
    ];
    for (const props of cases) {
      const { unmount } = render(
        <Tree aria-label='Files' data-testid='tv' {...props}>
          <TreeItem value='components'>
            <TreeCheckbox />
            Components
            <TreeItem value='button'>
              <TreeCheckbox />
              Button.tsx
            </TreeItem>
            <TreeItem value='input' disabled>
              <TreeCheckbox />
              Input.tsx
            </TreeItem>
          </TreeItem>
          <TreeItem value='index'>index.ts</TreeItem>
        </Tree>,
      );
      await checkPattern(screen.getByTestId('tv'), 'tree', { act, exempt });
      unmount();
    }
  });
});

describe('Types', () => {
  it('pins the public props of every part', () => {
    type Value = Extract<TreeProps, { multiple?: false }>;
    type Multiple = Extract<TreeProps, { multiple: true }>;
    type Pins = [
      Equals<TreeValueChangeDetails, ChangeDetails<'item-press'>>,
      Equals<TreeExpandedChangeDetails, ChangeDetails<'trigger-press' | 'trigger-key'>>,
      Equals<TreeCheckedChangeDetails, ChangeDetails<'item-press'>>,
      Equals<Value['value'], string | null | undefined>,
      Equals<Value['defaultValue'], string | null | undefined>,
      Equals<
        Value['onValueChange'],
        ((value: string | null, details: TreeValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: TreeValueChangeDetails) => void) | undefined
      >,
      Equals<TreeProps['selectable'], boolean | undefined>,
      Equals<TreeProps['disabled'], boolean | undefined>,
      Equals<TreeProps['expanded'], string[] | undefined>,
      Equals<TreeProps['defaultExpanded'], string[] | undefined>,
      Equals<
        TreeProps['onExpandedChange'],
        ((expanded: string[], details: TreeExpandedChangeDetails) => void) | undefined
      >,
      Equals<TreeProps['checked'], string[] | undefined>,
      Equals<TreeProps['defaultChecked'], string[] | undefined>,
      Equals<
        TreeProps['onCheckedChange'],
        ((checked: string[], details: TreeCheckedChangeDetails) => void) | undefined
      >,
      Equals<TreeProps['checkStrategy'], TreeCheckStrategy | undefined>,
      Equals<TreeItemProps['value'], string>,
      Equals<TreeItemProps['disabled'], boolean | undefined>,
      Equals<TreeItemProps['expandable'], boolean | undefined>,
      Equals<TreeItemProps['selectable'], boolean | undefined>,
      Equals<TreeCheckboxProps['asChild'], boolean | undefined>,
      Equals<TreeItemProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<TreeCheckboxProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<TreeProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof TreeProps ? true : false, false>,
      Equals<TreeProps['items'], TreeItemData[] | undefined>,
      Equals<
        TreeProps['onHighlight'],
        ((value: string, details: { index: number; event?: Event }) => void) | undefined
      >,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins).toHaveLength(28);
  });

  it('types the value by multiple and requires an item value', () => {
    render(
      <>
        <Tree selectable defaultValue='a'>
          {/* @ts-expect-error an item needs its value */}
          <TreeItem>a</TreeItem>
        </Tree>
        {/* @ts-expect-error multiple takes an array */}
        <Tree multiple defaultValue='a' />
      </>,
    );
    expect(screen.getAllByRole('tree')).toHaveLength(2);
  });
});

// Every components/TreeView story, rebuilt on the lab API in the same state.
const CountBadge = ({ value }: { value: number }) => (
  <Badge size='small' color='slate' type='secondary' textVariant='code'>
    {value}
  </Badge>
);

function SearchHeader() {
  return (
    <>
      <div className='flex items-center gap-8 px-8 pt-8 pb-4'>
        <Text size='xs' weight='medium' color='secondary' grow truncate>
          Header
        </Text>
        <div className='flex shrink-0 items-center gap-8'>
          <div className='flex items-center gap-2'>
            <Button variant='ghost' color='neutral' size='small' aria-label='Collapse all'>
              <ChevronsDownUp size='sm' />
            </Button>
            <Button variant='ghost' color='neutral' size='small' aria-label='Expand all'>
              <ChevronsUpDown size='sm' />
            </Button>
          </div>
          <Button variant='ghost' color='neutral' size='small' aria-label='Close panel'>
            <PanelRightClose size='sm' />
          </Button>
        </div>
      </div>
      <div className='pb-4'>
        <div className='relative'>
          <Search
            size='md'
            className='pointer-events-none absolute top-1/2 left-12 -translate-y-1/2 text-text-secondary'
          />
          <Input placeholder='Search' value='' onChange={() => undefined} className='pl-40' />
        </div>
      </div>
    </>
  );
}

const labStories: Record<string, ReactElement> = {
  Basic: (
    <div className='w-320'>
      <Tree data-testid='tree-view' defaultExpanded={['components']}>
        <TreeItem value='components'>
          <Folder />
          Components
          <TreeItem value='button'>
            <FileText />
            Button.tsx
          </TreeItem>
          <TreeItem value='input'>
            <FileText />
            Input.tsx
          </TreeItem>
        </TreeItem>
        <TreeItem value='utils'>
          <Folder />
          Utils
          <TreeItem value='cn'>
            <FileText />
            cn.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='index'>
          <FileText />
          index.ts
        </TreeItem>
      </Tree>
    </div>
  ),
  Nested: (
    <div className='w-320'>
      <Tree data-testid='tree-view' defaultExpanded={['src', 'components', 'treeview']}>
        <TreeItem value='src'>
          <Folder />
          src
          <TreeItem value='components'>
            <Folder />
            components
            <TreeItem value='treeview'>
              <Folder />
              TreeView
              <TreeItem value='treeview-tsx'>
                <FileText />
                TreeView.tsx
              </TreeItem>
            </TreeItem>
            <TreeItem value='button'>
              <FileText />
              Button.tsx
            </TreeItem>
          </TreeItem>
          <TreeItem value='index'>
            <FileText />
            index.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='public'>
          <Folder />
          public
          <TreeItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeItem>
        </TreeItem>
      </Tree>
    </div>
  ),
  // Today's checks don't cascade (each row's Checkbox is the consumer's), so `independent`.
  WithCheckboxes: (
    <div className='w-320'>
      <Tree defaultExpanded={['endpoints']} checkStrategy='independent' defaultChecked={['users']}>
        <TreeItem value='endpoints'>
          <TreeCheckbox />
          <Folder />
          Endpoints
          <TreeItem value='users'>
            <TreeCheckbox />
            <FileText />
            /users
          </TreeItem>
          <TreeItem value='orders'>
            <TreeCheckbox />
            <FileText />
            /orders
          </TreeItem>
        </TreeItem>
        <TreeItem value='health'>
          <TreeCheckbox />
          <FileText />
          /health
        </TreeItem>
      </Tree>
    </div>
  ),
  Selectable: (
    <div className='w-320'>
      <Tree selectable defaultValue='button' defaultExpanded={['components']}>
        <TreeItem value='components'>
          <Folder />
          Components
          <TreeItem value='button'>
            <FileText />
            Button.tsx
          </TreeItem>
          <TreeItem value='input'>
            <FileText />
            Input.tsx
          </TreeItem>
        </TreeItem>
        <TreeItem value='index'>
          <FileText />
          index.ts
        </TreeItem>
      </Tree>
    </div>
  ),
  WithInlineBadge: (
    <div className='w-320'>
      <Tree data-testid='tree-view' defaultExpanded={['endpoints']}>
        <TreeItem value='endpoints'>
          <Folder />
          Endpoints
          <TreeItem value='users'>
            <FileText />
            <Badge color='slate' size='small'>
              new
            </Badge>
            /users
          </TreeItem>
          <TreeItem value='orders'>
            <FileText />
            <Badge color='green' type='secondary' size='small' textVariant='code'>
              GET
            </Badge>
            /orders
          </TreeItem>
        </TreeItem>
        <TreeItem value='health'>
          <FileText />
          <Badge color='amber' size='small'>
            wip
          </Badge>
          /health
        </TreeItem>
      </Tree>
    </div>
  ),
  WithTrailingContent: (
    <div className='w-320'>
      <Tree data-testid='tree-view' defaultExpanded={['src']}>
        <TreeItem value='src'>
          <Folder />
          src
          <CountBadge value={3} />
          <TreeItem value='index'>
            <FileText />
            index.ts
            <CountBadge value={12} />
          </TreeItem>
          <TreeItem value='config'>
            <FileText />
            config.ts
            <Badge color='blue' size='small'>
              label
            </Badge>
          </TreeItem>
          <TreeItem value='types'>
            <FileText />
            types.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='public'>
          <Folder />
          public
          <CountBadge value={1} />
          <TreeItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeItem>
        </TreeItem>
      </Tree>
    </div>
  ),
  Disabled: (
    <div className='w-320'>
      <Tree data-testid='tree-view' selectable defaultExpanded={['components']}>
        <TreeItem value='components'>
          <Folder />
          Components
          <TreeItem value='button'>
            <FileText />
            Button.tsx
          </TreeItem>
          <TreeItem value='input' disabled>
            <FileText />
            Input.tsx (disabled)
          </TreeItem>
        </TreeItem>
        <TreeItem value='utils' disabled>
          <Folder />
          Utils (disabled)
          {/* No id today: a row a selectable tree can't select. */}
          <TreeItem value='cn' selectable={false}>
            <FileText />
            cn.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='index'>
          <FileText />
          index.ts
        </TreeItem>
      </Tree>
    </div>
  ),
  WithHeaderAndSearch: (
    <div className='w-320'>
      <Tree data-testid='tree-view' defaultExpanded={['src', 'components']}>
        <SearchHeader />
        <TreeItem value='src'>
          <Folder />
          src
          <TreeItem value='components'>
            <Folder />
            components
            <TreeItem value='button'>
              <FileText />
              Button.tsx
            </TreeItem>
            <TreeItem value='input'>
              <FileText />
              Input.tsx
            </TreeItem>
            <TreeItem value='treeview'>
              <FileText />
              TreeView.tsx
            </TreeItem>
          </TreeItem>
          <TreeItem value='index'>
            <FileText />
            index.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='utils'>
          <Folder />
          utils
          <TreeItem value='cn'>
            <FileText />
            cn.ts
          </TreeItem>
          <TreeItem value='format'>
            <FileText />
            formatValue.ts
          </TreeItem>
        </TreeItem>
        <TreeItem value='readme'>
          <FileText />
          README.md
        </TreeItem>
      </Tree>
    </div>
  ),
};

const dsStories = Object.entries(DsStories).filter(([name]) => name !== 'default') as unknown as [
  string,
  ComponentType<Record<string, unknown>>,
][];
const { args } = DsStories.default;

// TreeCheckbox draws the Ark Checkbox's root and control; the hidden input has no lab part.
const ALIASES = {
  aliases: { checkbox: 'tree-view-checkbox', 'checkbox-control': 'tree-view-checkbox-indicator' },
};
// With checks, the lab's checkbox root is the `role="checkbox"` (`aria-checked`); Ark's is its hidden input.
const CHECKS = { ...ALIASES, labOnlyAttrs: { 'tree-view-checkbox': ['aria-checked'] } };
const parityFor = (name: string) => (name === 'WithCheckboxes' ? CHECKS : ALIASES);

describe('Look parity with components/TreeView', () => {
  it('has a lab case for every story', () => {
    expect(Object.keys(labStories).sort()).toEqual(dsStories.map(([name]) => name).sort());
  });

  for (const [name, DsStory] of dsStories) {
    it(`${name}: every slot has the classes and state attributes of the story`, async () => {
      expect(
        await lookParity(labStories[name] as ReactElement, <DsStory {...args} />, parityFor(name)),
      ).toBe('');
    });
  }

  it('a checked and an indeterminate check look like the Ark Checkbox in the same states', async () => {
    const lab = (
      <Tree defaultChecked={['a']} defaultExpanded={['all']}>
        <TreeItem value='all'>
          <TreeCheckbox />
          All
          <TreeItem value='a'>
            <TreeCheckbox />A
          </TreeItem>
          <TreeItem value='b' disabled>
            <TreeCheckbox />B
          </TreeItem>
        </TreeItem>
      </Tree>
    );
    const ark = (
      <DsTreeView>
        <DsTreeViewItem defaultOpen>
          <ArkCheckbox checked='indeterminate'>
            <ArkCheckboxIndicator />
          </ArkCheckbox>
          All
          <DsTreeViewItem>
            <ArkCheckbox checked>
              <ArkCheckboxIndicator />
            </ArkCheckbox>
            A
          </DsTreeViewItem>
          <DsTreeViewItem disabled>
            <ArkCheckbox disabled>
              <ArkCheckboxIndicator />
            </ArkCheckbox>
            B
          </DsTreeViewItem>
        </DsTreeViewItem>
      </DsTreeView>
    );
    expect(await lookParity(lab, ark, CHECKS)).toBe('');
  });
});

describe('Controlled', () => {
  it('expanded and value stay with the parent', async () => {
    function Controlled() {
      const [expanded, setExpanded] = useState<string[]>([]);
      const [value, setValue] = useState<string | null>(null);
      return (
        <Tree
          data-testid='tv'
          selectable
          expanded={expanded}
          onExpandedChange={setExpanded}
          value={value}
          onValueChange={setValue}
        >
          <TreeItem value='branch'>
            Branch
            <TreeItem value='child'>Child</TreeItem>
          </TreeItem>
        </Tree>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByTestId('tv--toggle'));
    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'open');
    await userEvent.click(screen.getByText('Child'));
    expect(treeitem('Child')).toHaveAttribute('aria-selected', 'true');
  });
});

// Flat mode: the tree as data, its visible rows rendered as sibling TreeItems.
const FILES: TreeItemData[] = [
  {
    value: 'src',
    label: 'src',
    children: [
      { value: 'lib', label: 'lib', children: [{ value: 'util', label: 'util.ts' }] },
      { value: 'main', label: 'main.ts' },
    ],
  },
  { value: 'readme', label: 'README.md' },
];

function FlatFiles(props: { onCheckedChange?: (checked: string[]) => void }) {
  const [expanded, setExpanded] = useState(['src']);
  const handleExpandedChange = (next: string[]) => setExpanded(next);
  const handleCheckedChange = (checked: string[]) => props.onCheckedChange?.(checked);
  return (
    <Tree
      data-testid='flat'
      aria-label='Files'
      items={FILES}
      expanded={expanded}
      onExpandedChange={handleExpandedChange}
      onCheckedChange={handleCheckedChange}
    >
      {visibleTreeRows(FILES, expanded).map(row => (
        <TreeItem key={row.item.value} value={row.item.value}>
          <TreeCheckbox data-testid={`${row.item.value}-check`} />
          {row.item.label}
        </TreeItem>
      ))}
    </Tree>
  );
}

function FlatExpand(props: {
  onExpandedChange: (next: string[], details: TreeExpandedChangeDetails) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const handleExpandedChange = (next: string[], details: TreeExpandedChangeDetails) => {
    props.onExpandedChange(next, details);
    setExpanded(next);
  };
  return (
    <Tree
      aria-label='Files'
      items={FILES}
      expanded={expanded}
      onExpandedChange={handleExpandedChange}
    >
      {visibleTreeRows(FILES, expanded).map(row => (
        <TreeItem key={row.item.value} value={row.item.value}>
          {row.item.label}
        </TreeItem>
      ))}
    </Tree>
  );
}

const leftOf = (text: string) =>
  treeitem(text).querySelector('[data-slot=tree-view-left]') as HTMLElement;

describe('Flat mode (UI SDK composition)', () => {
  it('lab Tree flat mode indents by level and cascades over data', async () => {
    const onCheckedChange = rs.fn();
    render(<FlatFiles onCheckedChange={onCheckedChange} />);
    // src and README at level 1, lib and main.ts at level 2; util.ts is in the collapsed lib.
    expect(screen.getAllByRole('treeitem')).toHaveLength(4);
    expect(leftOf('src').style.paddingLeft).toBe('0px');
    expect(leftOf('lib').style.paddingLeft).toBe(leftOf('main.ts').style.paddingLeft);
    expect(leftOf('lib').style.paddingLeft).not.toBe('0px');
    expect(treeitem('lib').querySelectorAll('[data-slot=tree-view-rail]')).toHaveLength(1);
    expect(treeitem('lib')).toHaveAttribute('aria-level', '2');
    // Branches come from the data: lib has a toggle though its child is not rendered.
    expect(within(treeitem('lib')).getByRole('button', { name: 'Expand' })).toBeInTheDocument();
    expect(within(treeitem('main.ts')).queryByRole('button')).toBe(null);
    // No nested group in flat mode.
    expect(screen.queryByRole('group')).toBe(null);
    // Checking src checks util.ts too, which is not mounted.
    await userEvent.click(screen.getByTestId('src-check'));
    expect(onCheckedChange).toHaveBeenLastCalledWith(['util', 'main']);
    expect(screen.getByTestId('lib-check')).toHaveAttribute('aria-checked', 'true');
  });

  it('opening a branch renders its rows one level deeper, with the --item test id', async () => {
    render(<FlatFiles />);
    await userEvent.click(within(treeitem('lib')).getByRole('button', { name: 'Expand' }));
    expect(treeitem('util.ts')).toHaveAttribute('aria-level', '3');
    expect(treeitem('util.ts').querySelectorAll('[data-slot=tree-view-rail]')).toHaveLength(2);
    expect(screen.getAllByTestId('flat--item')).toHaveLength(5);
  });

  it('Right, Left and * report trigger-key; a toggle click still reports trigger-press (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(<FlatExpand onExpandedChange={onExpandedChange} />);
    act(() => treeitem('src').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src'],
      expect.objectContaining({ reason: 'trigger-key' }),
    );
    await userEvent.keyboard('{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'trigger-key' }),
    );
    act(() => treeitem('README.md').focus());
    await userEvent.keyboard('*');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src'],
      expect.objectContaining({ reason: 'trigger-key' }),
    );
    await userEvent.click(within(treeitem('lib')).getByRole('button', { name: 'Expand' }));
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src', 'lib'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('onHighlight reports keyboard moves with their index', async () => {
    const onHighlight = rs.fn();
    render(
      <Tree aria-label='Files' items={FILES} defaultExpanded={['src']} onHighlight={onHighlight}>
        {visibleTreeRows(FILES, ['src']).map(row => (
          <TreeItem key={row.item.value} value={row.item.value}>
            {row.item.label}
          </TreeItem>
        ))}
      </Tree>,
    );
    act(() => treeitem('src').focus());
    await userEvent.keyboard('{End}');
    expect(onHighlight).toHaveBeenLastCalledWith('readme', expect.objectContaining({ index: 3 }));
  });

  it('nested TreeItem children in flat mode give a dev warning once per mount', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const view = (label: string) => (
        <Tree aria-label={label} items={FILES}>
          <TreeItem value='src'>
            src
            <TreeItem value='lib'>lib</TreeItem>
          </TreeItem>
        </Tree>
      );
      const { rerender } = render(view('Files'));
      rerender(view('Files again'));
      // A store change re-renders the row too.
      act(() => treeitem('src').focus());
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('flat mode'));
    } finally {
      warn.mockRestore();
    }
  });
});

// UI SDK's example: 100 folders of 100 files, the first one open.
const FOLDERS: TreeItemData[] = Array.from({ length: 100 }, (_, i) => ({
  value: `folder-${i + 1}`,
  label: `Folder ${i + 1}`,
  children: Array.from({ length: 100 }, (_, j) => ({
    value: `file-${i + 1}-${j + 1}`,
    label: `File ${i + 1}.${j + 1}`,
  })),
}));

describe('The virtual prop (turnkey window)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('Tree virtual: 100×100, End lands on the last row, focused', async () => {
    render(
      <Tree
        aria-label='Files'
        data-testid='files'
        items={FOLDERS}
        defaultExpanded={['folder-1']}
        virtual
      />,
    );
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    // The root is a column flex scroller: a shrinkable sizer would squash to its height.
    expect(screen.getByTestId('files').firstElementChild).toHaveClass('shrink-0');
    expect(treeitem('Folder 1')).toHaveAttribute('data-testid', 'files--item');
    act(() => treeitem('Folder 1').focus());
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(treeitem('Folder 100')).toHaveFocus());
    expect(treeitem('Folder 100')).toHaveAttribute('aria-level', '1');
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
  });

  it('the stop row stays rendered while scrolled away, so Tab enters on it', async () => {
    render(
      <>
        <Tree aria-label='Files' items={FOLDERS} defaultExpanded={['folder-1']} virtual />
        <button type='button'>After</button>
      </>,
    );
    act(() => treeitem('Folder 1').focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(treeitem('File 1.2')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    act(() => scrollTo(screen.getByRole('tree'), 3000));
    expect(screen.queryByText('Folder 1')).toBe(null);
    expect(treeitem('File 1.2')).toBeInTheDocument();
    await userEvent.tab({ shift: true });
    expect(treeitem('File 1.2')).toHaveFocus();
  });

  it('virtual without items warns once and renders every row', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const view = (label: string) => (
      <Tree aria-label={label} virtual>
        {FOLDERS.slice(0, 50).map(item => (
          <TreeItem key={item.value} value={item.value}>
            {item.label}
          </TreeItem>
        ))}
      </Tree>
    );
    try {
      const { rerender } = render(view('Files'));
      rerender(view('Files again'));
      expect(screen.getAllByRole('treeitem')).toHaveLength(50);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('virtual'));
    } finally {
      warn.mockRestore();
    }
  });
});

describe('The virtualized story', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('Virtualized windows 100 folders of 100 files', () => {
    const Story = (LabStories as unknown as Record<string, ComponentType>)
      .Virtualized as ComponentType;
    render(<Story />);
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    expect(treeitem('File 1.1')).toHaveAttribute('aria-level', '2');
  });

  // Recorded from the base commit 1f30811b (before step 7), so it pins non-virtual parity.
  it('the non-virtual components render the same DOM as before', () => {
    const Nested = (LabStories as unknown as Record<string, ComponentType>).Nested as ComponentType;
    render(<Nested />);
    // useId's counter runs across the file, so ids are normalized.
    const trees = screen.getAllByRole('tree').map(tree => tree.outerHTML);
    expect(trees.join('\n').replace(/_r_[\da-z]+_/g, 'ID')).toMatchSnapshot();
  });
});

// Paged loading (step 8): flat mode pages the root rows; the lab Select's status rows follow them.
describe('Paging (onLoadMore, status)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());
  const PAGE = FOLDERS.slice(0, 3);

  it('loading: three outline rows after the sizer, none of them a treeitem', () => {
    render(
      <Tree
        aria-label='Files'
        data-testid='files'
        items={PAGE}
        virtual
        status='loading'
        onLoadMore={rs.fn()}
      />,
    );
    const loading = screen.getByTestId('files--loading-more');
    expect(loading).toHaveAttribute('data-slot', 'tree-loading-more');
    expect(loading.children).toHaveLength(3);
    expect(within(loading).queryAllByRole('treeitem')).toEqual([]);
    expect(loading.previousElementSibling).toHaveAttribute('data-slot', 'virtual-sizer');
    expect(screen.getByRole('tree')).toHaveAttribute('aria-busy', 'true');
  });

  it('error: Couldn’t load and a Retry that asks for the page again, focus kept in the tree', async () => {
    const onLoadMore = rs.fn();
    render(
      <Tree
        aria-label='Files'
        data-testid='files'
        items={PAGE}
        virtual
        status='error'
        onLoadMore={onLoadMore}
      />,
    );
    const row = screen.getByTestId('files--load-error');
    expect(row).toHaveAttribute('data-slot', 'tree-load-error');
    expect(row).toHaveTextContent('Couldn’t load');
    const retry = within(row).getByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('data-testid', 'files--load-more-retry');
    await userEvent.click(retry);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(treeitem('Folder 1')).toHaveFocus();
  });

  it('the root’s scroll to the end asks once', () => {
    const onLoadMore = rs.fn();
    render(<Tree aria-label='Files' items={FOLDERS} virtual onLoadMore={onLoadMore} />);
    const root = screen.getByRole('tree');
    rs.spyOn(root, 'scrollHeight', 'get').mockReturnValue(400);
    act(() => scrollTo(root, 270));
    act(() => scrollTo(root, 280));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('hides "No results" while loading', () => {
    const { rerender } = render(<Tree aria-label='Files' items={[]} virtual status='loading' />);
    expect(screen.queryByText('No results')).toBe(null);
    rerender(<Tree aria-label='Files' items={[]} virtual status='idle' />);
    expect(screen.getByText('No results')).toBeInTheDocument();
    rerender(<Tree aria-label='Files' status='loading' />);
    expect(screen.queryByText('No results')).toBe(null);
  });

  it('nested mode ignores onLoadMore with a dev warning once per mount', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onLoadMore = rs.fn();
    const view = (label: string) => (
      <Tree aria-label={label} onLoadMore={onLoadMore}>
        <TreeItem value='a'>A</TreeItem>
      </Tree>
    );
    try {
      const { rerender } = render(view('Files'));
      rerender(view('Files again'));
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('flat mode'));
      expect(onLoadMore).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('nested mode: status draws the error row with no Retry, as onLoadMore is ignored', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <Tree aria-label='Files' data-testid='files' status='error' onLoadMore={rs.fn()}>
          <TreeItem value='a'>A</TreeItem>
        </Tree>,
      );
      expect(screen.getByTestId('files--load-error')).toHaveTextContent('Couldn’t load');
      expect(screen.queryByTestId('files--load-more-retry')).toBe(null);
    } finally {
      warn.mockRestore();
    }
  });

  it('without the props: no rows, no aria-busy', () => {
    render(<Tree aria-label='Files' data-testid='files' items={PAGE} virtual />);
    expect(screen.queryByTestId('files--loading-more')).toBe(null);
    expect(screen.queryByTestId('files--load-error')).toBe(null);
    expect(screen.getByRole('tree')).not.toHaveAttribute('aria-busy');
  });
});

describe('The InfiniteScroll story', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('loads 50 folders a page, and End asks for the next', async () => {
    const Story = (LabStories as unknown as Record<string, ComponentType>)
      .InfiniteScroll as ComponentType;
    render(<Story />);
    expect(screen.getByTestId('tree-view--loading-more')).toBeInTheDocument();
    const first = await screen.findByText('Folder 1', undefined, { timeout: 2000 });
    expect(screen.queryByTestId('tree-view--loading-more')).toBe(null);
    act(() => treeitem('Folder 1').focus());
    expect(first).toBeInTheDocument();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(treeitem('Folder 50')).toHaveFocus());
    expect(await screen.findByTestId('tree-view--loading-more')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Folder 51')).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(treeitem('Folder 50')).toHaveFocus();
  });
});

// Find in page (step 8, R109/R111) on the flat window; jsdom stands in for Chromium.
describe('Find in page (virtual.findable)', () => {
  let restore: () => void;
  let unstub: () => void;
  beforeEach(() => {
    restore = stubScrollers();
    unstub = stubFindInPage();
  });
  afterEach(() => {
    unstub();
    restore();
  });

  it('each label is one Text node, the rows read it, and the status rows follow the layers’ wrapper', async () => {
    render(
      <Tree
        aria-label='Files'
        data-testid='files'
        items={FOLDERS}
        defaultExpanded={['folder-1']}
        virtual={{ findable: true }}
        status='loading'
        onLoadMore={rs.fn()}
      />,
    );
    const root = screen.getByRole('tree');
    await waitFor(() => expect(root.querySelectorAll('[data-findable-layer]')).toHaveLength(2));
    expect(treeitem('File 1.2')).toHaveTextContent(/^File 1\.2$/);
    for (const text of ['Folder 1', 'File 1.2', 'File 1.100', 'Folder 100']) {
      expect(textNodes(root, text), text).toHaveLength(1);
    }
    const sizer = root.querySelector('[data-slot=virtual-sizer]') as HTMLElement;
    const wrapper = sizer.parentElement as HTMLElement;
    expect(wrapper.firstElementChild).toHaveAttribute('data-findable-layer');
    expect(wrapper.children[1]).toBe(sizer);
    expect(wrapper.lastElementChild).toHaveAttribute('data-findable-layer');
    expect(screen.getByTestId('files--loading-more').previousElementSibling).toBe(wrapper);
  });

  it('the FindInPage story windows 10100 rows, each findable', async () => {
    const Story = (LabStories as unknown as Record<string, ComponentType>)
      .FindInPage as ComponentType;
    render(<Story />);
    const root = screen.getByRole('tree');
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    await waitFor(() => expect(textNodes(root, 'File 75.5')).toHaveLength(1));
  });

  it('without findable, no layers and no wrapper', () => {
    render(<Tree aria-label='Files' items={FOLDERS} virtual />);
    const root = screen.getByRole('tree');
    expect(root.querySelector('[data-findable-layer]')).toBe(null);
    expect(root.firstElementChild).toHaveAttribute('data-slot', 'virtual-sizer');
  });
});

describe('tree-api: keyed details names', () => {
  it('pins each reason union to its senders and the details to it', () => {
    type Pins = [
      Equals<TreeValueChangeReason, 'item-press'>,
      Equals<TreeValueChangeDetails, ChangeDetails<TreeValueChangeReason>>,
      Equals<TreeCheckedChangeReason, 'item-press'>,
      Equals<TreeCheckedChangeDetails, ChangeDetails<TreeCheckedChangeReason>>,
      // The arrows send `trigger-key` (Task 2); only an api call sends `imperative`.
      Equals<TreeExpandedChangeReason, 'trigger-press' | 'trigger-key'>,
      Equals<Extract<TreeExpandedChangeReason, 'imperative'>, never>,
      Equals<TreeExpandedChangeDetails, ChangeDetails<TreeExpandedChangeReason>>,
      Equals<TreeHighlightDetails, ListHighlightDetails>,
    ];
    const pins: Pins = [true, true, true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('the unkeyed details names are gone', () => {
    // @ts-expect-error TreeSelectDetails → TreeValueChangeDetails
    type GoneSelect = import('./index').TreeSelectDetails;
    // @ts-expect-error TreeCheckDetails → TreeCheckedChangeDetails
    type GoneCheck = import('./index').TreeCheckDetails;
    // @ts-expect-error TreeExpandDetails → TreeExpandedChangeDetails
    type GoneExpand = import('./index').TreeExpandDetails;
    const gone: GoneSelect | GoneCheck | GoneExpand | undefined = undefined;
    expect(gone).toBeUndefined();
  });
});
