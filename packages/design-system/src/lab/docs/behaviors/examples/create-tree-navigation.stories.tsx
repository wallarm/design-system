import { useState } from 'react';

import {
  type ChangeDetails,
  createDisclosure,
  createRovingFocus,
  createTreeNavigation,
  definePrimitive,
  slotProps,
  type TreeItemData,
  treeFromPaths,
  visibleTreeRows,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronRight, FileText, Folder } from '../../../../icons';
import { cn, focusRingClasses, treeRowRecipe } from '../../../../recipes';

// The examples of the "createTreeNavigation" page, as the page writes them: a file tree primitive
// whose rows render flat from `visibleTreeRows`, with roving focus, a disclosure of open folders
// and the tree keyboard on top.

interface FileTreeOptions {
  items: TreeItemData[];
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

interface FileTreeState {
  /** The row that holds the tab stop. */
  stop: string | null;
  /** The open folders. */
  expanded: string[];
}

const fileTree = definePrimitive({
  name: 'fileTree',
  state: (options: FileTreeOptions): FileTreeState => ({
    stop: null,
    expanded: options.expanded ?? options.defaultExpanded ?? [],
  }),
  controlled: ['expanded'],
  options: { items: 'value', expanded: 'list' },
  api: ctx => {
    const roving = createRovingFocus(ctx, { key: 'stop', typeahead: () => true });
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    const rows = () => visibleTreeRows(ctx.options().items, ctx.store.get().expanded);
    const navigation = createTreeNavigation({ roving, rows, expanded });
    return { roving, expanded, navigation };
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
      attrs: (state, { api, key, props }) => ({
        tabIndex: api.roving.tabIndex(state.stop, String(key)),
        'aria-expanded': props.branch ? state.expanded.includes(String(key)) : undefined,
      }),
      press: (ctx, event) => {
        if (ctx.props.branch) ctx.api.expanded.toggle(String(ctx.key), event);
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

const FileTree = createParts(fileTree, { root: 'div', item: 'div' });

const FILES = treeFromPaths([
  'src/index.ts',
  'src/components/Button.tsx',
  'src/components/TreeView.tsx',
  'src/lib/paths.ts',
  'docs/',
  'package.json',
  'README.md',
]);

const meta = {
  title: 'Behaviors/Examples/Behaviors/Trees/createTreeNavigation',
  component: FileTree.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FileTree.Root>;

export default meta;

// The DS TreeView look: `treeRowRecipe` for the row, the DS TreeView's text and icon classes, and a
// start padding of 16px per level.
const tree = 'flex w-280 flex-col';
const rowLook =
  'min-h-28 gap-4 text-xs text-text-primary [&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary';
const indent = ['ps-8', 'ps-24', 'ps-40', 'ps-56'];
/** A row at `level`, counted from 1 as `TreeRow.level` counts. */
const row = (level: number) =>
  cn(treeRowRecipe({ interactive: true }), rowLook, focusRingClasses, indent[level - 1]);
const chevron =
  'transition-transform rtl:-scale-x-100 in-aria-expanded:rotate-90 rtl:in-aria-expanded:-rotate-90';
/** Click a folder to open or close it. Focus src and press Right Arrow: it opens. Right Arrow again moves to components, its first child. Left Arrow on a file moves to its folder, and on an open folder closes it. Press * to open every folder next to the one in focus, or type "r" to jump to README.md. */
export const Explorer: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>([]);
  return (
    <FileTree.Root
      data-testid='tree-navigation-explorer'
      aria-label='Files'
      items={FILES}
      expanded={expanded}
      onExpandedChange={setExpanded}
      className={tree}
    >
      {visibleTreeRows(FILES, expanded).map(({ item: file, parent, level }) => (
        <FileTree.Item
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
        </FileTree.Item>
      ))}
    </FileTree.Root>
  );
};

/** In right to left the arrows swap: focus src and press Left Arrow to open it, then Left Arrow again to move into it. Right Arrow moves back to the folder and closes it. */
export const RightToLeft: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>([]);
  return (
    <div dir='rtl'>
      <FileTree.Root
        data-testid='tree-navigation-rtl'
        aria-label='Files'
        items={FILES}
        expanded={expanded}
        onExpandedChange={setExpanded}
        className={tree}
      >
        {visibleTreeRows(FILES, expanded).map(({ item: file, parent, level }) => (
          <FileTree.Item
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
          </FileTree.Item>
        ))}
      </FileTree.Root>
    </div>
  );
};
