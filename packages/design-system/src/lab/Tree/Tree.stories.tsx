import { type ChangeEvent, type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { AsyncOptionsLoad } from '@wallarm-org/behaviors';
import { useAsyncOptions } from '@wallarm-org/behaviors/react';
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
import { Tree, TreeCheckbox, TreeItem, type TreeItemData } from './index';

const DESCRIPTION = [
  'The lab Tree (behaviors `tree` primitive) above, today’s hand-written `TreeView` story below, in the same state.',
  'Look, clicks, keys and tab stops are today’s. Differences: expansion lives on the tree (`expanded` / `onExpandedChange`, by item `value`); checks come from `TreeCheckbox` with cascading tri-state (`checkStrategy`), and Space on a checkbox checks it (today the row takes that Space, so a branch can’t be checked from the keyboard).',
  'Virtualized (`Virtualized`; lab-only, no DS oracle: TreeView has no flat mode): with `items` the Tree is flat (R87), its rows siblings with UI SDK’s keymap (one tab stop, Up / Down / Home / End, Right / Left, `*`, typeahead; no page keys), and `virtual` renders only the visible rows in view (each measured; estimate 28 px, overscan 4). The tab stop’s row stays rendered while scrolled away (R89). Unlike the nested Tree: no groups, collapsed children unmount, and the Tree itself is the scroller (R91).',
  'Find in page (`FindInPage`; lab-only, UI SDK’s `findable`): in flat mode with `virtual={{ findable: true }}` the browser’s find (Ctrl/Cmd+F) also matches the visible rows out of view (collapsed children are not rows), in Chromium: a match scrolls its row into the middle and marks it `data-found` until the next press or key.',
  'Infinite scroll (`InfiniteScroll`; lab-only, UI SDK’s `onLoadMore` and `status` as on the lab Select, no DS oracle): in flat mode, root rows load 50 at a time as focus reaches the last row by a key or the tree scrolls within 40 px of its end, once per page (again only after an error). While a page loads, three outline rows follow the last row and No results hides; a failed page shows `Couldn’t load` and a Retry, both in FilterCascade’s lazy-level look.',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Tree',
  component: Tree,
  subcomponents: { TreeItem, TreeCheckbox },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Tree>;

export default meta;

type Story = StoryFn<typeof meta>;

// Today's stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <Tree data-testid='tree-view' aria-label='Files' defaultExpanded={['components']}>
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
      <Tree
        data-testid='tree-view'
        aria-label='Files'
        defaultExpanded={['src', 'components', 'treeview']}
      >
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
        <Tree
          data-testid='tree-view'
          aria-label='Endpoints'
          defaultExpanded={['endpoints']}
          checkStrategy='independent'
          checked={checked}
          onCheckedChange={setChecked}
        >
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
        <Tree
          data-testid='tree-view'
          aria-label='Files'
          selectable
          value={selected}
          onValueChange={setSelected}
          defaultExpanded={['components']}
        >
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
      <Tree data-testid='tree-view' aria-label='Endpoints' defaultExpanded={['endpoints']}>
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
      <Tree data-testid='tree-view' aria-label='Files' defaultExpanded={['src']}>
        <TreeItem value='src'>
          <Folder />
          src
          <Badge size='small' color='slate' type='secondary' textVariant='code'>
            3
          </Badge>
          <TreeItem value='index'>
            <FileText />
            index.ts
            <Badge size='small' color='slate' type='secondary' textVariant='code'>
              12
            </Badge>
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
          <Badge size='small' color='slate' type='secondary' textVariant='code'>
            1
          </Badge>
          <TreeItem value='favicon'>
            <FileText />
            favicon.ico
          </TreeItem>
        </TreeItem>
      </Tree>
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
      <Tree data-testid='tree-view' aria-label='Files' selectable defaultExpanded={['components']}>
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
        <TreeItem key={node.id} value={node.id}>
          {icon}
          {node.label}
          {kids}
        </TreeItem>
      );
    }
    if (!selfMatch) return null;
    return (
      <TreeItem key={node.id} value={node.id}>
        {icon}
        {node.label}
      </TreeItem>
    );
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab' className='w-320'>
        <p className={label}>Lab</p>
        <Tree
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
        </Tree>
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
      <Tree
        data-testid='tree-view'
        aria-label='Endpoints'
        defaultExpanded={['api', 'v2']}
        checked={checked}
        onCheckedChange={setChecked}
      >
        <TreeItem value='api'>
          <TreeCheckbox />
          <Folder />
          api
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
          <TreeItem value='v2'>
            <TreeCheckbox />
            <Folder />
            v2
            <TreeItem value='v2-users'>
              <TreeCheckbox />
              <FileText />
              /v2/users
            </TreeItem>
            <TreeItem value='v2-admin' disabled>
              <TreeCheckbox />
              <FileText />
              /v2/admin (disabled)
            </TreeItem>
          </TreeItem>
        </TreeItem>
      </Tree>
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
 * Flat mode with `virtual`: the Tree is the scroller (give it a max height) and renders only the
 * visible rows in view. UI SDK's keymap, not today's (R87): one tab stop, Up / Down / Home / End,
 * Right / Left, `*` and typeahead over the visible rows; no page keys. No DS oracle.
 */
export const Virtualized: Story = () => (
  <div className='w-320'>
    <Tree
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
 * Paged root rows (UI SDK's `onLoadMore` and `status` on Select, here on the flat Tree; no DS
 * oracle): 1 000 folders arrive 50 at a time. Focus on the last row (a key) or a scroll within
 * 40 px of the end asks for the next page once; while it loads, three outline rows follow it.
 */
export const InfiniteScroll: Story = () => {
  const pages = useAsyncOptions(fetchFolders, { immediate: true });

  return (
    <div className='w-320'>
      <Tree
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
 * `virtual={{ findable: true }}` on the flat Tree: 100 folders, all open, 10 100 rows. Ctrl/Cmd+F
 * finds `File 75.5` though only the rows in view render; in Chromium the match scrolls its row to
 * the middle. Collapsed children are not rows, so find skips them. No DS oracle.
 */
export const FindInPage: Story = () => (
  <div className='w-320'>
    <Tree
      data-testid='tree-view'
      aria-label='Files'
      items={folders}
      defaultExpanded={ALL_FOLDERS}
      virtual={FINDABLE}
      className='max-h-320'
    />
  </div>
);
