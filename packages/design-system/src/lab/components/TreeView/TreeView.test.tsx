// Ported from components/TreeView/TreeView.test.tsx: all 26 scenarios, on the new API (item
// `value` instead of `id`, the tree's `expanded` / `onExpandedChange` instead of each item's
// `open` / `onOpenChange`, `value` / `onValueChange(value, details)` instead of `selectedIds` /
// `onSelectionChange(ids)`, `multiple` instead of `multiSelect`). None dropped: the counterpart is
// hand-written, so no scenario asserts Zag internals. The data-slot scenarios find elements by role
// or test id and assert the slot on them. Look parity: every components/TreeView story is rebuilt
// on the lab API and compared slot by slot; WithCheckboxes uses TreeViewCheckbox, which pairs with
// the Ark Checkbox parts by alias; it is the `role="checkbox"` itself (Ark's is a hidden input).

import type { ReactElement, Ref } from 'react';
import { useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type {
  ChangeDetails,
  ListHighlightDetails,
  TreeCheckStrategy,
} from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { Checkbox as ArkCheckbox } from '../../../components/Checkbox';
import { CheckboxIndicator as ArkCheckboxIndicator } from '../../../components/Checkbox/CheckboxIndicator';
import { Input } from '../../../components/Input';
import { Text } from '../../../components/Text';
import {
  TreeView as DsTreeView,
  TreeViewItem as DsTreeViewItem,
} from '../../../components/TreeView';
import * as DsStories from '../../../components/TreeView/TreeView.stories';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Folder,
  PanelRightClose,
  Search,
} from '../../../icons';
import { defined, ofType, query } from '../../testing/dom';
import { stubFindInPage, textNodes } from '../../testing/findInPage';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollTo, stubScrollers } from '../../testing/stubScrollers';
import type { Assignable, Equals } from '../../testing/typeEquals';
import {
  type TreeItemData,
  TreeView,
  TreeViewCheckbox,
  type TreeViewCheckboxProps,
  type TreeViewCheckedChangeDetails,
  type TreeViewCheckedChangeReason,
  type TreeViewExpandedChangeDetails,
  type TreeViewExpandedChangeReason,
  type TreeViewHighlightDetails,
  TreeViewItem,
  type TreeViewItemProps,
  type TreeViewProps,
  type TreeViewValueChangeDetails,
  type TreeViewValueChangeReason,
  visibleTreeRows,
} from './index';
import * as LabStories from './TreeView.stories';

const treeitem = (text: string) =>
  ofType(screen.getByText(text).closest('[role="treeitem"]'), HTMLElement, `treeitem ${text}`);

describe('Node rendering', () => {
  it('renders leaf and branch items', () => {
    render(
      <TreeView defaultExpanded={['parent']}>
        <TreeViewItem value='parent'>
          Parent
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='sibling'>Sibling</TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByText('Parent')).toBeInTheDocument();
    expect(screen.getByText('Child')).toBeInTheDocument();
    expect(screen.getByText('Sibling')).toBeInTheDocument();
  });

  it('renders composed children (icon, badge, text) as row content', () => {
    render(
      <TreeView>
        <TreeViewItem value='endpoint'>
          <span data-testid='icon' />
          <span data-testid='badge'>new</span>
          Endpoint
        </TreeViewItem>
      </TreeView>,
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
      <TreeView>
        <TreeViewItem value='item'>Item</TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByRole('tree')).toHaveAttribute('data-slot', 'tree-view');
  });

  it('renders data-slot="tree-view-item" on items', () => {
    render(
      <TreeView>
        <TreeViewItem value='a'>A</TreeViewItem>
        <TreeViewItem value='b'>B</TreeViewItem>
      </TreeView>,
    );

    const items = screen.getAllByRole('treeitem');
    expect(items).toHaveLength(2);
    for (const item of items) expect(item).toHaveAttribute('data-slot', 'tree-view-item');
  });

  it('renders a toggle on branches and a spacer on leaves', () => {
    render(
      <TreeView data-testid='tv' defaultExpanded={['branch']}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='leaf'>Leaf</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView defaultExpanded={['parent']}>
        <TreeViewItem value='parent'>
          Parent
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
    expect(screen.getByRole('group')).toBeInTheDocument();
  });

  it('sets aria-expanded on branch items only', () => {
    render(
      <TreeView>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='leaf'>Leaf</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(treeitem('Branch')).toHaveAttribute('aria-expanded', 'false');
    expect(treeitem('Leaf')).not.toHaveAttribute('aria-expanded');
  });
});

describe('data-testid', () => {
  it('forwards and cascades data-testid', () => {
    render(
      <TreeView data-testid='files'>
        <TreeViewItem value='item'>Item</TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByTestId('files')).toBeInTheDocument();
    expect(screen.getByTestId('files--item')).toBe(screen.getByRole('treeitem'));
  });

  it('does not render data-testid when none is provided', () => {
    const { container } = render(
      <TreeView>
        <TreeViewItem value='item'>
          Item
          <TreeViewItem value='child'>
            <TreeViewCheckbox />
            Child
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('cascades --item, --toggle, --group, --checkbox; a consumer test id wins', () => {
    render(
      <TreeView data-testid='tv' defaultExpanded={['a']}>
        <TreeViewItem value='a'>
          <TreeViewCheckbox />A
          <TreeViewItem value='b' data-testid='own'>
            B
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByTestId('tv--item')).toBe(treeitem('A'));
    expect(screen.getByTestId('own')).toBe(treeitem('B'));
    for (const slot of ['toggle', 'group', 'checkbox']) {
      expect(screen.getByTestId(`tv--${slot}`)).toBeInTheDocument();
    }
  });
});

describe('Analytics-readiness', () => {
  it('forwards arbitrary data-* attributes to the treeitem root', () => {
    render(
      <TreeView>
        <TreeViewItem value='node' data-analytics-id='node-1' data-analytics-props='{"a":1}'>
          Item
        </TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByRole('treeitem')).toHaveAttribute('data-analytics-id', 'node-1');
    expect(screen.getByRole('treeitem')).toHaveAttribute('data-analytics-props', '{"a":1}');
  });

  it('calls the consumer onClick', async () => {
    const onClick = rs.fn();
    render(
      <TreeView>
        <TreeViewItem value='item' onClick={onClick}>
          Item
        </TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByText('Item'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('puts ref on the treeitem', () => {
    const ref = rs.fn();
    render(
      <TreeView>
        <TreeViewItem value='item' ref={ref}>
          Item
        </TreeViewItem>
      </TreeView>,
    );

    expect(ref).toHaveBeenCalledWith(screen.getByRole('treeitem'));
  });
});

describe('Expand / collapse', () => {
  it('hides the group when closed', () => {
    render(
      <TreeView data-testid='tv'>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'closed');
    expect(screen.getByTestId('tv--group')).toHaveAttribute('inert');
  });

  it('toggles open state when the toggle is clicked', async () => {
    render(
      <TreeView data-testid='tv'>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView data-testid='tv' defaultExpanded={['branch']}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView data-testid='tv' onExpandedChange={onExpandedChange}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByTestId('tv--toggle'));
    expect(onExpandedChange).toHaveBeenCalledWith(
      ['branch'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('a branch row press reports item-press, as UI SDK (the toggle stays trigger-press)', async () => {
    const onExpandedChange = rs.fn();
    render(
      <TreeView data-testid='tv' onExpandedChange={onExpandedChange}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );
    await userEvent.click(screen.getByText('Branch'));
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['branch'],
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('Right and Left on a row report list-navigation, not imperative (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(
      <TreeView data-testid='tv' onExpandedChange={onExpandedChange}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );
    act(() => treeitem('Branch').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['branch'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
  });

  it('respects controlled expanded state', () => {
    render(
      <TreeView data-testid='tv' expanded={['branch']}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(screen.getByTestId('tv--group')).toHaveAttribute('data-state', 'open');
  });
});

describe('Selection', () => {
  it('selects a row on click and marks aria-selected', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView selectable onValueChange={onValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
        <TreeViewItem value='b'>Beta</TreeViewItem>
      </TreeView>,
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
      <TreeView selectable onValueChange={onValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
        <TreeViewItem value='b'>Beta</TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    await userEvent.click(screen.getByText('Beta'));

    expect(onValueChange).toHaveBeenLastCalledWith('b', expect.anything());
  });

  it('accumulates selection in multiple mode', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView selectable multiple onValueChange={onValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
        <TreeViewItem value='b'>Beta</TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    await userEvent.click(screen.getByText('Beta'));

    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b'], expect.anything());
  });

  it('does not select the row when the toggle is clicked', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView data-testid='tv' selectable onValueChange={onValueChange}>
        <TreeViewItem value='a'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByTestId('tv--toggle'));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('selectable={false} keeps a row out of the selection, as an id-less row today', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView selectable onValueChange={onValueChange}>
        <TreeViewItem value='folder' selectable={false}>
          Folder
          <TreeViewItem value='file'>File</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    expect(treeitem('Folder')).not.toHaveAttribute('aria-selected');
    await userEvent.click(screen.getByText('Folder'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('cancel() keeps the selection', async () => {
    const handleValueChange = (_value: string | null, details: TreeViewValueChangeDetails) =>
      details.cancel();
    render(
      <TreeView selectable onValueChange={handleValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
      </TreeView>,
    );

    await userEvent.click(screen.getByText('Alpha'));
    expect(treeitem('Alpha')).toHaveAttribute('aria-selected', 'false');
  });
});

describe('Disabled', () => {
  it('marks the row aria-disabled and does not select on click', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView selectable onValueChange={onValueChange}>
        <TreeViewItem value='a' disabled>
          Alpha
        </TreeViewItem>
      </TreeView>,
    );

    expect(treeitem('Alpha')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(screen.getByText('Alpha'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does not toggle a disabled branch and disables its toggle button', async () => {
    render(
      <TreeView data-testid='tv'>
        <TreeViewItem value='branch' disabled>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
    );

    const toggle = screen.getByTestId('tv--toggle');
    const group = screen.getByTestId('tv--group');

    expect(toggle).toBeDisabled();
    await userEvent.click(toggle);
    expect(group).toHaveAttribute('data-state', 'closed');
  });

  it('a disabled TreeView disables every row', async () => {
    const onValueChange = rs.fn();
    render(
      <TreeView selectable disabled onValueChange={onValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
      </TreeView>,
    );

    expect(treeitem('Alpha')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByText('Alpha'));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('Keyboard', () => {
  it('toggles a branch with ArrowRight / ArrowLeft', async () => {
    render(
      <TreeView data-testid='tv'>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView selectable onValueChange={onValueChange}>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
      </TreeView>,
    );

    act(() => treeitem('Alpha').focus());
    await userEvent.keyboard('{Enter}');

    expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
  });

  it('tab stops as today: each branch, or each selectable row; arrows only open and close', async () => {
    const { unmount } = render(
      <TreeView aria-label='Files' defaultExpanded={['src']}>
        <TreeViewItem value='src'>
          src
          <TreeViewItem value='index'>index.ts</TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='utils'>
          utils
          <TreeViewItem value='cn'>cn.ts</TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='readme'>README.md</TreeViewItem>
      </TreeView>,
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
      <TreeView aria-label='Files' selectable defaultValue='b'>
        <TreeViewItem value='a'>Alpha</TreeViewItem>
        <TreeViewItem value='b'>Beta</TreeViewItem>
      </TreeView>,
    );
    await userEvent.tab();
    expect(treeitem('Alpha')).toHaveFocus();
    await userEvent.tab();
    expect(treeitem('Beta')).toHaveFocus();
  });

  it('a key a row does not take goes on to its parent, as today: Left on a child closes the branch', async () => {
    render(
      <TreeView data-testid='tv' defaultExpanded={['branch']}>
        <TreeViewItem value='branch'>
          Branch
          <TreeViewItem value='child'>Child</TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView>
        <div>chrome</div>
      </TreeView>,
    );

    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('renders "No results" when there are no children at all', () => {
    render(<TreeView />);

    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('does not render the empty state when items exist', () => {
    render(
      <TreeView>
        <TreeViewItem value='item'>Item</TreeViewItem>
      </TreeView>,
    );

    expect(screen.queryByText('No results')).not.toBeInTheDocument();
  });
});

describe('Checks', () => {
  it('TreeViewCheckbox cascades: a branch shows mixed and checks everything under it', async () => {
    const onCheckedChange = rs.fn();
    render(
      <TreeView data-testid='tv' defaultExpanded={['all']} onCheckedChange={onCheckedChange}>
        <TreeViewItem value='all'>
          <TreeViewCheckbox data-testid='all-check' />
          All
          <TreeViewItem value='a'>
            <TreeViewCheckbox data-testid='a-check' />A
          </TreeViewItem>
          <TreeViewItem value='b'>
            <TreeViewCheckbox />B
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>,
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
      <TreeView selectable data-testid='tv'>
        <TreeViewItem value='a'>
          <TreeViewCheckbox />A
        </TreeViewItem>
      </TreeView>,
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
      <TreeView selectable value='missing' onValueChange={onValueChange}>
        <TreeViewItem value='a' disabled>
          Alpha
        </TreeViewItem>
        <TreeViewItem value='b'>Beta</TreeViewItem>
      </TreeView>,
    );

    await userEvent.tab();
    expect(treeitem('Beta')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('children loaded on expand keep selection, expansion and checks by key', async () => {
    const loaded = ['lib', 'index'];
    const tree = (children: string[]) => (
      <TreeView selectable defaultValue='lib' defaultChecked={['lib']}>
        <TreeViewItem value='src' expandable>
          <TreeViewCheckbox />
          src
          {children.map(child => (
            <TreeViewItem key={child} value={child}>
              <TreeViewCheckbox />
              {child}
            </TreeViewItem>
          ))}
        </TreeViewItem>
      </TreeView>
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
    const cases: TreeViewProps[] = [
      {},
      { selectable: true, defaultValue: 'button', defaultExpanded: ['components'] },
      { selectable: true, multiple: true, defaultValue: ['input'] },
      { disabled: true },
      { defaultChecked: ['button'], defaultExpanded: ['components'] },
    ];
    for (const props of cases) {
      const { unmount } = render(
        <TreeView aria-label='Files' data-testid='tv' {...props}>
          <TreeViewItem value='components'>
            <TreeViewCheckbox />
            Components
            <TreeViewItem value='button'>
              <TreeViewCheckbox />
              Button.tsx
            </TreeViewItem>
            <TreeViewItem value='input' disabled>
              <TreeViewCheckbox />
              Input.tsx
            </TreeViewItem>
          </TreeViewItem>
          <TreeViewItem value='index'>index.ts</TreeViewItem>
        </TreeView>,
      );
      await checkPattern(screen.getByTestId('tv'), 'tree', { act, exempt });
      unmount();
    }
  });
});

describe('Types', () => {
  it('pins the public props of every part', () => {
    type Value = Extract<TreeViewProps, { multiple?: false }>;
    type Multiple = Extract<TreeViewProps, { multiple: true }>;
    type Pins = [
      Equals<TreeViewValueChangeDetails, ChangeDetails<'item-press' | 'imperative'>>,
      Equals<
        TreeViewExpandedChangeDetails,
        ChangeDetails<
          'item-press' | 'trigger-press' | 'list-navigation' | 'find-in-page' | 'imperative'
        >
      >,
      Equals<TreeViewCheckedChangeDetails, ChangeDetails<'item-press' | 'imperative'>>,
      Equals<Value['value'], string | null | undefined>,
      Equals<Value['defaultValue'], string | null | undefined>,
      Equals<
        Value['onValueChange'],
        ((value: string | null, details: TreeViewValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: TreeViewValueChangeDetails) => void) | undefined
      >,
      Equals<TreeViewProps['selectable'], boolean | undefined>,
      Equals<TreeViewProps['disabled'], boolean | undefined>,
      Equals<TreeViewProps['expanded'], string[] | undefined>,
      Equals<TreeViewProps['defaultExpanded'], string[] | undefined>,
      Equals<
        TreeViewProps['onExpandedChange'],
        ((expanded: string[], details: TreeViewExpandedChangeDetails) => void) | undefined
      >,
      Equals<TreeViewProps['checked'], string[] | undefined>,
      Equals<TreeViewProps['defaultChecked'], string[] | undefined>,
      Equals<
        TreeViewProps['onCheckedChange'],
        ((checked: string[], details: TreeViewCheckedChangeDetails) => void) | undefined
      >,
      Equals<TreeViewProps['checkStrategy'], TreeCheckStrategy | undefined>,
      Equals<TreeViewItemProps['value'], string>,
      Equals<TreeViewItemProps['disabled'], boolean | undefined>,
      Equals<TreeViewItemProps['expandable'], boolean | undefined>,
      Equals<TreeViewItemProps['selectable'], boolean | undefined>,
      Equals<TreeViewCheckboxProps['asChild'], boolean | undefined>,
      Equals<TreeViewItemProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<TreeViewCheckboxProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<TreeViewProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof TreeViewProps ? true : false, false>,
      Equals<TreeViewProps['items'], TreeItemData[] | undefined>,
      Equals<
        TreeViewProps['onHighlight'],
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
        <TreeView selectable defaultValue='a'>
          <TreeViewItem value='a'>a</TreeViewItem>
        </TreeView>
        <TreeView multiple defaultValue={['a']} />
      </>,
    );
    expect(screen.getAllByRole('tree')).toHaveLength(2);
    const needsValue: Assignable<{ children: string }, TreeViewItemProps> = false;
    const takesArray: Assignable<{ multiple: true; defaultValue: string }, TreeViewProps> = false;
    expect([needsValue, takesArray]).toEqual([false, false]);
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
      <TreeView data-testid='tree-view' defaultExpanded={['components']}>
        <TreeViewItem value='components'>
          <Folder />
          Components
          <TreeViewItem value='button'>
            <FileText />
            Button.tsx
          </TreeViewItem>
          <TreeViewItem value='input'>
            <FileText />
            Input.tsx
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='utils'>
          <Folder />
          Utils
          <TreeViewItem value='cn'>
            <FileText />
            cn.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='index'>
          <FileText />
          index.ts
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  Nested: (
    <div className='w-320'>
      <TreeView data-testid='tree-view' defaultExpanded={['src', 'components', 'treeview']}>
        <TreeViewItem value='src'>
          <Folder />
          src
          <TreeViewItem value='components'>
            <Folder />
            components
            <TreeViewItem value='treeview'>
              <Folder />
              TreeView
              <TreeViewItem value='treeview-tsx'>
                <FileText />
                TreeView.tsx
              </TreeViewItem>
            </TreeViewItem>
            <TreeViewItem value='button'>
              <FileText />
              Button.tsx
            </TreeViewItem>
          </TreeViewItem>
          <TreeViewItem value='index'>
            <FileText />
            index.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='public'>
          <Folder />
          public
          <TreeViewItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  // Today's checks don't cascade (each row's Checkbox is the consumer's), so `independent`.
  WithCheckboxes: (
    <div className='w-320'>
      <TreeView
        defaultExpanded={['endpoints']}
        checkStrategy='independent'
        defaultChecked={['users']}
      >
        <TreeViewItem value='endpoints'>
          <TreeViewCheckbox />
          <Folder />
          Endpoints
          <TreeViewItem value='users'>
            <TreeViewCheckbox />
            <FileText />
            /users
          </TreeViewItem>
          <TreeViewItem value='orders'>
            <TreeViewCheckbox />
            <FileText />
            /orders
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='health'>
          <TreeViewCheckbox />
          <FileText />
          /health
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  Selectable: (
    <div className='w-320'>
      <TreeView selectable defaultValue='button' defaultExpanded={['components']}>
        <TreeViewItem value='components'>
          <Folder />
          Components
          <TreeViewItem value='button'>
            <FileText />
            Button.tsx
          </TreeViewItem>
          <TreeViewItem value='input'>
            <FileText />
            Input.tsx
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='index'>
          <FileText />
          index.ts
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  WithInlineBadge: (
    <div className='w-320'>
      <TreeView data-testid='tree-view' defaultExpanded={['endpoints']}>
        <TreeViewItem value='endpoints'>
          <Folder />
          Endpoints
          <TreeViewItem value='users'>
            <FileText />
            <Badge color='slate' size='small'>
              new
            </Badge>
            /users
          </TreeViewItem>
          <TreeViewItem value='orders'>
            <FileText />
            <Badge color='green' type='secondary' size='small' textVariant='code'>
              GET
            </Badge>
            /orders
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='health'>
          <FileText />
          <Badge color='amber' size='small'>
            wip
          </Badge>
          /health
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  WithTrailingContent: (
    <div className='w-320'>
      <TreeView data-testid='tree-view' defaultExpanded={['src']}>
        <TreeViewItem value='src'>
          <Folder />
          src
          <CountBadge value={3} />
          <TreeViewItem value='index'>
            <FileText />
            index.ts
            <CountBadge value={12} />
          </TreeViewItem>
          <TreeViewItem value='config'>
            <FileText />
            config.ts
            <Badge color='blue' size='small'>
              label
            </Badge>
          </TreeViewItem>
          <TreeViewItem value='types'>
            <FileText />
            types.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='public'>
          <Folder />
          public
          <CountBadge value={1} />
          <TreeViewItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  Disabled: (
    <div className='w-320'>
      <TreeView data-testid='tree-view' selectable defaultExpanded={['components']}>
        <TreeViewItem value='components'>
          <Folder />
          Components
          <TreeViewItem value='button'>
            <FileText />
            Button.tsx
          </TreeViewItem>
          <TreeViewItem value='input' disabled>
            <FileText />
            Input.tsx (disabled)
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='utils' disabled>
          <Folder />
          Utils (disabled)
          {/* No id today: a row a selectable tree can't select. */}
          <TreeViewItem value='cn' selectable={false}>
            <FileText />
            cn.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='index'>
          <FileText />
          index.ts
        </TreeViewItem>
      </TreeView>
    </div>
  ),
  WithHeaderAndSearch: (
    <div className='w-320'>
      <TreeView data-testid='tree-view' defaultExpanded={['src', 'components']}>
        <SearchHeader />
        <TreeViewItem value='src'>
          <Folder />
          src
          <TreeViewItem value='components'>
            <Folder />
            components
            <TreeViewItem value='button'>
              <FileText />
              Button.tsx
            </TreeViewItem>
            <TreeViewItem value='input'>
              <FileText />
              Input.tsx
            </TreeViewItem>
            <TreeViewItem value='treeview'>
              <FileText />
              TreeView.tsx
            </TreeViewItem>
          </TreeViewItem>
          <TreeViewItem value='index'>
            <FileText />
            index.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='utils'>
          <Folder />
          utils
          <TreeViewItem value='cn'>
            <FileText />
            cn.ts
          </TreeViewItem>
          <TreeViewItem value='format'>
            <FileText />
            formatValue.ts
          </TreeViewItem>
        </TreeViewItem>
        <TreeViewItem value='readme'>
          <FileText />
          README.md
        </TreeViewItem>
      </TreeView>
    </div>
  ),
};

const dsStories = Object.keys(DsStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(DsStories, name)] as const);
const { args } = DsStories.default;

// TreeViewCheckbox draws the Ark Checkbox's root and control; the hidden input has no lab part.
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
        await lookParity(defined(labStories[name], name), <DsStory {...args} />, parityFor(name)),
      ).toBe('');
    });
  }

  it('a checked and an indeterminate check look like the Ark Checkbox in the same states', async () => {
    const lab = (
      <TreeView defaultChecked={['a']} defaultExpanded={['all']}>
        <TreeViewItem value='all'>
          <TreeViewCheckbox />
          All
          <TreeViewItem value='a'>
            <TreeViewCheckbox />A
          </TreeViewItem>
          <TreeViewItem value='b' disabled>
            <TreeViewCheckbox />B
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>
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
        <TreeView
          data-testid='tv'
          selectable
          expanded={expanded}
          onExpandedChange={setExpanded}
          value={value}
          onValueChange={setValue}
        >
          <TreeViewItem value='branch'>
            Branch
            <TreeViewItem value='child'>Child</TreeViewItem>
          </TreeViewItem>
        </TreeView>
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
    <TreeView
      data-testid='flat'
      aria-label='Files'
      items={FILES}
      expanded={expanded}
      onExpandedChange={handleExpandedChange}
      onCheckedChange={handleCheckedChange}
    >
      {visibleTreeRows(FILES, expanded).map(row => (
        <TreeViewItem key={row.item.value} value={row.item.value}>
          <TreeViewCheckbox data-testid={`${row.item.value}-check`} />
          {row.item.label}
        </TreeViewItem>
      ))}
    </TreeView>
  );
}

function FlatExpand(props: {
  onExpandedChange: (next: string[], details: TreeViewExpandedChangeDetails) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const handleExpandedChange = (next: string[], details: TreeViewExpandedChangeDetails) => {
    props.onExpandedChange(next, details);
    setExpanded(next);
  };
  return (
    <TreeView
      data-testid='flat'
      aria-label='Files'
      items={FILES}
      expanded={expanded}
      onExpandedChange={handleExpandedChange}
    >
      {visibleTreeRows(FILES, expanded).map(row => (
        <TreeViewItem key={row.item.value} value={row.item.value}>
          {row.item.label}
        </TreeViewItem>
      ))}
    </TreeView>
  );
}

const leftOf = (text: string) => query(treeitem(text), '[data-slot=tree-view-left]', HTMLElement);

describe('Flat mode (UI SDK composition)', () => {
  it('lab TreeView flat mode indents by level and cascades over data', async () => {
    const onCheckedChange = rs.fn();
    render(<FlatFiles onCheckedChange={onCheckedChange} />);
    // src and README at level 1, lib and main.ts at level 2; util.ts is in the collapsed lib.
    expect(screen.getAllByRole('treeitem')).toHaveLength(4);
    expect(leftOf('src').style.paddingLeft).toBe('0px');
    expect(leftOf('lib').style.paddingLeft).toBe(leftOf('main.ts').style.paddingLeft);
    expect(leftOf('lib').style.paddingLeft).not.toBe('0px');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the rails are decorative aria-hidden spans with no test id; their count is the subject
    expect(treeitem('lib').querySelectorAll('[data-slot=tree-view-rail]')).toHaveLength(1);
    expect(treeitem('lib')).toHaveAttribute('aria-level', '2');
    // Branches come from the data: lib has a toggle though its child is not rendered. Flat mode is
    // an APG tree: the toggle is hidden (Right and Left open and close), the checkbox no tab stop.
    expect(within(treeitem('lib')).getByTestId('flat--toggle')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(within(treeitem('main.ts')).queryByTestId('flat--toggle')).toBe(null);
    expect(screen.getByTestId('lib-check')).not.toHaveAttribute('tabindex');
    // No nested group in flat mode.
    expect(screen.queryByRole('group')).toBe(null);
    // Checking src checks util.ts too, which is not mounted.
    await userEvent.click(screen.getByTestId('src-check'));
    expect(onCheckedChange).toHaveBeenLastCalledWith(['util', 'main']);
    expect(screen.getByTestId('lib-check')).toHaveAttribute('aria-checked', 'true');
  });

  it('opening a branch renders its rows one level deeper, with the --item test id', async () => {
    render(<FlatFiles />);
    await userEvent.click(within(treeitem('lib')).getByTestId('flat--toggle'));
    expect(treeitem('util.ts')).toHaveAttribute('aria-level', '3');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the rails are decorative aria-hidden spans with no test id; their count is the subject
    expect(treeitem('util.ts').querySelectorAll('[data-slot=tree-view-rail]')).toHaveLength(2);
    expect(screen.getAllByTestId('flat--item')).toHaveLength(5);
  });

  it('Right, Left and * report list-navigation; a toggle click still reports trigger-press (R203)', async () => {
    const onExpandedChange = rs.fn();
    render(<FlatExpand onExpandedChange={onExpandedChange} />);
    act(() => treeitem('src').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowLeft}');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    act(() => treeitem('README.md').focus());
    await userEvent.keyboard('*');
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.click(within(treeitem('lib')).getByTestId('flat--toggle'));
    expect(onExpandedChange).toHaveBeenLastCalledWith(
      ['src', 'lib'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('onHighlight reports keyboard moves with their index', async () => {
    const onHighlight = rs.fn();
    render(
      <TreeView
        aria-label='Files'
        items={FILES}
        defaultExpanded={['src']}
        onHighlight={onHighlight}
      >
        {visibleTreeRows(FILES, ['src']).map(row => (
          <TreeViewItem key={row.item.value} value={row.item.value}>
            {row.item.label}
          </TreeViewItem>
        ))}
      </TreeView>,
    );
    act(() => treeitem('src').focus());
    await userEvent.keyboard('{End}');
    expect(onHighlight).toHaveBeenLastCalledWith('readme', expect.objectContaining({ index: 3 }));
  });

  it('nested TreeViewItem children in flat mode give a dev warning once per mount', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const view = (label: string) => (
        <TreeView aria-label={label} items={FILES}>
          <TreeViewItem value='src'>
            src
            <TreeViewItem value='lib'>lib</TreeViewItem>
          </TreeViewItem>
        </TreeView>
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

  it('TreeView virtual: 100×100, End lands on the last row, focused', async () => {
    render(
      <TreeView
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
        <TreeView aria-label='Files' items={FOLDERS} defaultExpanded={['folder-1']} virtual />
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
      <TreeView aria-label={label} virtual>
        {FOLDERS.slice(0, 50).map(item => (
          <TreeViewItem key={item.value} value={item.value}>
            {item.label}
          </TreeViewItem>
        ))}
      </TreeView>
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
    const Story = storyComponent(LabStories, 'Virtualized');
    render(<Story />);
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    expect(treeitem('File 1.1')).toHaveAttribute('aria-level', '2');
  });

  // Recorded from the base commit 1f30811b (before step 7), so it pins non-virtual parity.
  it('the non-virtual components render the same DOM as before', () => {
    const Nested = storyComponent(LabStories, 'Nested');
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
      <TreeView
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
      <TreeView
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
    render(<TreeView aria-label='Files' items={FOLDERS} virtual onLoadMore={onLoadMore} />);
    const root = screen.getByRole('tree');
    rs.spyOn(root, 'scrollHeight', 'get').mockReturnValue(400);
    act(() => scrollTo(root, 270));
    act(() => scrollTo(root, 280));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('hides "No results" while loading', () => {
    const { rerender } = render(
      <TreeView aria-label='Files' items={[]} virtual status='loading' />,
    );
    expect(screen.queryByText('No results')).toBe(null);
    rerender(<TreeView aria-label='Files' items={[]} virtual status='idle' />);
    expect(screen.getByText('No results')).toBeInTheDocument();
    rerender(<TreeView aria-label='Files' status='loading' />);
    expect(screen.queryByText('No results')).toBe(null);
  });

  it('nested mode ignores onLoadMore with a dev warning once per mount', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onLoadMore = rs.fn();
    const view = (label: string) => (
      <TreeView aria-label={label} onLoadMore={onLoadMore}>
        <TreeViewItem value='a'>A</TreeViewItem>
      </TreeView>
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
        <TreeView aria-label='Files' data-testid='files' status='error' onLoadMore={rs.fn()}>
          <TreeViewItem value='a'>A</TreeViewItem>
        </TreeView>,
      );
      expect(screen.getByTestId('files--load-error')).toHaveTextContent('Couldn’t load');
      expect(screen.queryByTestId('files--load-more-retry')).toBe(null);
    } finally {
      warn.mockRestore();
    }
  });

  it('without the props: no rows, no aria-busy', () => {
    render(<TreeView aria-label='Files' data-testid='files' items={PAGE} virtual />);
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
    const Story = storyComponent(LabStories, 'InfiniteScroll');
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
      <TreeView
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
    const sizer = query(root, '[data-slot=virtual-sizer]', HTMLElement);
    const wrapper = ofType(sizer.parentElement, HTMLElement, 'the sizer wrapper');
    expect(wrapper.firstElementChild).toHaveAttribute('data-findable-layer');
    expect(wrapper.children[1]).toBe(sizer);
    expect(wrapper.lastElementChild).toHaveAttribute('data-findable-layer');
    expect(screen.getByTestId('files--loading-more').previousElementSibling).toBe(wrapper);
  });

  it('the FindInPage story windows 10100 rows, each findable', async () => {
    const Story = storyComponent(LabStories, 'FindInPage');
    render(<Story />);
    const root = screen.getByRole('tree');
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    await waitFor(() => expect(textNodes(root, 'File 75.5')).toHaveLength(1));
  });

  it('without findable, no layers and no wrapper', () => {
    render(<TreeView aria-label='Files' items={FOLDERS} virtual />);
    const root = screen.getByRole('tree');
    expect(root.querySelector('[data-findable-layer]')).toBe(null);
    expect(root.firstElementChild).toHaveAttribute('data-slot', 'virtual-sizer');
  });
});

describe('tree-api: keyed details names', () => {
  it('pins each reason union to its senders and the details to it', () => {
    type Pins = [
      Equals<TreeViewValueChangeReason, 'item-press' | 'imperative'>,
      Equals<TreeViewValueChangeDetails, ChangeDetails<TreeViewValueChangeReason>>,
      Equals<TreeViewCheckedChangeReason, 'item-press' | 'imperative'>,
      Equals<TreeViewCheckedChangeDetails, ChangeDetails<TreeViewCheckedChangeReason>>,
      // The arrows send `list-navigation` (Task 2); an agent's setExpanded sends `imperative`.
      Equals<
        TreeViewExpandedChangeReason,
        'item-press' | 'trigger-press' | 'list-navigation' | 'find-in-page' | 'imperative'
      >,
      Equals<TreeViewExpandedChangeDetails, ChangeDetails<TreeViewExpandedChangeReason>>,
      Equals<TreeViewHighlightDetails, ListHighlightDetails>,
    ];
    const pins: Pins = [true, true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('the unkeyed details names are gone', () => {
    // TreeSelectDetails → TreeViewValueChangeDetails, TreeCheckDetails →
    // TreeViewCheckedChangeDetails, TreeExpandDetails → TreeViewExpandedChangeDetails.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bTree(Select|Check|Expand)Details\b/,
    );
  });

  it('keeps the DS TreeView names, leaving Tree / TreeItem to DS components/Tree (R227)', async () => {
    const lab: Record<string, unknown> = await import('./index');
    expect(lab.TreeView).toBe(TreeView);
    expect(lab.TreeViewItem).toBe(TreeViewItem);
    expect(lab.TreeViewCheckbox).toBe(TreeViewCheckbox);
    for (const name of ['Tree', 'TreeItem', 'TreeCheckbox', 'TreeItemContent', 'TreeItemHeader']) {
      expect(lab[name]).toBeUndefined();
    }
  });
});
