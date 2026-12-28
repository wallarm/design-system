import {
  createRovingFocus,
  createTypeahead,
  definePrimitive,
  isTypeaheadKey,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Trash } from '../../../../icons';
import {
  cn,
  focusRingClasses,
  kbdRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../../recipes';

// The primitives of the "createTypeahead" page, as the page writes them: a list on roving focus
// with its `typeahead` option on, and a file list that keeps focus and calls `createTypeahead`.

interface PickListOptions {
  defaultValue?: string;
}

interface PickListState {
  /** The key of the item that holds the tab stop. */
  stop: string | null;
  /** The picked item. */
  value: string | null;
}

const pickList = definePrimitive({
  name: 'pick-list',
  state: (options: PickListOptions): PickListState => ({
    stop: null,
    value: options.defaultValue ?? null,
  }),
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => state.value,
      // Typed characters move focus to the next item whose label starts with them.
      typeahead: () => true,
    }),
  }),
  slots: {
    root: { role: 'listbox' },
    item: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-selected': state.value === view.key,
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: ctx => ctx.store.set({ value: String(ctx.key) }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
      },
      // No `label`: typeahead reads the item's text with `labelOf`.
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const PickList = createParts(pickList, { root: 'div', item: 'div' });

// A file list: focus stays on the list, and typing moves a highlight named by
// `aria-activedescendant`. The search reads the names from `files`, not from the page.

interface FileListOptions {
  files: string[];
}

interface FileListState {
  highlighted: string | null;
}

const fileList = definePrimitive({
  name: 'file-list',
  options: { files: 'list' },
  state: (_options: FileListOptions): FileListState => ({ highlighted: null }),
  api: ctx => {
    // A second between keys, enough for a name with a space.
    const typeahead = createTypeahead(1000);
    const move = (index: number) => {
      const name = ctx.options().files[index];
      if (name !== undefined) ctx.store.set({ highlighted: name });
    };
    return {
      highlight: (name: string) => ctx.store.set({ highlighted: name }),
      keydown(event: KeyboardEvent) {
        const names = ctx.options().files;
        const current = names.indexOf(ctx.store.get().highlighted ?? '');
        if (event.key === 'Escape') {
          typeahead.reset();
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          move(Math.max(current + (event.key === 'ArrowDown' ? 1 : -1), 0));
        } else if (isTypeaheadKey(event)) {
          event.preventDefault();
          move(typeahead(event.key, names, current));
        }
      },
    };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: (state: FileListState, view) => ({
        tabIndex: 0,
        'aria-activedescendant':
          state.highlighted === null ? undefined : view.id('item', state.highlighted),
      }),
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        id: view.id('item', view.key),
        'aria-selected': state.highlighted === view.key,
      }),
      press: ctx => ctx.api.highlight(String(ctx.key)),
    },
  },
});

const FileList = createParts(fileList, { root: 'div', item: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createTypeahead',
  component: PickList.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof PickList.Root>;

export default meta;

// The DS Select list, in the page: its panel without the shadow of a floating layer, and its rows.
const list = cn(menuPanelClasses, 'max-h-240 w-240 overflow-y-auto shadow-none');
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'aria-selected:bg-states-primary-active',
);
// Focus stays on the list, so the list shows the focus ring. No scroll: `aria-activedescendant`
// doesn't scroll a highlight into view, so every file stays in sight.
const fileListBox = cn(menuPanelClasses, 'w-240 shadow-none', focusRingClasses);
const shortcut = cn(kbdRecipe({ size: 'small' }), 'ms-auto');

const COUNTRIES = [
  'Argentina',
  'Australia',
  'Austria',
  'Brazil',
  'Canada',
  'Chile',
  'China',
  'Denmark',
  'Egypt',
  'France',
  'Germany',
  'New Caledonia',
  'New Zealand',
  'Norway',
  'Spain',
  'Sweden',
  'Switzerland',
];

const FILES = [
  'Budget.xlsx',
  'Invoices',
  'New Folder',
  'New Logo.png',
  'Photos',
  'Plan.pdf',
  'Poster.png',
  'Readme.md',
];

/** Tab into the list, then type CH quickly to jump to Chile. Press S again and again to step through Spain, Sweden and Switzerland. Pause, then type NEW Z for New Zealand: Space joins the query instead of picking. Up and Down move one country at a time; Enter or a click picks one. */
export const Countries: StoryFn<typeof meta> = () => (
  <PickList.Root aria-label='Country' className={list} data-testid='typeahead-countries'>
    {COUNTRIES.map(country => (
      <PickList.Item key={country} value={country} className={item}>
        {country}
      </PickList.Item>
    ))}
  </PickList.Root>
);

/** Click a file, then type NEW L to highlight New Logo.png. Press P again and again to step through Photos, Plan.pdf and Poster.png. Escape clears what you typed, so the next key starts over. */
export const Files: StoryFn<typeof meta> = () => (
  <FileList.Root
    aria-label='Files'
    files={FILES}
    className={fileListBox}
    data-testid='typeahead-files'
  >
    {FILES.map(file => (
      <FileList.Item key={file} value={file} className={item}>
        {file}
      </FileList.Item>
    ))}
  </FileList.Root>
);

/** Click Copy, then press C: focus moves to Cut, and C again goes back to Copy. The shortcuts are `aria-hidden`, so they aren't part of the labels. Press D to reach Delete, which shows only an icon and is found by its `aria-label`. */
export const Commands: StoryFn<typeof meta> = () => (
  <PickList.Root aria-label='Commands' className={list} data-testid='typeahead-commands'>
    <PickList.Item value='copy' className={item}>
      Copy
      <kbd aria-hidden='true' className={shortcut}>
        ⌘C
      </kbd>
    </PickList.Item>
    <PickList.Item value='cut' className={item}>
      Cut
      <kbd aria-hidden='true' className={shortcut}>
        ⌘X
      </kbd>
    </PickList.Item>
    <PickList.Item value='paste' className={item}>
      Paste
      <kbd aria-hidden='true' className={shortcut}>
        ⌘V
      </kbd>
    </PickList.Item>
    <PickList.Item value='delete' aria-label='Delete' className={item}>
      <Trash aria-hidden='true' />
    </PickList.Item>
  </PickList.Root>
);
