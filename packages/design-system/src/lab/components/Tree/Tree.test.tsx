// The DS Tree suite (components/Tree/Tree.test.tsx) on the lab twin, then the DS oracle.
import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { Tree as DsTree } from '../../../components/Tree/Tree';
import {
  TreeItem as DsTreeItem,
  type TreeItemProps as DsTreeItemProps,
} from '../../../components/Tree/TreeItem';
import {
  TreeItemContent as DsTreeItemContent,
  type TreeItemContentProps as DsTreeItemContentProps,
} from '../../../components/Tree/TreeItemContent';
import {
  TreeItemHeader as DsTreeItemHeader,
  type TreeItemHeaderProps as DsTreeItemHeaderProps,
} from '../../../components/Tree/TreeItemHeader';
import { COLLAPSE_MOTION } from '../../lib/collapse';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import {
  Tree,
  TreeItem,
  TreeItemContent,
  type TreeItemContentProps,
  TreeItemHeader,
  type TreeItemHeaderProps,
  type TreeItemProps,
} from './index';

describe('Node rendering', () => {
  it('renders leaf items', () => {
    render(
      <Tree>
        <TreeItem>
          <TreeItemHeader>Item 1</TreeItemHeader>
        </TreeItem>
        <TreeItem>
          <TreeItemHeader>Item 2</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('renders collapsible items with content', () => {
    render(
      <Tree>
        <TreeItem collapsible>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Hidden content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByText('Branch')).toBeInTheDocument();
    expect(screen.getByText('Hidden content')).toBeInTheDocument();
  });

  it('renders nested trees', () => {
    render(
      <Tree>
        <TreeItem>
          <TreeItemHeader>Parent</TreeItemHeader>
          <Tree>
            <TreeItem>
              <TreeItemHeader>Child</TreeItemHeader>
            </TreeItem>
          </Tree>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByText('Parent')).toBeInTheDocument();
    expect(screen.getByText('Child')).toBeInTheDocument();
  });
});

describe('data-slot attributes', () => {
  it('renders data-slot="tree" on the root', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem>
          <TreeItemHeader>Item</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tree')).toHaveAttribute('data-slot', 'tree');
  });

  it('renders data-slot="tree-item" on items', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem>
          <TreeItemHeader>Item 1</TreeItemHeader>
        </TreeItem>
        <TreeItem>
          <TreeItemHeader>Item 2</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    const items = screen.getAllByTestId('tree--item');
    expect(items).toHaveLength(2);
    for (const item of items) expect(item).toHaveAttribute('data-slot', 'tree-item');
  });

  it('renders data-slot="tree-item-header" on headers', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem>
          <TreeItemHeader>Header</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tree--header')).toHaveAttribute('data-slot', 'tree-item-header');
  });

  it('renders data-slot="tree-item-content" on content', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tree--content')).toHaveAttribute('data-slot', 'tree-item-content');
  });
});

describe('data-testid', () => {
  it('forwards data-testid to the tree root', () => {
    render(
      <Tree data-testid='my-tree'>
        <TreeItem>
          <TreeItemHeader>Item</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('my-tree')).toBeInTheDocument();
  });

  it('cascades data-testid to sub-components', () => {
    const { container } = render(
      <Tree data-testid='my-tree'>
        <TreeItem>
          <TreeItemHeader>Item</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(container.querySelector('[data-testid="my-tree--item"]')).toBeInTheDocument();
  });

  it('does not render data-testid when none is provided', () => {
    const { container } = render(
      <Tree>
        <TreeItem>
          <TreeItemHeader>Item</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});

describe('Expand/collapse', () => {
  it('shows content when defaultOpen is true', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible defaultOpen>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getByTestId('tree--content')).toHaveAttribute('data-state', 'open');
  });

  it('hides content when defaultOpen is false', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible defaultOpen={false}>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tree--content')).toHaveAttribute('data-state', 'closed');
  });

  it('toggles on header click', async () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    const trigger = within(screen.getByTestId('tree--header')).getByRole('button');
    const content = screen.getByTestId('tree--content');

    expect(content).toHaveAttribute('data-state', 'open');
    await userEvent.click(trigger);
    expect(content).toHaveAttribute('data-state', 'closed');
  });

  it('calls onOpenChange when toggled', async () => {
    const onOpenChange = rs.fn();
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible onOpenChange={onOpenChange}>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    const trigger = within(screen.getByTestId('tree--header')).getByRole('button');
    await userEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Action slot', () => {
  it('renders action in collapsible headers', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible>
          <TreeItemHeader action={<button type='button'>Copy</button>}>Branch</TreeItemHeader>
          <TreeItemContent>
            <span>Content</span>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  });

  it('renders action in non-collapsible headers', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem>
          <TreeItemHeader action={<span>Action</span>}>Leaf</TreeItemHeader>
        </TreeItem>
      </Tree>,
    );

    expect(screen.getByTestId('tree--action')).toHaveTextContent('Action');
  });
});

const outline = (
  T: typeof Tree,
  Item: typeof TreeItem,
  Header: typeof TreeItemHeader,
  Content: typeof TreeItemContent,
  open: boolean,
) => (
  <T data-testid='tree' gap={8}>
    <Item collapsible defaultOpen={open}>
      <Header icon={<span>i</span>} action={<span>3.2s</span>}>
        Branch
      </Header>
      <Content>
        <span>Content</span>
      </Content>
    </Item>
    <Item>
      <Header>Leaf</Header>
      <Content>Leaf content</Content>
    </Item>
  </T>
);
const DS = [DsTree, DsTreeItem, DsTreeItemHeader, DsTreeItemContent] as const;
const LAB = [Tree, TreeItem, TreeItemHeader, TreeItemContent] as const;

describe('look parity with components/Tree', () => {
  it('open: the same classes and state attributes', async () => {
    expect(
      await lookParity(outline(...LAB, true), outline(...DS, true), {
        ignoreSlots: ['tree-item-trigger'],
        labOnlyClasses: {
          'tree-item-content': el => (el.getAttribute('data-state') ? COLLAPSE_MOTION : ''),
        },
      }),
    ).toBe('');
  });

  it('closed: the same, the lab content `hidden` instead of a 0-height box', async () => {
    expect(
      await lookParity(outline(...LAB, false), outline(...DS, false), {
        ignoreSlots: ['tree-item-trigger', 'tree-item-content'],
      }),
    ).toBe('');
  });
});

describe('Tree on the behaviors collapsible primitive', () => {
  it('keeps the DS props (Equals)', () => {
    const tree: Equals<TreeItemProps, DsTreeItemProps> = true;
    const header: Equals<TreeItemHeaderProps, DsTreeItemHeaderProps> = true;
    const content: Equals<TreeItemContentProps, DsTreeItemContentProps> = true;
    expect([tree, header, content]).toEqual([true, true, true]);
  });

  it('the header button is a disclosure: aria-expanded, aria-controls, hidden content when closed', async () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent>
            <a href='#x'>Link</a>
          </TreeItemContent>
        </TreeItem>
      </Tree>,
    );
    const trigger = within(screen.getByTestId('tree--header')).getByRole('button');
    const content = screen.getByTestId('tree--content');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', content.id);
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(content).toHaveAttribute('hidden');
    expect(trigger).toHaveFocus();
    // The closed content's link is out of the tab order (the DS left it in).
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("a consumer id on the content lands on the panel, and the button's aria-controls names it", () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent id='branch-content'>Content</TreeItemContent>
        </TreeItem>
      </Tree>,
    );
    const trigger = within(screen.getByTestId('tree--header')).getByRole('button');
    expect(screen.getByTestId('tree--content')).toHaveAttribute('id', 'branch-content');
    expect(trigger).toHaveAttribute('aria-controls', 'branch-content');
  });

  it('forwards data-analytics-id to the content and the item', () => {
    render(
      <Tree data-testid='tree'>
        <TreeItem collapsible data-analytics-id='TREE_ITEM'>
          <TreeItemHeader>Branch</TreeItemHeader>
          <TreeItemContent data-analytics-id='TREE_CONTENT'>Content</TreeItemContent>
        </TreeItem>
      </Tree>,
    );
    expect(screen.getByTestId('tree--item')).toHaveAttribute('data-analytics-id', 'TREE_ITEM');
    expect(screen.getByTestId('tree--content')).toHaveAttribute(
      'data-analytics-id',
      'TREE_CONTENT',
    );
  });

  it('passes checkPattern disclosure', async () => {
    render(outline(...LAB, false));
    await checkPattern(
      defined(screen.getAllByTestId('tree--item')[0], 'the first item'),
      'disclosure',
      {
        act,
      },
    );
  });
});
