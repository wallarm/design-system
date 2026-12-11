import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createTreeCollection,
  definePrimitive,
  pathItems,
  slotProps,
  treeFromPaths,
  visibleTreeRows,
} from '@wallarm-org/behaviors';
import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxRoot,
  ComboboxTrigger,
  createParts,
  TreeItem,
  TreeRoot,
  TreeRow,
  TreeToggle,
} from '@wallarm-org/behaviors/react';
import { ChevronDown, FileText, Folder, SquareMinus, SquarePlus } from '../../../../icons';
import {
  cn,
  fieldLabelClasses,
  focusRingClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  treeRowRecipe,
} from '../../../../recipes';

// The examples of the "createTreeCollection" page, as the page writes them: a file tree built from
// paths and rendered as flat rows, an outline primitive that reads its levels from a collection,
// and the same files searched as one list with `pathItems`.

const PATHS = [
  'src/index.ts',
  'src/components/Button.tsx',
  'src/components/TreeView.tsx',
  'src/lib/paths.ts',
  'src/lib/format.ts',
  'docs/',
  'package.json',
  'README.md',
];

const FILES = treeFromPaths(PATHS);

// An outline whose structure comes from `createTreeCollection`: each row reads its level and its
// place among its siblings from the collection, and only the rows of open branches render.

const OUTLINE = createTreeCollection([
  { key: 'Getting started', parent: null },
  { key: 'Install', parent: 'Getting started' },
  { key: 'First page', parent: 'Getting started' },
  { key: 'Guides', parent: null },
  { key: 'Routing', parent: 'Guides' },
  { key: 'Links', parent: 'Routing' },
  { key: 'Changelog', parent: null, branch: true },
]);

interface OutlineOptions {
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

interface OutlineState {
  /** The open branches. */
  expanded: string[];
  /** The row that holds the tab stop. */
  stop: string | null;
}

const outline = definePrimitive({
  name: 'outline',
  state: (options: OutlineOptions): OutlineState => ({
    expanded: options.expanded ?? options.defaultExpanded ?? [],
    stop: null,
  }),
  controlled: ['expanded'],
  options: { expanded: 'list' },
  api: ctx => {
    const tree = OUTLINE;
    const roving = createRovingFocus(ctx, { key: 'stop', orientation: () => 'vertical' });
    const change = createChange(ctx);
    // Opens or closes a branch. False when `key` is a leaf or already is that way.
    const setOpen = (key: string, open: boolean, event: Event | undefined) => {
      const { expanded } = ctx.store.get();
      if (!tree.isBranch(key) || expanded.includes(key) === open) return false;
      const next = open ? [...expanded, key] : expanded.filter(k => k !== key);
      const reason = event instanceof KeyboardEvent ? 'list-navigation' : 'trigger-press';
      change('expanded', next, { reason, event });
      return true;
    };
    return { tree, roving, setOpen };
  },
  slots: {
    root: { role: 'tree' },
    item: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, key }) => {
        const value = String(key);
        const { index, size } = api.tree.position(value);
        return {
          'aria-level': api.tree.level(value),
          'aria-posinset': index,
          'aria-setsize': size,
          'aria-expanded': api.tree.isBranch(value) ? state.expanded.includes(value) : undefined,
          tabIndex: api.roving.tabIndex(state.stop, value),
        };
      },
      press: (ctx, event) => {
        const key = String(ctx.key);
        ctx.api.setOpen(key, !ctx.store.get().expanded.includes(key), event);
      },
      on: {
        keydown: (event, ctx) => {
          const key = String(ctx.key);
          const { tree, roving, setOpen } = ctx.api;
          // In right-to-left text, Left opens and Right closes.
          const rtl = getComputedStyle(ctx.el).direction === 'rtl';
          if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
            event.preventDefault();
            const child = tree.children(key)[0];
            if (!setOpen(key, true, event) && child !== undefined) roving.focus(child);
          } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
            event.preventDefault();
            const parent = tree.parent(key);
            if (!setOpen(key, false, event) && parent !== null) roving.focus(parent);
          } else {
            roving.keydown(event);
          }
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const Outline = createParts(outline, { root: 'div', item: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Trees/createTreeCollection',
  component: TreeRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof TreeRoot>;

export default meta;

// The DS TreeView look, as the Tree primitive's stories draw it: `treeRowRecipe` for the row, the
// DS TreeView's own text, toggle and focus classes, and a start padding of 16px per level.
const layout = 'flex flex-wrap items-start gap-24';
const tree = 'flex w-280 flex-col';
const item =
  'outline-none [&:focus-visible>[data-slot=tree-view-row]]:ring-3 [&:focus-visible>[data-slot=tree-view-row]]:ring-focus-primary';
const rowLook =
  'min-h-28 text-xs text-text-primary [&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary';
const indent = ['ps-8', 'ps-24', 'ps-40', 'ps-56'];
/** A row of tree data at `level`, counted from 1 as `TreeRow.level` counts. */
const row = (level: number) => cn(treeRowRecipe({ interactive: true }), rowLook, indent[level - 1]);
const toggle = 'flex shrink-0 cursor-pointer items-center justify-center text-text-secondary';
const plus = 'group-data-[state=open]/row:hidden';
const minus = 'group-data-[state=closed]/row:hidden';
const spacer = <span aria-hidden className='size-12 shrink-0' />;
const source =
  'm-0 rounded-8 border border-border-primary-light bg-bg-surface-2 p-12 font-mono text-xs text-text-secondary';

/** Click lib, or focus it and press Right Arrow: paths.ts and format.ts show below it. Down Arrow moves through the rows that show, and Left Arrow closes a folder or moves to its parent. docs is an empty folder, from the path `docs/`. */
export const Explorer: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>(['src', 'src/components']);
  return (
    <div data-testid='tree-explorer' className={layout}>
      <TreeRoot
        aria-label='Files'
        items={FILES}
        expanded={expanded}
        onExpandedChange={setExpanded}
        className={tree}
      >
        {visibleTreeRows(FILES, expanded).map(({ item: file, level }) => (
          <TreeItem key={file.value} value={file.value} className={item}>
            <TreeRow className={row(level)}>
              {file.children ? (
                <TreeToggle className={toggle}>
                  <SquarePlus size='xs' className={plus} />
                  <SquareMinus size='xs' className={minus} />
                </TreeToggle>
              ) : (
                spacer
              )}
              {file.children ? <Folder /> : <FileText />}
              {file.label}
            </TreeRow>
          </TreeItem>
        ))}
      </TreeRoot>
      <pre className={source}>{PATHS.join('\n')}</pre>
    </div>
  );
};

const outlineRow = cn(treeRowRecipe({ interactive: true }), rowLook, 'gap-8', focusRingClasses);
const place = 'ms-auto text-text-secondary';

/** Each row shows the level and place the collection gives it. Click Guides: Routing opens at level 2, 1 of 1. Click Routing for Links at level 3. Changelog is a branch with no children yet. Up and Down Arrow move between the rows. Right Arrow opens a branch, then moves to its first child; Left Arrow closes it, then moves to its parent. */
export const Levels: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>(['Getting started']);
  return (
    <Outline.Root
      data-testid='tree-outline'
      aria-label='Docs'
      expanded={expanded}
      onExpandedChange={setExpanded}
      className={tree}
    >
      {OUTLINE.visible(expanded).map(key => (
        <Outline.Item
          key={key}
          value={key}
          className={cn(outlineRow, indent[OUTLINE.level(key) - 1])}
        >
          {OUTLINE.isBranch(key) ? <Folder /> : <FileText />}
          {key}
          <span className={place}>
            level {OUTLINE.level(key)} · {OUTLINE.position(key).index} of{' '}
            {OUTLINE.position(key).size}
          </span>
        </Outline.Item>
      ))}
    </Outline.Root>
  );
};

// The DS Select look, as the Combobox primitive's stories draw it.
const FILE_ITEMS = pathItems(FILES, { separator: '/' });
const search = 'flex w-280 flex-col gap-4';
const field = 'relative';
const input = cn(inputRecipe({ error: false, size: 'default' }), 'pe-36');
const trigger =
  'absolute end-12 top-1/2 inline-flex -translate-y-1/2 cursor-pointer text-icon-secondary [&_svg]:icon-md [&_svg]:transition-transform data-[state=open]:[&_svg]:rotate-180';
const panel = cn(menuPanelClasses, 'w-280 max-h-240');
const list = 'flex flex-col gap-1';
const option = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'flex-col items-start gap-0 data-selected:bg-states-primary-active [&[hidden]]:hidden',
);
const path = 'text-xs text-text-secondary';
const empty = 'px-8 py-6 text-sm text-text-secondary not-data-empty:hidden';

/** The same paths as one list of files. Type "lib": paths.ts and format.ts show, found through their folder. Type "tree": TreeView.tsx shows. Each file shows its path under its name. */
export const SearchFiles: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='tree-search' items={FILE_ITEMS} filter='fuzzy' className={search}>
    <ComboboxLabel className={fieldLabelClasses}>File</ComboboxLabel>
    <div className={field}>
      <ComboboxInput placeholder='Search files…' className={input} />
      <ComboboxTrigger aria-label='Show files' className={trigger}>
        <ChevronDown />
      </ComboboxTrigger>
    </div>
    <ComboboxContent className={panel}>
      <ComboboxList className={list}>
        {FILE_ITEMS.map(file => (
          <ComboboxItem
            key={file.value}
            value={file.value}
            label={file.label}
            keywords={file.keywords}
            className={option}
          >
            <span>{file.label}</span>
            <span className={path}>{file.keywords?.[0]}</span>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className={empty}>No files</ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);
