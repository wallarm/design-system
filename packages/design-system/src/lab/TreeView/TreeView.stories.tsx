import { type ChangeEvent, type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { VStack } from '../../components/Stack';
import { Text } from '../../components/Text';
import * as DsStories from '../../components/TreeView/TreeView.stories';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Folder,
  PanelRightClose,
  Search,
} from '../../icons';
import { TreeView, TreeViewCheckbox, TreeViewItem } from './index';

const DESCRIPTION = [
  'The lab TreeView (behaviors `treeView` primitive) above, today’s hand-written `TreeView` story below, in the same state.',
  'Look is the same recipe. Differences: one tab stop, and every enabled shown row is reachable with Up/Down/Home/End (today each selectable row or branch is its own tab stop); Right moves to the first child and Left to the parent, `*` opens sibling branches, typing jumps to a row; expansion lives on the tree (`expanded` / `onExpandedChange`, by item `value`); checks come from `TreeViewCheckbox` with cascading tri-state (`checkStrategy`), Space checks the focused row, and the treeitem carries `aria-checked`; the toggle is `aria-hidden` (a pointer affordance).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/TreeView',
  component: TreeView,
  subcomponents: { TreeViewItem, TreeViewCheckbox },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof TreeView>;

export default meta;

type Story = StoryFn<typeof meta>;

// Today's stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <TreeView data-testid='tree-view' aria-label='Files' defaultExpanded={['components']}>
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
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <Ds.Basic />
    </div>
  </VStack>
);

export const Nested: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <TreeView
        data-testid='tree-view'
        aria-label='Files'
        defaultExpanded={['src', 'components', 'treeview']}
      >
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
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <Ds.Nested />
    </div>
  </VStack>
);

/** Today's checks are each row's own; `checkStrategy='independent'` keeps them so. See TriStateChecks for cascading. */
export const WithCheckboxes: Story = () => {
  const [checked, setChecked] = useState<string[]>(['users']);

  return (
    <VStack gap={32}>
      <div data-testid='lab' className='w-320'>
        <p className={label}>Lab</p>
        <TreeView
          data-testid='tree-view'
          aria-label='Endpoints'
          defaultExpanded={['endpoints']}
          checkStrategy='independent'
          checked={checked}
          onCheckedChange={setChecked}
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
      <div data-testid='ds'>
        <p className={label}>Today</p>
        <Ds.WithCheckboxes />
      </div>
    </VStack>
  );
};

export const Selectable: Story = () => {
  const [selected, setSelected] = useState<string | null>('button');

  return (
    <VStack gap={32}>
      <div data-testid='lab' className='w-320'>
        <p className={label}>Lab</p>
        <TreeView
          data-testid='tree-view'
          aria-label='Files'
          selectable
          value={selected}
          onValueChange={setSelected}
          defaultExpanded={['components']}
        >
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
      <div data-testid='ds'>
        <p className={label}>Today</p>
        <Ds.Selectable />
      </div>
    </VStack>
  );
};

export const WithInlineBadge: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <TreeView data-testid='tree-view' aria-label='Endpoints' defaultExpanded={['endpoints']}>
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
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <Ds.WithInlineBadge />
    </div>
  </VStack>
);

export const WithTrailingContent: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <TreeView data-testid='tree-view' aria-label='Files' defaultExpanded={['src']}>
        <TreeViewItem value='src'>
          <Folder />
          src
          <Badge size='small' color='slate' type='secondary' textVariant='code'>
            3
          </Badge>
          <TreeViewItem value='index'>
            <FileText />
            index.ts
            <Badge size='small' color='slate' type='secondary' textVariant='code'>
              12
            </Badge>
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
          <Badge size='small' color='slate' type='secondary' textVariant='code'>
            1
          </Badge>
          <TreeViewItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>
    </div>
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <Ds.WithTrailingContent />
    </div>
  </VStack>
);

/** `cn.ts` has no id today, so a selectable tree can't select it: `selectable={false}` in the lab. */
export const Disabled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <TreeView
        data-testid='tree-view'
        aria-label='Files'
        selectable
        defaultExpanded={['components']}
      >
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
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <Ds.Disabled />
    </div>
  </VStack>
);

interface SearchNode {
  id: string;
  label: string;
  type: 'folder' | 'file';
  children?: SearchNode[];
}

const TREE_DATA: SearchNode[] = [
  {
    id: 'src',
    label: 'src',
    type: 'folder',
    children: [
      {
        id: 'components',
        label: 'components',
        type: 'folder',
        children: [
          { id: 'button', label: 'Button.tsx', type: 'file' },
          { id: 'input', label: 'Input.tsx', type: 'file' },
          { id: 'treeview', label: 'TreeView.tsx', type: 'file' },
        ],
      },
      { id: 'index', label: 'index.ts', type: 'file' },
    ],
  },
  {
    id: 'utils',
    label: 'utils',
    type: 'folder',
    children: [
      { id: 'cn', label: 'cn.ts', type: 'file' },
      { id: 'format', label: 'formatValue.ts', type: 'file' },
    ],
  },
  { id: 'readme', label: 'README.md', type: 'file' },
];

const BRANCH_IDS = ['src', 'components', 'utils'];

/** Expand-all drives the tree's controlled `expanded`; the search keeps ancestors of matches and opens them. */
export const WithHeaderAndSearch: Story = () => {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string[]>(['src', 'components']);
  const q = query.trim().toLowerCase();

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);
  const handleCollapseAll = () => setExpanded([]);
  const handleExpandAll = () => setExpanded(BRANCH_IDS);

  const renderNode = (node: SearchNode): ReactNode => {
    const selfMatch = !q || node.label.toLowerCase().includes(q);
    const icon = node.type === 'folder' ? <Folder /> : <FileText />;
    if (node.children) {
      const kids = node.children.map(renderNode).filter(Boolean);
      if (q && !selfMatch && kids.length === 0) return null;
      return (
        <TreeViewItem key={node.id} value={node.id}>
          {icon}
          {node.label}
          {kids}
        </TreeViewItem>
      );
    }
    if (!selfMatch) return null;
    return (
      <TreeViewItem key={node.id} value={node.id}>
        {icon}
        {node.label}
      </TreeViewItem>
    );
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab' className='w-320'>
        <p className={label}>Lab</p>
        <TreeView
          data-testid='tree-view'
          aria-label='Files'
          expanded={q ? BRANCH_IDS : expanded}
          onExpandedChange={setExpanded}
        >
          <div className='flex items-center gap-8 px-8 pt-8 pb-4'>
            <Text size='xs' weight='medium' color='secondary' grow truncate>
              Header
            </Text>
            <div className='flex shrink-0 items-center gap-8'>
              <div className='flex items-center gap-2'>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Collapse all'
                  onClick={handleCollapseAll}
                >
                  <ChevronsDownUp size='sm' />
                </Button>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Expand all'
                  onClick={handleExpandAll}
                >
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
              <Input
                placeholder='Search'
                value={query}
                onChange={handleQueryChange}
                className='pl-40'
              />
            </div>
          </div>
          {TREE_DATA.map(renderNode)}
        </TreeView>
      </div>
      <div data-testid='ds'>
        <p className={label}>Today</p>
        <Ds.WithHeaderAndSearch />
      </div>
    </VStack>
  );
};

/** Lab only: cascading checks. A branch checks everything under it and shows mixed while only some is; a disabled row keeps its state. */
export const TriStateChecks: Story = () => {
  const [checked, setChecked] = useState<string[]>(['users']);

  return (
    <div data-testid='lab' className='w-320'>
      <TreeView
        data-testid='tree-view'
        aria-label='Endpoints'
        defaultExpanded={['api', 'v2']}
        checked={checked}
        onCheckedChange={setChecked}
      >
        <TreeViewItem value='api'>
          <TreeViewCheckbox />
          <Folder />
          api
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
          <TreeViewItem value='v2'>
            <TreeViewCheckbox />
            <Folder />
            v2
            <TreeViewItem value='v2-users'>
              <TreeViewCheckbox />
              <FileText />
              /v2/users
            </TreeViewItem>
            <TreeViewItem value='v2-admin' disabled>
              <TreeViewCheckbox />
              <FileText />
              /v2/admin (disabled)
            </TreeViewItem>
          </TreeViewItem>
        </TreeViewItem>
      </TreeView>
      <Text size='xs' color='secondary' data-testid='tree-view-checked'>
        checked: {checked.join(', ') || 'none'}
      </Text>
    </div>
  );
};
