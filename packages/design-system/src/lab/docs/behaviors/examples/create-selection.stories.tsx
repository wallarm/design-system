import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createRovingFocus,
  createSelection,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { cn, menuItemRecipe, menuPanelClasses } from '../../../../recipes';

// The primitive of the "createSelection" page, as the page writes it: a list of files with one
// tab stop, multiple selection, Shift and Ctrl ranges, select all and files that can't be selected.

interface FileListOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
  /** Files that can't be selected. */
  locked?: string[];
}

interface FileListState {
  /** The selected files. */
  value: string[];
  /** The file with the tab stop. */
  stop: string | null;
}

const fileList = definePrimitive({
  name: 'file-list',
  state: (options: FileListOptions): FileListState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
  }),
  controlled: ['value'],
  options: { value: 'list', locked: 'list' },
  api: ctx => {
    const isLocked = (key: string) => ctx.options().locked?.includes(key) ?? false;
    const roving = createRovingFocus(ctx, { key: 'stop', orientation: () => 'vertical' });
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => 'multiple',
      order: () => roving.keys(),
      disabled: isLocked,
    });
    return { roving, selection, isLocked };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: () => ({ 'aria-multiselectable': true }),
    },
    file: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const locked = view.api.isLocked(key);
        return {
          'aria-selected': state.value.includes(key),
          'aria-disabled': locked || undefined,
          'data-disabled': locked ? '' : undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key),
        };
      },
      press: (ctx, event) => {
        const modifiers = event as MouseEvent | undefined;
        ctx.api.selection.press(String(ctx.key), event, {
          shift: Boolean(modifiers?.shiftKey),
          meta: Boolean(modifiers?.metaKey || modifiers?.ctrlKey),
        });
      },
      on: {
        keydown: (event, ctx) => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
            event.preventDefault();
            ctx.api.selection.selectAll(ctx.api.roving.keys(), event);
            return;
          }
          const from = String(ctx.key);
          const moved = ctx.api.roving.keydown(event);
          if (moved !== undefined && event.shiftKey) {
            ctx.api.selection.press(moved, event, { shift: true, from });
          }
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const FileList = createParts(fileList, { root: 'div', file: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Selection/createSelection',
  component: FileList.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FileList.Root>;

export default meta;

// The DS Select list, in the page: its panel without a floating shadow, and a selected row's
// background. A locked file takes the recipe's disabled look through `data-disabled`.
const list = cn(menuPanelClasses, 'w-240 shadow-none');
const file = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'aria-selected:bg-states-primary-active',
);
const note = 'text-sm text-text-secondary';
const stack = 'flex flex-col gap-8';

const FILES = [
  'budget.xlsx',
  'contract.pdf',
  'invoice-march.pdf',
  'logo.svg',
  'notes.md',
  'photo.png',
  'report.docx',
];
const LOCKED = ['logo.svg'];

/** Click contract.pdf, then Shift+click photo.png: the files between them are selected, all but the locked logo.svg. Shift+click invoice-march.pdf: the range shrinks to contract.pdf and invoice-march.pdf. Click report.docx to add it, then Ctrl+Shift+click (Cmd+Shift+click) photo.png: photo.png joins, and the first two stay. With the keyboard, Space toggles a file, Shift+Up Arrow and Shift+Down Arrow grow a range, and Ctrl+A (Cmd+A) selects every file. */
export const Files: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>([]);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className={stack} data-testid='file-list'>
      <FileList.Root
        aria-label='Files'
        className={list}
        locked={LOCKED}
        value={value}
        onValueChange={handleValueChange}
      >
        {FILES.map(name => (
          <FileList.File key={name} value={name} className={file}>
            {name}
          </FileList.File>
        ))}
      </FileList.Root>
      <p className={note}>
        {value.length} selected{value.length ? `: ${value.join(', ')}` : ''}
      </p>
    </div>
  );
};

// A selection that never grows past three files: the change is canceled, so the store keeps
// the old value.
const handleLimitedChange = (next: string[], details: ChangeDetails) => {
  if (next.length > 3) details.cancel();
};

/** Click budget.xlsx, contract.pdf and invoice-march.pdf. A fourth file isn't added: `onValueChange` cancels any change past three. Click a selected file to remove it, then another one is allowed. */
export const AtMostThree: StoryFn<typeof meta> = () => (
  <FileList.Root
    aria-label='Files to attach'
    className={list}
    onValueChange={handleLimitedChange}
    data-testid='file-list-limited'
  >
    {FILES.map(name => (
      <FileList.File key={name} value={name} className={file}>
        {name}
      </FileList.File>
    ))}
  </FileList.Root>
);
