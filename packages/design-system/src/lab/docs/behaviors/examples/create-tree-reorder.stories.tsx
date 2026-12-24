import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createTreeReorder,
  definePrimitive,
  slotProps,
  subtreeEnd,
  type TreeReorderDraft,
  type TreeReorderReason,
  type TreeReorderRow,
  treeReorderMessage,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  FileText,
  Folder,
  GripVertical,
  Layers,
  Lock,
  Mail,
} from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  treeRowRecipe,
} from '../../../../recipes';

// The trees of the "createTreeReorder" page, ported from UI SDK's tree reorder examples
// (examples/behaviors/react/tree-reorder*.tsx at 64223f12) and built on our exports. Each tree
// renders its rows from `tree.rows(state)`, read with `useRoot` in a component inside the root.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const iconSizes = { ...sizes, iconOnly: true } as const;

// A DS tree row, indented 16px a level from `--depth`. A row picked up with the keyboard, and the
// rows under it, get a brand outline; a dragged row stays as a dashed placeholder while its copy,
// at the end of the page's body, rides the pointer.
const panel = cn(listPanelClasses, 'flex w-[360px] max-w-full flex-col p-8');
const row = cn(
  treeRowRecipe({ interactive: true }),
  focusRingClasses,
  'min-h-32 cursor-grab gap-8 rounded-6 ps-[calc(8px+var(--depth)*16px)] text-sm text-text-primary',
  '[&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary',
  'data-moving:bg-bg-light-brand!',
  'data-dragging:outline-1 data-dragging:-outline-offset-1 data-dragging:outline-border-brand data-dragging:outline-dashed',
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:shadow-lg data-drag-preview:outline-none',
  'data-drag-preview:ring-1 data-drag-preview:ring-border-primary-light',
);
const hint = 'text-xs text-text-secondary tabular-nums';
const end = cn(hint, 'ms-auto');
const heading = 'text-sm font-medium text-text-primary';
const button = cn(buttonBaseRecipe(sizes), buttonRecipe({ variant: 'outline', color: 'neutral' }));
const iconButton = cn(
  buttonBaseRecipe(iconSizes),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);

// ---------------------------------------------------------------------------------------------
// Outline: the handbook at the top of the page.

const SECTIONS: Record<string, { title: string; minutes: number }> = {
  welcome: { title: 'Welcome', minutes: 2 },
  work: { title: 'How we work', minutes: 3 },
  hours: { title: 'Working hours', minutes: 4 },
  meetings: { title: 'Meetings', minutes: 5 },
  planning: { title: 'Weekly planning', minutes: 2 },
  leave: { title: 'Time off', minutes: 1 },
  holidays: { title: 'Holidays', minutes: 3 },
  equipment: { title: 'Equipment', minutes: 6 },
};

// "2.1.1": a row's number from its place among its siblings at every level.
const numbersOf = (rows: TreeReorderRow[]) => {
  const counts: number[] = [];
  return rows.map(entry => {
    counts.length = entry.depth + 1;
    counts[entry.depth] = (counts[entry.depth] ?? 0) + 1;
    return counts.join('.');
  });
};

interface HandbookState {
  rows: TreeReorderRow[];
  focused: string | null;
  moving: TreeReorderDraft | null;
}

const handbook = definePrimitive({
  name: 'handbook',
  state: (): HandbookState => ({
    rows: [
      { key: 'welcome', depth: 0 },
      { key: 'work', depth: 0 },
      { key: 'hours', depth: 1 },
      { key: 'meetings', depth: 1 },
      { key: 'planning', depth: 2 },
      { key: 'leave', depth: 0 },
      { key: 'holidays', depth: 1 },
      { key: 'equipment', depth: 0 },
    ],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      tree: createTreeReorder<HandbookState>(ctx, {
        key: 'rows',
        draft: 'moving',
        set: (value, details) => change('rows', value, details),
        indent: () => 16,
        label: key => SECTIONS[key]?.title,
        preview: true,
      }),
    };
  },
  slots: {
    root: {},
    list: {
      role: 'tree',
      attrs: (_state, view) => ({ 'aria-describedby': view.id('keys') }),
    },
    section: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const depth = view.api.tree.rows(state).find(entry => entry.key === key)?.depth ?? 0;
        return {
          'aria-level': depth + 1,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.tree.moving(state, key) || undefined,
          'data-dragging': view.api.tree.dragging(state, key) || undefined,
          style: { '--depth': String(depth), touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.tree.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.tree.bind(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    keys: { attrs: (_state, view) => ({ id: view.id('keys'), hidden: true }) },
  },
});

const Handbook = createParts(handbook, { root: 'div', list: 'div', section: 'div', keys: 'p' });

function HandbookSections() {
  const rows = Handbook.useRoot((state, api) => api.tree.rows(state)) ?? [];
  const numbers = numbersOf(rows);
  return (
    <>
      {rows.map((entry, at) => (
        <Handbook.Section key={entry.key} value={entry.key} className={row}>
          <GripVertical aria-hidden />
          <span className={cn(hint, 'min-w-32')}>{numbers[at]}</span>
          {SECTIONS[entry.key]?.title}
          <span className={end}>{SECTIONS[entry.key]?.minutes} min</span>
        </Handbook.Section>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Pages: the tree "Use it" builds.

interface PagesOptions {
  defaultRows?: TreeReorderRow[];
  onRowsChange?: (rows: TreeReorderRow[], details: ChangeDetails<TreeReorderReason>) => void;
}

interface PagesState {
  rows: TreeReorderRow[];
  focused: string | null;
  moving: TreeReorderDraft | null;
}

const pages = definePrimitive({
  name: 'pages',
  options: { defaultRows: 'value' },
  state: (options: PagesOptions): PagesState => ({
    rows: options.defaultRows ?? [],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      tree: createTreeReorder<PagesState>(ctx, {
        key: 'rows',
        draft: 'moving',
        set: (value, details) => change('rows', value, details),
        indent: () => 16,
        preview: true,
      }),
    };
  },
  slots: {
    root: { role: 'tree' },
    row: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const depth = view.api.tree.rows(state).find(entry => entry.key === key)?.depth ?? 0;
        return {
          'aria-level': depth + 1,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.tree.moving(state, key) || undefined,
          'data-dragging': view.api.tree.dragging(state, key) || undefined,
          style: { '--depth': String(depth), touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.tree.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.tree.bind(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Pages = createParts(pages, { root: 'div', row: 'div' });

const OUTLINE: TreeReorderRow[] = [
  { key: 'Guides', depth: 0 },
  { key: 'Install', depth: 1 },
  { key: 'Forms', depth: 1 },
  { key: 'Reference', depth: 0 },
  { key: 'Hooks', depth: 1 },
  { key: 'Changelog', depth: 0 },
];

function PageRows() {
  const rows = Pages.useRoot((state, api) => api.tree.rows(state)) ?? [];
  return (
    <>
      {rows.map(entry => (
        <Pages.Row key={entry.key} value={entry.key} className={row}>
          <FileText aria-hidden />
          {entry.key}
        </Pages.Row>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Limits: two levels, a fixed Inbox, and buttons that indent and outdent.

const COUNTS: Record<string, number> = {
  Inbox: 12,
  Work: 4,
  Reports: 2,
  Drafts: 1,
  Personal: 7,
  Travel: 3,
};

interface FoldersState {
  rows: TreeReorderRow[];
  focused: string | null;
  moving: TreeReorderDraft | null;
}

const folders = definePrimitive({
  name: 'folders',
  state: (): FoldersState => ({
    rows: [
      { key: 'Inbox', depth: 0 },
      { key: 'Work', depth: 0 },
      { key: 'Reports', depth: 1 },
      { key: 'Drafts', depth: 1 },
      { key: 'Personal', depth: 0 },
      { key: 'Travel', depth: 1 },
    ],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const tree = createTreeReorder<FoldersState>(ctx, {
      key: 'rows',
      draft: 'moving',
      set: (value, details) => change('rows', value, details),
      indent: () => 16,
      maxDepth: () => 1,
      disabled: key => key === 'Inbox',
      label: key => key,
      message: message =>
        message.type === 'drop'
          ? `${message.label} moved, level ${message.level}.`
          : treeReorderMessage(message),
    });
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      tree,
      shift(key: string, by: number) {
        const { rows } = store.get();
        const index = rows.findIndex(entry => entry.key === key);
        const row = rows[index];
        if (!row) return;
        const after = rows[subtreeEnd(rows, index)]?.key ?? null;
        tree.move(key, after, row.depth + by);
      },
    };
  },
  slots: {
    root: { role: 'tree' },
    row: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const rows = view.api.tree.rows(state);
        const depth = rows.find(entry => entry.key === key)?.depth ?? 0;
        return {
          'aria-level': depth + 1,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.tree.moving(state, key) || undefined,
          'data-dragging': view.api.tree.dragging(state, key) || undefined,
          style: { '--depth': String(depth), touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.tree.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.tree.bind(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    indent: {
      role: 'button',
      focus: { none: 'The folder holds focus; the buttons are for the pointer.' },
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-label': `Indent ${view.key}`,
      }),
      on: { pointerdown: event => event.preventDefault() },
      press: ctx => ctx.api.shift(String(ctx.key), 1),
    },
    outdent: {
      role: 'button',
      focus: { none: 'The folder holds focus; the buttons are for the pointer.' },
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-label': `Outdent ${view.key}`,
      }),
      on: { pointerdown: event => event.preventDefault() },
      press: ctx => ctx.api.shift(String(ctx.key), -1),
    },
  },
});

const Folders = createParts(folders, {
  root: 'div',
  row: 'div',
  indent: 'button',
  outdent: 'button',
});

function FolderRows() {
  const rows = Folders.useRoot((state, api) => api.tree.rows(state)) ?? [];
  return (
    <>
      {rows.map(entry => (
        <Folders.Row key={entry.key} value={entry.key} className={row}>
          {entry.key === 'Inbox' ? <Mail aria-hidden /> : <Folder aria-hidden />}
          {entry.key}
          <span className={end}>{COUNTS[entry.key]}</span>
          {entry.key !== 'Inbox' && (
            <>
              <Folders.Outdent value={entry.key} className={iconButton}>
                <ArrowLeft aria-hidden />
              </Folders.Outdent>
              <Folders.Indent value={entry.key} className={iconButton}>
                <ArrowRight aria-hidden />
              </Folders.Indent>
            </>
          )}
        </Folders.Row>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Sidebar: closed folders hide their rows, and a drop opens the folder it lands in.

const FILES: Record<string, { name: string; files: string[] }> = {
  projects: { name: 'Projects', files: ['roadmap.md'] },
  website: { name: 'Website', files: ['home.md', 'pricing.md', 'about.md'] },
  drafts: { name: 'Drafts', files: ['new-menu.md'] },
  launch: { name: 'Launch', files: ['checklist.md', 'invites.md'] },
  recipes: { name: 'Recipes', files: ['shopping-list.md'] },
  soups: { name: 'Soups', files: ['tomato.md', 'leek-and-potato.md'] },
  baking: { name: 'Baking', files: ['banana-bread.md'] },
  travel: { name: 'Travel', files: ['packing-list.md', 'tickets.md'] },
  archive: { name: 'Archive', files: [] },
};

const hasFolders = (rows: readonly TreeReorderRow[], index: number) =>
  (rows[index + 1]?.depth ?? 0) > (rows[index]?.depth ?? 0);

const parentOf = (rows: readonly TreeReorderRow[], key: string) => {
  const index = rows.findIndex(entry => entry.key === key);
  const depth = rows[index]?.depth ?? 0;
  for (let above = index - 1; above >= 0; above--) {
    const row = rows[above];
    if (row && row.depth < depth) return row.key;
  }
  return null;
};

const pathOf = (rows: readonly TreeReorderRow[], key: string) => {
  const path: string[] = [];
  for (let at = parentOf(rows, key); at; at = parentOf(rows, at)) {
    path.unshift(FILES[at]?.name ?? at);
  }
  return path;
};

// The rows on screen: none inside a closed folder, but the moving row always.
const openRows = (
  rows: readonly TreeReorderRow[],
  expanded: readonly string[],
  moving: string | undefined,
) => {
  let closed = Number.POSITIVE_INFINITY;
  return rows.filter(entry => {
    if (entry.depth <= closed) closed = Number.POSITIVE_INFINITY;
    if (entry.depth > closed) return entry.key === moving;
    if (!expanded.includes(entry.key)) closed = entry.depth;
    return true;
  });
};

interface FileTreeState {
  rows: TreeReorderRow[];
  expanded: string[];
  current: string;
  focused: string | null;
  moving: TreeReorderDraft | null;
}

const fileTree = definePrimitive({
  name: 'file-tree',
  state: (): FileTreeState => ({
    rows: [
      { key: 'projects', depth: 0 },
      { key: 'website', depth: 1 },
      { key: 'drafts', depth: 2 },
      { key: 'launch', depth: 1 },
      { key: 'recipes', depth: 0 },
      { key: 'soups', depth: 1 },
      { key: 'baking', depth: 1 },
      { key: 'travel', depth: 0 },
      { key: 'archive', depth: 0 },
    ],
    expanded: ['projects', 'website'],
    current: 'website',
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'focused' });
    const setExpanded = (key: string, open: boolean) => {
      const expanded = store.get().expanded.filter(other => other !== key);
      store.set({ expanded: open ? [...expanded, key] : expanded });
    };
    const tree = createTreeReorder<FileTreeState>(ctx, {
      key: 'rows',
      draft: 'moving',
      set: (value, details) => {
        if (!change('rows', value, details)) return false;
        if (details.parent) setExpanded(details.parent, true);
        return true;
      },
      indent: () => 16,
      label: key => FILES[key]?.name,
    });
    const open = (key: string) => store.set({ current: key });
    return {
      roving,
      tree,
      open,
      toggle(key: string) {
        setExpanded(key, !store.get().expanded.includes(key));
      },
      keydown(event: KeyboardEvent, key: string) {
        const { rows, expanded, moving } = store.get();
        if (!moving?.keys.length && event.key === 'Enter') {
          event.preventDefault();
          open(key);
          return;
        }
        if (tree.keydown(event, key)) return;
        const index = rows.findIndex(entry => entry.key === key);
        const isOpen = hasFolders(rows, index) && expanded.includes(key);
        const parent = parentOf(rows, key);
        if (event.key === 'ArrowRight' && hasFolders(rows, index)) {
          event.preventDefault();
          if (isOpen) roving.focus(rows[index + 1]?.key ?? key);
          else setExpanded(key, true);
        } else if (event.key === 'ArrowLeft' && (isOpen || parent)) {
          event.preventDefault();
          if (isOpen) setExpanded(key, false);
          else if (parent) roving.focus(parent);
        } else {
          roving.keydown(event);
        }
      },
    };
  },
  slots: {
    root: {},
    tree: {
      role: 'tree',
      attrs: (_state, view) => ({ 'aria-describedby': view.id('keys') }),
    },
    folder: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const rows = view.api.tree.rows(state);
        const index = rows.findIndex(entry => entry.key === key);
        return {
          'aria-level': (rows[index]?.depth ?? 0) + 1,
          'aria-expanded': hasFolders(rows, index) ? state.expanded.includes(key) : undefined,
          'aria-current': state.current === key || undefined,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.tree.moving(state, key) || undefined,
          'data-dragging': view.api.tree.dragging(state, key) || undefined,
          style: {
            '--depth': String(rows[index]?.depth ?? 0),
            touchAction: 'none',
            userSelect: 'none',
          },
        };
      },
      on: {
        click: (_event, ctx) => ctx.api.open(String(ctx.key)),
        keydown: (event, ctx) => ctx.api.keydown(event, String(ctx.key)),
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.tree.bind(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    toggle: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ 'aria-hidden': true }),
      on: {
        pointerdown: event => event.preventDefault(),
        click: (event, ctx) => {
          event.stopPropagation();
          ctx.api.toggle(String(ctx.key));
        },
      },
    },
    pane: { role: 'region' },
    keys: { attrs: (_state, view) => ({ id: view.id('keys'), hidden: true }) },
  },
});

const FileTree = createParts(fileTree, {
  root: 'div',
  tree: 'div',
  folder: 'div',
  toggle: 'span',
  pane: 'div',
  keys: 'p',
});

const chevron = cn(
  'flex size-16 shrink-0 items-center justify-center text-icon-secondary [&_svg]:size-12',
  'transition-transform in-aria-expanded:rotate-90 rtl:-scale-x-100 rtl:in-aria-expanded:-rotate-90',
);
const folderRow = cn(row, 'aria-[current]:bg-states-primary-default-alt');

function FileTreeFolders() {
  const rows =
    FileTree.useRoot((state, api) =>
      openRows(
        api.tree.rows(state),
        state.expanded,
        state.moving?.keys.length ? state.moving.key : undefined,
      ),
    ) ?? [];
  const all = FileTree.useRoot((state, api) => api.tree.rows(state)) ?? [];
  return (
    <>
      {rows.map(entry => {
        const index = all.findIndex(other => other.key === entry.key);
        return (
          <FileTree.Folder key={entry.key} value={entry.key} className={folderRow}>
            {hasFolders(all, index) ? (
              <FileTree.Toggle value={entry.key} className={chevron}>
                <ChevronRight />
              </FileTree.Toggle>
            ) : (
              <span aria-hidden className='size-16 shrink-0' />
            )}
            <Folder aria-hidden />
            {FILES[entry.key]?.name}
            <span className={end}>{FILES[entry.key]?.files.length}</span>
          </FileTree.Folder>
        );
      })}
    </>
  );
}

function FileTreePane() {
  const current = FileTree.useRoot(state => state.current) ?? 'website';
  const path = FileTree.useRoot(state => pathOf(state.rows, state.current).join(' / ')) ?? '';
  const folder = FILES[current];
  if (!folder) return null;
  return (
    <FileTree.Pane aria-label='Open folder' className='flex min-w-0 flex-1 flex-col gap-4 p-8'>
      <span className={hint}>{path || 'All folders'}</span>
      <h3 className={heading}>{folder.name}</h3>
      {folder.files.length ? (
        <ul className='flex flex-col gap-4'>
          {folder.files.map(file => (
            <li key={file} className='flex items-center gap-8 text-sm text-text-primary'>
              <FileText aria-hidden className='icon-xs text-text-secondary' />
              {file}
            </li>
          ))}
        </ul>
      ) : (
        <p className={hint}>No files yet.</p>
      )}
    </FileTree.Pane>
  );
}

// ---------------------------------------------------------------------------------------------
// Layers: Move up and Move down swap a layer with its sibling, and locked layers stay put.

const FRAMES: Record<string, string> = {
  header: 'Header',
  logo: 'Logo',
  menu: 'Menu',
  hero: 'Hero',
  heading: 'Heading',
  signup: 'Sign up',
  gallery: 'Gallery',
  footer: 'Footer',
};

// The row index of `key`'s sibling above (`-1`) or below (`1`), or -1 when it has none there.
const siblingOf = (rows: readonly TreeReorderRow[], key: string, by: -1 | 1) => {
  const index = rows.findIndex(entry => entry.key === key);
  const depth = rows[index]?.depth;
  if (depth === undefined) return -1;
  let at = by < 0 ? index - 1 : subtreeEnd(rows, index);
  while (by < 0 && at >= 0 && (rows[at]?.depth ?? depth) > depth) at--;
  return rows[at]?.depth === depth ? at : -1;
};

interface LayerPanelState {
  rows: TreeReorderRow[];
  locked: string[];
  selected: string;
  focused: string | null;
  moving: TreeReorderDraft | null;
}

const canShift = (state: LayerPanelState, by: -1 | 1) =>
  !state.locked.includes(state.selected) && siblingOf(state.rows, state.selected, by) >= 0;

const layerPanel = definePrimitive({
  name: 'layer-panel',
  state: (): LayerPanelState => ({
    rows: [
      { key: 'header', depth: 0 },
      { key: 'logo', depth: 1 },
      { key: 'menu', depth: 1 },
      { key: 'hero', depth: 0 },
      { key: 'heading', depth: 1 },
      { key: 'signup', depth: 1 },
      { key: 'gallery', depth: 0 },
      { key: 'footer', depth: 0 },
    ],
    locked: ['header'],
    selected: 'signup',
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'focused' });
    const tree = createTreeReorder<LayerPanelState>(ctx, {
      key: 'rows',
      draft: 'moving',
      set: (value, details) => change('rows', value, details),
      indent: () => 16,
      disabled: key => store.get().locked.includes(key),
      label: key => FRAMES[key],
      message: message =>
        message.type === 'drop'
          ? `${message.label} is now ${message.position} of ${message.total} in ${message.parent ?? 'the page'}.`
          : treeReorderMessage(message),
    });
    return {
      roving,
      tree,
      select(key: string) {
        store.set({ selected: key });
      },
      shift(by: -1 | 1) {
        const state = store.get();
        if (!canShift(state, by)) return;
        const { rows, selected } = state;
        const at = siblingOf(rows, selected, by);
        const sibling = rows[at];
        if (!sibling) return;
        tree.move(
          selected,
          by < 0 ? sibling.key : (rows[subtreeEnd(rows, at)]?.key ?? null),
          sibling.depth,
        );
      },
      toggleLock() {
        const { locked, selected } = store.get();
        store.set({
          locked: locked.includes(selected)
            ? locked.filter(key => key !== selected)
            : [...locked, selected],
        });
      },
    };
  },
  slots: {
    root: {},
    up: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'aria-disabled': !canShift(state, -1) }),
      press: ctx => ctx.api.shift(-1),
    },
    down: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'aria-disabled': !canShift(state, 1) }),
      press: ctx => ctx.api.shift(1),
    },
    lock: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'aria-pressed': state.locked.includes(state.selected) }),
      press: ctx => ctx.api.toggleLock(),
    },
    list: {
      role: 'tree',
      attrs: (_state, view) => ({ 'aria-describedby': view.id('keys') }),
    },
    layer: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const depth = view.api.tree.rows(state).find(entry => entry.key === key)?.depth ?? 0;
        return {
          'aria-level': depth + 1,
          'aria-selected': state.selected === key,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.tree.moving(state, key) || undefined,
          'data-dragging': view.api.tree.dragging(state, key) || undefined,
          style: { '--depth': String(depth), touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        focus: (_event, ctx) => ctx.api.select(String(ctx.key)),
        keydown: (event, ctx) => {
          if (ctx.api.tree.keydown(event, String(ctx.key))) return;
          if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
          ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.tree.bind(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    keys: { attrs: (_state, view) => ({ id: view.id('keys'), hidden: true }) },
  },
});

const LayerPanel = createParts(layerPanel, {
  root: 'div',
  up: 'button',
  down: 'button',
  lock: 'button',
  list: 'div',
  layer: 'div',
  keys: 'p',
});

const layerRow = cn(row, 'aria-selected:bg-states-primary-default-alt');
const pressed = 'aria-pressed:overlay aria-pressed:bg-states-primary-active';

function LayerRows() {
  const rows = LayerPanel.useRoot((state, api) => api.tree.rows(state)) ?? [];
  const locked = LayerPanel.useRoot(state => state.locked) ?? [];
  return (
    <>
      {rows.map(entry => (
        <LayerPanel.Layer key={entry.key} value={entry.key} className={layerRow}>
          <Layers aria-hidden />
          {FRAMES[entry.key]}
          {locked.includes(entry.key) && (
            <>
              <Lock aria-hidden className='ms-auto' />
              <span className='sr-only'>Locked</span>
            </>
          )}
        </LayerPanel.Layer>
      ))}
    </>
  );
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createTreeReorder',
  component: Pages.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Pages.Root>;

export default meta;

/** Drag a section up or down, and sideways to change its level. Its subsections come along. With the keyboard, focus a section, press Space, move it with the arrows, then press Space to drop it. Escape puts it back. */
export const Outline: StoryFn<typeof meta> = () => (
  <Handbook.Root
    className='flex w-[360px] max-w-full flex-col gap-8'
    data-testid='tree-reorder-outline'
  >
    <div className='flex items-baseline justify-between'>
      <h3 className={heading}>Team handbook</h3>
      <span className={hint}>Outline</span>
    </div>
    <Handbook.List aria-label='Team handbook outline' className={panel}>
      <HandbookSections />
    </Handbook.List>
    <Handbook.Keys>
      Press Space to pick up a section with everything under it. Up and Down move it, Left and Right
      change its level, Space drops it and Escape puts it back.
    </Handbook.Keys>
  </Handbook.Root>
);

/** Drag a page up or down, and sideways to change its depth. With the keyboard, pick it up with Space, use Up and Down to place it, and Left and Right to change its level. */
export const Basic: StoryFn<typeof meta> = () => (
  <Pages.Root
    aria-label='Pages'
    defaultRows={OUTLINE}
    className={panel}
    data-testid='tree-reorder-pages'
  >
    <PageRows />
  </Pages.Root>
);

/** Use a folder's arrow buttons to indent or outdent it with its contents. The tree allows two levels, and Inbox can't be picked up. */
export const Limits: StoryFn<typeof meta> = () => (
  <Folders.Root aria-label='Folders' className={panel} data-testid='tree-reorder-limits'>
    <FolderRows />
  </Folders.Root>
);

/** Drag a folder up or down, and sideways to put it inside another. The folder it lands in opens. Click a folder to see its files. With the keyboard, Enter opens a folder, Right and Left show and hide what's in it, and Space picks it up. */
export const Sidebar: StoryFn<typeof meta> = () => (
  <FileTree.Root
    className={cn(listPanelClasses, 'flex w-[520px] max-w-full gap-8 p-8')}
    data-testid='tree-reorder-folders'
  >
    <FileTree.Tree aria-label='Folders' className='flex w-[240px] shrink-0 flex-col'>
      <FileTreeFolders />
    </FileTree.Tree>
    <FileTreePane />
    <FileTree.Keys>
      Enter opens a folder, and Right and Left show and hide the folders in it. Space picks up a
      folder with everything in it. Up and Down move it, Left and Right change its level, Space
      drops it and Escape puts it back.
    </FileTree.Keys>
  </FileTree.Root>
);

/** Drag a layer into another group, or select one and use Move up and Move down. Lock a layer to keep it in place. With the keyboard, Space picks up the focused layer and the arrows move it. */
export const LayersPanel: StoryFn<typeof meta> = () => (
  <LayerPanel.Root
    className='flex w-[360px] max-w-full flex-col gap-8'
    data-testid='tree-reorder-layers'
  >
    <div className='flex gap-4'>
      <LayerPanel.Up className={button}>Move up</LayerPanel.Up>
      <LayerPanel.Down className={button}>Move down</LayerPanel.Down>
      <LayerPanel.Lock className={cn(button, pressed)}>Lock</LayerPanel.Lock>
    </div>
    <LayerPanel.List aria-label='Layers' className={panel}>
      <LayerRows />
    </LayerPanel.List>
    <LayerPanel.Keys>
      Space picks up a layer with the layers inside it. Up and Down move it, Left and Right change
      its level, Space drops it and Escape puts it back. A locked layer stays where it is.
    </LayerPanel.Keys>
  </LayerPanel.Root>
);
