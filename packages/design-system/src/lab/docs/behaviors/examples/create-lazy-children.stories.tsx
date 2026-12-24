import { useState } from 'react';

import {
  type ChangeDetails,
  createDisclosure,
  createLazyChildren,
  createRovingFocus,
  createTreeNavigation,
  definePrimitive,
  type LoadStatus,
  slotProps,
  type TreeItemData,
  visibleTreeRows,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronRight, FileText, Folder, LoaderCircle, TriangleAlert } from '../../../../icons';
import { cn, focusRingClasses, treeRowRecipe } from '../../../../recipes';

// The example of the "createLazyChildren" page, as the page writes it: a file tree primitive whose
// folders load their children when they open. The primitive keeps each folder's load status; the
// consumer keeps the loaded children and passes the merged tree back as `items`.

interface LazyTreeOptions {
  items: TreeItemData[];
  loadChildren: (key: string, details: { signal: AbortSignal }) => Promise<TreeItemData[]>;
  onLoad?: (key: string, children: TreeItemData[]) => void;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

interface LazyTreeState {
  /** The row that holds the tab stop. */
  stop: string | null;
  /** The open folders. */
  expanded: string[];
  /** Each folder's load, by key. */
  loads: Record<string, LoadStatus>;
}

const lazyTree = definePrimitive({
  name: 'lazyTree',
  state: (options: LazyTreeOptions): LazyTreeState => ({
    stop: null,
    expanded: options.expanded ?? options.defaultExpanded ?? [],
    loads: {},
  }),
  controlled: ['expanded'],
  options: { items: 'value', loadChildren: 'action', onLoad: 'callback', expanded: 'list' },
  api: ctx => {
    const roving = createRovingFocus(ctx, { key: 'stop', typeahead: () => true });
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    const rows = () => visibleTreeRows(ctx.options().items, ctx.store.get().expanded);
    const navigation = createTreeNavigation({ roving, rows, expanded });
    const lazy = createLazyChildren<TreeItemData>({
      load: (key, details) => ctx.options().loadChildren(key, details),
      onChange: (key, status) => {
        ctx.store.set({ loads: { ...ctx.store.get().loads, [key]: status } });
        if (status === 'ready') ctx.options().onLoad?.(key, lazy.children(key) ?? []);
      },
    });
    // Every open folder loads once. Disconnecting aborts the loads still running.
    ctx.onConnect(() => {
      const loadOpen = () => {
        for (const key of ctx.store.get().expanded) lazy.load(key);
      };
      loadOpen();
      const stop = ctx.store.subscribe(loadOpen);
      return () => {
        stop();
        lazy.abort();
      };
    });
    /** Loads a failed folder again; false for any other folder. */
    const retry = (key: string) => lazy.status(key) === 'error' && lazy.retry(key);
    return { roving, expanded, navigation, retry };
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
      attrs: (state, { api, key, props }) => {
        const load = state.loads[String(key)];
        return {
          tabIndex: api.roving.tabIndex(state.stop, String(key)),
          'aria-expanded': props.branch ? state.expanded.includes(String(key)) : undefined,
          'aria-busy': load === 'loading' ? 'true' : undefined,
          'data-loading': load === 'loading' ? '' : undefined,
          'data-error': load === 'error' ? '' : undefined,
        };
      },
      press: (ctx, event) => {
        if (!ctx.props.branch || ctx.api.retry(String(ctx.key))) return;
        ctx.api.expanded.toggle(String(ctx.key), event);
      },
      on: { keydown: (event, ctx) => ctx.api.navigation.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: false,
          fallback: ctx.props.parent ?? undefined,
        }),
    },
  },
});

const LazyTree = createParts(lazyTree, { root: 'div', item: 'div' });

// The server: each folder answers after 800ms. A folder's children that are folders come with
// `children: []`, so they are branches that load too. "archive" fails every other attempt.
const SERVER: Record<string, TreeItemData[]> = {
  src: [
    { value: 'src/components', label: 'components', children: [] },
    { value: 'src/index.ts', label: 'index.ts' },
  ],
  'src/components': [
    { value: 'src/components/Button.tsx', label: 'Button.tsx' },
    { value: 'src/components/TreeView.tsx', label: 'TreeView.tsx' },
  ],
  docs: [{ value: 'docs/intro.md', label: 'intro.md' }],
  archive: [{ value: 'archive/2025.zip', label: '2025.zip' }],
};
const attempts: Record<string, number> = {};

const loadFolder = (key: string, { signal }: { signal: AbortSignal }) =>
  new Promise<TreeItemData[]>((resolve, reject) => {
    const attempt = (attempts[key] ?? 0) + 1;
    attempts[key] = attempt;
    const timer = setTimeout(() => {
      if (key === 'archive' && attempt % 2 === 1) reject(new Error('Offline'));
      else resolve(SERVER[key] ?? []);
    }, 800);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

const ROOTS: TreeItemData[] = [
  { value: 'src', label: 'src', children: [] },
  { value: 'docs', label: 'docs', children: [] },
  { value: 'archive', label: 'archive', children: [] },
  { value: 'README.md', label: 'README.md' },
];

/** `items` with each loaded folder's children in place. */
const withLoaded = (
  items: TreeItemData[],
  loaded: Record<string, TreeItemData[]>,
): TreeItemData[] =>
  items.map(item => {
    const children = item.children && loaded[item.value];
    return children ? { ...item, children: withLoaded(children, loaded) } : item;
  });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Trees/createLazyChildren',
  component: LazyTree.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof LazyTree.Root>;

export default meta;

// The DS TreeView look, as on the createTreeNavigation page.
const tree = 'flex w-280 flex-col';
const rowLook =
  'min-h-28 gap-4 text-xs text-text-primary [&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary';
const indent = ['ps-8', 'ps-24', 'ps-40', 'ps-56'];
const row = (level: number) =>
  cn(treeRowRecipe({ interactive: true }), rowLook, focusRingClasses, indent[level - 1]);
const chevron =
  'transition-transform rtl:-scale-x-100 in-aria-expanded:rotate-90 rtl:in-aria-expanded:-rotate-90';
const loading = 'hidden items-center gap-4 text-text-secondary in-data-loading:flex';
const failed = 'hidden items-center gap-4 text-text-danger in-data-error:flex';

/** Open src: a spinner shows for a moment, then its children appear. Open components inside it: it loads too. Close src and open it again: nothing loads, the children are cached. Open archive: the load fails. Press it again (Enter or a click) to retry, and it loads. */
export const Explorer: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<Record<string, TreeItemData[]>>({});
  const items = withLoaded(ROOTS, loaded);
  const handleLoad = (key: string, children: TreeItemData[]) =>
    setLoaded(current => ({ ...current, [key]: children }));
  return (
    <LazyTree.Root
      data-testid='lazy-children-explorer'
      aria-label='Files'
      items={items}
      loadChildren={loadFolder}
      onLoad={handleLoad}
      expanded={expanded}
      onExpandedChange={setExpanded}
      className={tree}
    >
      {visibleTreeRows(items, expanded).map(({ item: file, parent, level }) => (
        <LazyTree.Item
          key={file.value}
          value={file.value}
          parent={parent}
          branch={file.children !== undefined}
          aria-level={level}
          className={row(level)}
        >
          {file.children ? (
            <ChevronRight className={chevron} />
          ) : (
            <span aria-hidden className='size-12 shrink-0' />
          )}
          {file.children ? <Folder /> : <FileText />}
          {file.label}
          <span className={loading}>
            <LoaderCircle className='icon-xs animate-spin' />
            Loading…
          </span>
          <span className={failed}>
            <TriangleAlert className='icon-xs' />
            Couldn’t load. Press to retry.
          </span>
        </LazyTree.Item>
      ))}
    </LazyTree.Root>
  );
};
