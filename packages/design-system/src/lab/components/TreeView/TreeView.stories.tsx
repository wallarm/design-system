import { type ChangeEvent, type ReactNode, useState } from 'react';

import type { AsyncOptionsLoad } from '@wallarm-org/behaviors';
import { useAsyncOptions } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Folder,
  PanelRightClose,
  Search,
} from '../../../icons';
import * as DS from '../../../index';
import { type TreeItemData, TreeView, TreeViewCheckbox, TreeViewItem } from './index';

const DESCRIPTION = [
  'The lab TreeView (behaviors `tree` primitive) above, today’s hand-written `TreeView` story below, in the same state.',
  'Look, clicks, keys and tab stops are today’s. Differences: expansion lives on the tree (`expanded` / `onExpandedChange`, by item `value`); checks come from `TreeViewCheckbox` with cascading tri-state (`checkStrategy`), and Space on a checkbox checks it (today the row takes that Space, so a branch can’t be checked from the keyboard).',
  'Virtualized (`Virtualized`; lab-only, no DS oracle: TreeView has no flat mode): with `items` the TreeView is flat (R87), its rows siblings with UI SDK’s keymap (one tab stop, Up / Down / Home / End, Right / Left, `*`, typeahead; no page keys), and `virtual` renders only the visible rows in view (each measured; estimate 28 px, overscan 4). The tab stop’s row stays rendered while scrolled away (R89). Unlike the nested TreeView: no groups, collapsed children unmount, and the TreeView itself is the scroller (R91).',
  'Find in page (`FindInPage`; lab-only, UI SDK’s `findable`): in flat mode with `virtual={{ findable: true }}` the browser’s find (Ctrl/Cmd+F) also matches the visible rows out of view (collapsed children are not rows), in Chromium: a match scrolls its row into the middle and marks it `data-found` until the next press or key.',
  'Infinite scroll (`InfiniteScroll`; lab-only, UI SDK’s `onLoadMore` and `status` as on the lab Select, no DS oracle): in flat mode, root rows load 50 at a time as focus reaches the last row by a key or the tree scrolls within 40 px of its end, once per page (again only after an error). While a page loads, three outline rows follow the last row and No results hides; a failed page shows `Couldn’t load` and a Retry, both in FilterCascade’s lazy-level look.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/TreeView',
  component: TreeView,
  subcomponents: { TreeViewItem, TreeViewCheckbox },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof TreeView>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Basic (from components/TreeView/TreeView.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <div className='w-320'>
        <DS.TreeView>
          <DS.TreeViewItem defaultOpen>
            <Folder />
            Components
            <DS.TreeViewItem>
              <FileText />
              Button.tsx
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              <FileText />
              Input.tsx
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem>
            <Folder />
            Utils
            <DS.TreeViewItem>
              <FileText />
              cn.ts
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem>
            <FileText />
            index.ts
          </DS.TreeViewItem>
        </DS.TreeView>
      </div>
    </div>
  </DS.VStack>
);

export const Nested: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Nested (from components/TreeView/TreeView.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <div className='w-320'>
        <DS.TreeView>
          <DS.TreeViewItem defaultOpen>
            <Folder />
            src
            <DS.TreeViewItem defaultOpen>
              <Folder />
              components
              <DS.TreeViewItem defaultOpen>
                <Folder />
                TreeView
                <DS.TreeViewItem>
                  <FileText />
                  TreeView.tsx
                </DS.TreeViewItem>
              </DS.TreeViewItem>
              <DS.TreeViewItem>
                <FileText />
                Button.tsx
              </DS.TreeViewItem>
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              <FileText />
              index.ts
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem>
            <Folder />
            public
            <DS.TreeViewItem>
              <FileText />
              favicon.ico
            </DS.TreeViewItem>
          </DS.TreeViewItem>
        </DS.TreeView>
      </div>
    </div>
  </DS.VStack>
);

/** Today's checks are each row's own; `checkStrategy='independent'` keeps them so. See TriStateChecks for cascading. */
export const WithCheckboxes: Story = () => {
  const [checked, setChecked] = useState<string[]>(['users']);
  // DS: WithCheckboxes (from components/TreeView/TreeView.stories.tsx)
  const [dsChecked, setDsChecked] = useState<Set<string>>(() => new Set(['users']));
  const cb = (id: string) => (
    <DS.Checkbox
      checked={dsChecked.has(id)}
      onClick={e => e.stopPropagation()}
      onCheckedChange={details =>
        setDsChecked(prev => {
          const next = new Set(prev);
          if (details.checked === true) {
            next.add(id);
          } else {
            next.delete(id);
          }
          return next;
        })
      }
      className='shrink-0'
    >
      <DS.CheckboxIndicator />
    </DS.Checkbox>
  );

  return (
    <DS.VStack gap={32}>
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
        <div className='w-320'>
          <DS.TreeView>
            <DS.TreeViewItem defaultOpen>
              {cb('endpoints')}
              <Folder />
              Endpoints
              <DS.TreeViewItem>
                {cb('users')}
                <FileText />
                /users
              </DS.TreeViewItem>
              <DS.TreeViewItem>
                {cb('orders')}
                <FileText />
                /orders
              </DS.TreeViewItem>
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              {cb('health')}
              <FileText />
              /health
            </DS.TreeViewItem>
          </DS.TreeView>
        </div>
      </div>
    </DS.VStack>
  );
};

export const Selectable: Story = () => {
  const [selected, setSelected] = useState<string | null>('button');
  // DS: Selectable (from components/TreeView/TreeView.stories.tsx)
  const [dsSelected, setDsSelected] = useState<string[]>(['button']);

  return (
    <DS.VStack gap={32}>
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
        <div className='w-320'>
          <DS.TreeView selectable selectedIds={dsSelected} onSelectionChange={setDsSelected}>
            <DS.TreeViewItem id='components' defaultOpen>
              <Folder />
              Components
              <DS.TreeViewItem id='button'>
                <FileText />
                Button.tsx
              </DS.TreeViewItem>
              <DS.TreeViewItem id='input'>
                <FileText />
                Input.tsx
              </DS.TreeViewItem>
            </DS.TreeViewItem>
            <DS.TreeViewItem id='index'>
              <FileText />
              index.ts
            </DS.TreeViewItem>
          </DS.TreeView>
        </div>
      </div>
    </DS.VStack>
  );
};

export const WithInlineBadge: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithInlineBadge (from components/TreeView/TreeView.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <div className='w-320'>
        <DS.TreeView>
          <DS.TreeViewItem defaultOpen>
            <Folder />
            Endpoints
            <DS.TreeViewItem>
              <FileText />
              <DS.Badge color='slate' size='small'>
                new
              </DS.Badge>
              /users
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              <FileText />
              <DS.Badge color='green' type='secondary' size='small' textVariant='code'>
                GET
              </DS.Badge>
              /orders
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem>
            <FileText />
            <DS.Badge color='amber' size='small'>
              wip
            </DS.Badge>
            /health
          </DS.TreeViewItem>
        </DS.TreeView>
      </div>
    </div>
  </DS.VStack>
);

export const WithTrailingContent: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithTrailingContent (from components/TreeView/TreeView.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <div className='w-320'>
        <DS.TreeView>
          <DS.TreeViewItem defaultOpen>
            <Folder />
            src
            <DS.Badge size='small' color='slate' type='secondary' textVariant='code'>
              3
            </DS.Badge>
            <DS.TreeViewItem>
              <FileText />
              index.ts
              <DS.Badge size='small' color='slate' type='secondary' textVariant='code'>
                12
              </DS.Badge>
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              <FileText />
              config.ts
              <DS.Badge color='blue' size='small'>
                label
              </DS.Badge>
            </DS.TreeViewItem>
            <DS.TreeViewItem>
              <FileText />
              types.ts
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem>
            <Folder />
            public
            <DS.Badge size='small' color='slate' type='secondary' textVariant='code'>
              1
            </DS.Badge>
            <DS.TreeViewItem>
              <FileText />
              favicon.ico
            </DS.TreeViewItem>
          </DS.TreeViewItem>
        </DS.TreeView>
      </div>
    </div>
  </DS.VStack>
);

/** `cn.ts` has no id today, so a selectable tree can't select it: `selectable={false}` in the lab. */
export const Disabled: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Disabled (from components/TreeView/TreeView.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>Today</p>
      <div className='w-320'>
        <DS.TreeView selectable>
          <DS.TreeViewItem id='components' defaultOpen>
            <Folder />
            Components
            <DS.TreeViewItem id='button'>
              <FileText />
              Button.tsx
            </DS.TreeViewItem>
            <DS.TreeViewItem id='input' disabled>
              <FileText />
              Input.tsx (disabled)
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem disabled>
            <Folder />
            Utils (disabled)
            <DS.TreeViewItem>
              <FileText />
              cn.ts
            </DS.TreeViewItem>
          </DS.TreeViewItem>
          <DS.TreeViewItem id='index'>
            <FileText />
            index.ts
          </DS.TreeViewItem>
        </DS.TreeView>
      </div>
    </div>
  </DS.VStack>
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
  // DS: WithHeaderAndSearch (from components/TreeView/TreeView.stories.tsx)
  const [dsQuery, setDsQuery] = useState('');
  const dsQ = dsQuery.trim().toLowerCase();
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(['src', 'components']));
  const isOpen = (id: string) => (dsQ ? true : openIds.has(id));
  const toggle = (id: string, v: boolean) =>
    setOpenIds(prev => {
      const next = new Set(prev);
      if (v) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  const setAll = (open: boolean) => setOpenIds(open ? new Set(BRANCH_IDS) : new Set());
  const dsRenderNode = (node: SearchNode): ReactNode => {
    const selfMatch = !dsQ || node.label.toLowerCase().includes(dsQ);
    const icon = node.type === 'folder' ? <Folder /> : <FileText />;

    if (node.children) {
      const kids = node.children.map(dsRenderNode).filter(Boolean);
      if (dsQ && !selfMatch && kids.length === 0) {
        return null;
      }
      return (
        <DS.TreeViewItem
          key={node.id}
          open={isOpen(node.id)}
          onOpenChange={v => toggle(node.id, v)}
        >
          {icon}
          {node.label}
          {kids}
        </DS.TreeViewItem>
      );
    }

    if (!selfMatch) {
      return null;
    }
    return (
      <DS.TreeViewItem key={node.id}>
        {icon}
        {node.label}
      </DS.TreeViewItem>
    );
  };
  const nodes = TREE_DATA.map(dsRenderNode).filter(Boolean);
  const handleDsAll = () => setAll(false);
  const handleDsAll2 = () => setAll(true);

  return (
    <DS.VStack gap={32}>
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
        <div className='w-320'>
          <DS.TreeView data-testid='tree-view'>
            {/* Header — expand/collapse buttons grouped tightly, close set apart */}
            <div className='flex items-center gap-8 px-8 pt-8 pb-4'>
              <DS.Text size='xs' weight='medium' color='secondary' grow truncate>
                Header
              </DS.Text>
              <div className='flex shrink-0 items-center gap-8'>
                <div className='flex items-center gap-2'>
                  <DS.Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Collapse all'
                    onClick={handleDsAll}
                  >
                    <ChevronsDownUp size='sm' />
                  </DS.Button>
                  <DS.Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Expand all'
                    onClick={handleDsAll2}
                  >
                    <ChevronsUpDown size='sm' />
                  </DS.Button>
                </div>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close panel'>
                  <PanelRightClose size='sm' />
                </DS.Button>
              </div>
            </div>
            {/* Search — full width, aligned with the items' selection highlight */}
            <div className='pb-4'>
              <div className='relative'>
                <Search
                  size='md'
                  className='pointer-events-none absolute top-1/2 left-12 -translate-y-1/2 text-text-secondary'
                />
                <DS.Input
                  placeholder='Search'
                  value={dsQuery}
                  onChange={e => setDsQuery(e.target.value)}
                  className='pl-40'
                />
              </div>
            </div>
            {nodes}
          </DS.TreeView>
        </div>
      </div>
    </DS.VStack>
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

// UI SDK's virtual tree data: 100 folders of 100 files.
const folders: TreeItemData[] = Array.from({ length: 100 }, (_, i) => ({
  value: `folder-${i + 1}`,
  label: `Folder ${i + 1}`,
  children: Array.from({ length: 100 }, (_, j) => ({
    value: `file-${i + 1}-${j + 1}`,
    label: `File ${i + 1}.${j + 1}`,
  })),
}));

/**
 * Flat mode with `virtual`: the TreeView is the scroller (give it a max height) and renders only the
 * visible rows in view. UI SDK's keymap, not today's (R87): one tab stop, Up / Down / Home / End,
 * Right / Left, `*` and typeahead over the visible rows; no page keys. No DS oracle.
 */
export const Virtualized: Story = () => (
  <div className='w-320'>
    <TreeView
      data-testid='tree-view'
      aria-label='Files'
      items={folders}
      defaultExpanded={['folder-1']}
      virtual
      className='max-h-320'
    />
  </div>
);

const PAGE_SIZE = 50;
// 1 000 folders of 10 files, for a fake server: 50 folders a page, 400 ms each.
const manyFolders: TreeItemData[] = Array.from({ length: 1000 }, (_, i) => ({
  value: `folder-${i + 1}`,
  label: `Folder ${i + 1}`,
  children: Array.from({ length: 10 }, (_, j) => ({
    value: `file-${i + 1}-${j + 1}`,
    label: `File ${i + 1}.${j + 1}`,
  })),
}));
const fetchFolders: AsyncOptionsLoad<TreeItemData> = (_query, { signal, page }) =>
  new Promise(resolve => {
    const timer = setTimeout(() => {
      const start = page * PAGE_SIZE;
      resolve({
        items: manyFolders.slice(start, start + PAGE_SIZE),
        hasMore: start + PAGE_SIZE < manyFolders.length,
      });
    }, 400);
    signal.addEventListener('abort', () => clearTimeout(timer));
  });

/**
 * Paged root rows (UI SDK's `onLoadMore` and `status` on Select, here on the flat TreeView; no DS
 * oracle): 1 000 folders arrive 50 at a time. Focus on the last row (a key) or a scroll within
 * 40 px of the end asks for the next page once; while it loads, three outline rows follow it.
 */
export const InfiniteScroll: Story = () => {
  const pages = useAsyncOptions(fetchFolders, { immediate: true });

  return (
    <div className='w-320'>
      <TreeView
        data-testid='tree-view'
        aria-label='Folders'
        items={pages.items}
        virtual
        status={pages.status}
        onLoadMore={pages.loadMore}
        className='max-h-320'
      />
    </div>
  );
};

const FINDABLE = { findable: true };
const ALL_FOLDERS = folders.map(folder => folder.value);

/**
 * `virtual={{ findable: true }}` on the flat TreeView: 100 folders, all open, 10 100 rows. Ctrl/Cmd+F
 * finds `File 75.5` though only the rows in view render; in Chromium the match scrolls its row to
 * the middle. Collapsed children are not rows, so find skips them. No DS oracle.
 */
export const FindInPage: Story = () => (
  <div className='w-320'>
    <TreeView
      data-testid='tree-view'
      aria-label='Files'
      items={folders}
      defaultExpanded={ALL_FOLDERS}
      virtual={FINDABLE}
      className='max-h-320'
    />
  </div>
);
