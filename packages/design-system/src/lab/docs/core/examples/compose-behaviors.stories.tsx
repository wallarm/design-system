import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createChange,
  createListbox,
  createRovingFocus,
  createSelection,
  definePrimitive,
  type Layer,
  type LayerDismissReason,
  type ListboxBehavior,
  pushLayer,
  type SelectionReason,
  slotProps,
  whenExitEnds,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { Check } from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../../recipes';

// The primitives of the "Compose behaviors" page, as the page writes them: a tag list with
// selection only, the same list with roving focus and typeahead, the tag picker that puts it in a
// popup, and the filtered list on `createListbox`.

// Step 1: selection only. Each option is a button with its own tab stop.

interface TagListOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails<SelectionReason>) => void;
}

interface TagListState {
  value: string[];
}

const tagListSelection = definePrimitive({
  name: 'tag-list',
  state: (options: TagListOptions): TagListState => ({
    value: options.value ?? options.defaultValue ?? [],
  }),
  controlled: ['value'],
  options: { value: 'list' },
  api: ctx => ({
    selection: createSelection(ctx, { key: 'value', mode: () => 'multiple' }),
  }),
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-multiselectable': true }) },
    option: {
      role: 'option',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        'aria-selected': view.api.selection.isSelected(String(view.key)),
      }),
      press: (ctx, event) => ctx.api.selection.press(String(ctx.key), event),
    },
  },
});

// Step 2: the same list with one tab stop. `stop` is roving focus's state field.

interface RovingTagListState {
  value: string[];
  stop: string | null;
}

const tagList = definePrimitive({
  name: 'tag-list',
  state: (options: TagListOptions): RovingTagListState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
  }),
  controlled: ['value'],
  options: { value: 'list' },
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => state.value[0] ?? null,
      typeahead: () => true,
    }),
    selection: createSelection(ctx, { key: 'value', mode: () => 'multiple' }),
  }),
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-multiselectable': true }) },
    option: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-selected': view.api.selection.isSelected(String(view.key)),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: (ctx, event) => ctx.api.selection.press(String(ctx.key), event),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

// A variation of step 2: Shift with a click or an arrow selects a range. `order` gives the
// selection the keys in list order, and the press passes the modifier.

const rangeTagList = definePrimitive({
  name: 'tag-list',
  state: (options: TagListOptions): RovingTagListState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
  }),
  controlled: ['value'],
  options: { value: 'list' },
  api: ctx => {
    const roving = createRovingFocus(ctx, { key: 'stop', typeahead: () => true });
    return {
      roving,
      selection: createSelection(ctx, {
        key: 'value',
        mode: () => 'multiple',
        order: () => roving.keys(),
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-multiselectable': true }) },
    option: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-selected': view.api.selection.isSelected(String(view.key)),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: (ctx, event) => {
        const modifiers = event as Partial<MouseEvent> | undefined;
        ctx.api.selection.press(String(ctx.key), event, { shift: Boolean(modifiers?.shiftKey) });
      },
      on: {
        keydown: (event, ctx) => {
          const from = String(ctx.key);
          const moved = ctx.api.roving.keydown(event);
          if (moved !== undefined && event.shiftKey)
            ctx.api.selection.press(moved, event, { shift: true, from });
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

// Step 3: the tag picker. A trigger opens the list in a layer, and it stays mounted until its
// exit animation ends.

type TagPickerOpenReason = 'trigger-press' | LayerDismissReason;

interface TagPickerOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<TagPickerOpenReason>) => void;
}

interface TagPickerState {
  value: string[];
  open: boolean;
  /** In the page: while open, and after a close until the exit animation ends. */
  mounted: boolean;
  stop: string | null;
}

const tagPicker = definePrimitive({
  name: 'tag-picker',
  state: (options: TagPickerOptions): TagPickerState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { value: options.value ?? options.defaultValue ?? [], open, mounted: open, stop: null };
  },
  controlled: ['value', 'open'],
  options: { value: 'list', open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    let trigger: HTMLElement | null = null;
    let exiting: (() => void) | undefined;
    const setOpen = (open: boolean, reason: TagPickerOpenReason, event?: Event) =>
      change('open', open, { reason, event });
    // An open shows the list at once; a close keeps it until `whenExitEnds` (in `exit`).
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, mounted } = ctx.store.get();
        if (open && !mounted) ctx.store.set({ mounted: true });
      }),
    );
    return {
      setOpen,
      roving: createRovingFocus(ctx, {
        key: 'stop',
        preferred: state => state.value[0] ?? null,
        typeahead: () => true,
      }),
      selection: createSelection(ctx, { key: 'value', mode: () => 'multiple' }),
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindContent(el: HTMLElement) {
        let layer: Layer | null = null;
        const sync = () => {
          const { open } = ctx.store.get();
          if (open && !layer) {
            // Reopened during the exit: it stays.
            exiting?.();
            exiting = undefined;
            layer = pushLayer({
              preset: 'popover',
              owner: 'tag-picker',
              element: el,
              inside: () => (trigger ? [trigger] : []),
              onDismiss: (reason, event) => {
                setOpen(false, reason, event);
                if (reason === 'escape-key') trigger?.focus();
              },
            });
          } else if (!open && layer) {
            layer.remove();
            layer = null;
          }
        };
        sync();
        const unsubscribe = ctx.store.subscribe(sync);
        return () => {
          unsubscribe();
          exiting?.();
          exiting = undefined;
          layer?.remove();
        };
      },
      // From the content's `update`, after a render: it shows `data-state="closed"` by now, so the
      // exit animation is the one running.
      exit(el: HTMLElement) {
        if (ctx.store.get().open || exiting) return;
        exiting = whenExitEnds(el, () => ctx.store.set({ mounted: false }));
      },
    };
  },
  agent: {
    actions: {
      setOpen: (api, open: boolean) => api.setOpen(open, 'trigger-press'),
      setValue: (api, value: string[]) => api.selection.set(value),
    },
    closed: true,
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-haspopup': 'listbox',
        'aria-expanded': state.open,
        'aria-controls': state.mounted ? view.id('content') : undefined,
      }),
      press: (ctx, event) => ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    content: {
      role: 'listbox',
      present: state => state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        'aria-multiselectable': true,
        'data-state': state.open ? 'open' : 'closed',
      }),
      bind: (el, ctx) => ctx.api.bindContent(el),
      update: (el, ctx) => ctx.api.exit(el),
    },
    option: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-selected': view.api.selection.isSelected(String(view.key)),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: (ctx, event) => ctx.api.selection.press(String(ctx.key), event),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

// The filtered list: a field that keeps focus over a list `createListbox` filters and highlights.

interface FruitSearchOptions {
  onChosenChange?: (chosen: string | null, details: ChangeDetails) => void;
}

interface FruitSearchState {
  query: string;
  highlighted: string | null;
  chosen: string | null;
}

interface FruitSearchApi {
  search: (query: string) => void;
  choose: (key: string, event?: Event) => void;
  listbox: ListboxBehavior<FruitSearchState>;
}

const fruitSearch = definePrimitive({
  name: 'fruit-search',
  state: (_options: FruitSearchOptions): FruitSearchState => ({
    query: '',
    highlighted: null,
    chosen: null,
  }),
  api: (ctx): FruitSearchApi => {
    const change = createChange(ctx);
    return {
      search: query => ctx.store.set({ query }),
      choose: (key, event) => change('chosen', key, { reason: 'item-press', event }),
      listbox: createListbox(ctx, {
        key: 'highlighted',
        focus: 'virtual',
        query: () => ctx.store.get().query,
        filter: () => 'contains',
      }),
    };
  },
  slots: {
    root: {},
    input: {
      role: 'combobox',
      focus: 'native',
      attrs: (state, { api }) => ({
        'aria-activedescendant': api.listbox.activeId(state),
        'aria-autocomplete': 'list',
      }),
      on: {
        input: (event, { api }) => api.search((event.target as HTMLInputElement).value),
        keydown(event, { api, store }) {
          const { highlighted } = store.get();
          if (event.key === 'Enter' && highlighted !== null) api.choose(highlighted, event);
          else api.listbox.keydown(event);
        },
      },
    },
    list: { role: 'listbox' },
    option: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<{ value: string; label?: string; disabled?: boolean }>({
        value: true,
        label: true,
        disabled: 'boolean',
      }),
      present: (_state, view) => view.api.listbox.shows(view),
      attrs: (state, view) => view.api.listbox.attrs(state, view),
      on: {
        click: (event, { api, key }) => api.choose(key ?? '', event),
        pointermove: (event, { api, key }) => api.listbox.highlight(key ?? null, { event }),
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
    },
  },
});

const TagListSelection = createParts(tagListSelection, { root: 'div', option: 'button' });
const TagList = createParts(tagList, { root: 'div', option: 'div' });
const RangeTagList = createParts(rangeTagList, { root: 'div', option: 'div' });
const TagPicker = createParts(tagPicker, {
  root: 'div',
  trigger: 'button',
  content: 'div',
  option: 'div',
});
const FruitSearch = createParts(fruitSearch, {
  root: 'div',
  input: 'input',
  list: 'div',
  option: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Core/Compose behaviors',
  component: TagList.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof TagList.Root>;

export default meta;

const TAGS = [
  { value: 'backend', label: 'Backend' },
  { value: 'frontend', label: 'Frontend' },
  { value: 'security', label: 'Security' },
  { value: 'infra', label: 'Infrastructure' },
  { value: 'docs', label: 'Docs' },
];

const FRUIT = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Date', 'Fig', 'Grape'];

// The DS Select list in the page: its panel without the shadow of a floating layer. A selected
// row keeps `SelectOption`'s background and shows its check.
const list = cn(menuPanelClasses, 'w-240 shadow-none');
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'justify-between aria-selected:bg-states-primary-active not-aria-selected:[&_svg]:invisible',
);
// The same panel as a popup under its trigger.
const pickerRoot = 'relative inline-flex flex-col items-start';
const panel = cn(menuPanelClasses, 'absolute start-0 top-full mt-4 w-240');
const trigger = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const searchRoot = 'flex w-240 flex-col gap-4';
const field = inputRecipe({ error: false, size: 'default' });
const stack = 'flex flex-col gap-8';
const note = 'text-sm text-text-secondary';

/** Press Tab: each tag is a tab stop of its own. Press Space or click a tag to select it; press it again to clear it. */
export const SelectionOnly: StoryFn<typeof meta> = () => (
  <TagListSelection.Root
    aria-label='Tags'
    defaultValue={['security']}
    className={list}
    data-testid='compose-selection'
  >
    {TAGS.map(tag => (
      <TagListSelection.Option key={tag.value} value={tag.value} className={item}>
        {tag.label}
        <Check />
      </TagListSelection.Option>
    ))}
  </TagListSelection.Root>
);

/** Press Tab: focus lands on Security, the selected tag, and a second Tab leaves the list. Press Up Arrow to move to Frontend, then Space to select it. Type "d" to jump to Docs. */
export const RovingFocus: StoryFn<typeof meta> = () => (
  <TagList.Root
    aria-label='Tags'
    defaultValue={['security']}
    className={list}
    data-testid='compose-roving'
  >
    {TAGS.map(tag => (
      <TagList.Option key={tag.value} value={tag.value} className={item}>
        {tag.label}
        <Check />
      </TagList.Option>
    ))}
  </TagList.Root>
);

/** Click Backend, then Shift-click Infrastructure: the four tags from Backend to Infrastructure are selected. Shift with Up Arrow shrinks the range from where it started. */
export const ShiftRanges: StoryFn<typeof meta> = () => (
  <RangeTagList.Root aria-label='Tags' className={list} data-testid='compose-ranges'>
    {TAGS.map(tag => (
      <RangeTagList.Option key={tag.value} value={tag.value} className={item}>
        {tag.label}
        <Check />
      </RangeTagList.Option>
    ))}
  </RangeTagList.Root>
);

/** Press Tags to open the list, then Tab into it: focus lands on Security, the selected tag. Select with Space. Escape, a click outside or Tags again closes it; the list fades out before it leaves the page. Escape puts focus back on Tags. */
export const TagPickerExample: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['security']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className={stack}>
      <TagPicker.Root
        value={value}
        onValueChange={handleValueChange}
        className={pickerRoot}
        data-testid='compose-tag-picker'
      >
        <TagPicker.Trigger className={trigger}>Tags</TagPicker.Trigger>
        <TagPicker.Content aria-label='Tags' className={panel}>
          {TAGS.map(tag => (
            <TagPicker.Option key={tag.value} value={tag.value} className={item}>
              {tag.label}
              <Check />
            </TagPicker.Option>
          ))}
        </TagPicker.Content>
      </TagPicker.Root>
      <p className={note}>Selected: {value.join(', ') || 'none'}</p>
    </div>
  );
};
TagPickerExample.storyName = 'Tag picker';

/** Type "an": only Banana stays. Clear the field, press Down Arrow twice and Enter: Chosen shows apricot, and focus never leaves the field. */
export const FilteredList: StoryFn<typeof meta> = () => {
  const [chosen, setChosen] = useState<string | null>(null);
  const handleChosenChange = (next: string | null) => setChosen(next);
  return (
    <FruitSearch.Root
      onChosenChange={handleChosenChange}
      className={searchRoot}
      data-testid='compose-filtered-list'
    >
      <FruitSearch.Input aria-label='Fruit' placeholder='Search fruit' className={field} />
      <FruitSearch.List aria-label='Fruit' className={list}>
        {FRUIT.map(fruit => (
          <FruitSearch.Option key={fruit} value={fruit.toLowerCase()} className={item}>
            {fruit}
          </FruitSearch.Option>
        ))}
      </FruitSearch.List>
      <p className={note}>Chosen: {chosen ?? 'none'}</p>
    </FruitSearch.Root>
  );
};
