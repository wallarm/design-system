# Compose Behaviors

A behavior is one job a component does — one tab stop with arrow keys, a selection, an overlay that closes on Escape — written once as a function of the primitive's context. A primitive composes several, and each keeps its rules: you wire them together in `api` and the slots, and never re-implement one.

| Job | Behavior | Wire it in |
| --- | --- | --- |
| One tab stop, arrows, Home/End, typeahead | `createRovingFocus(ctx, { key })` | item `bind` (`register`), `on.keydown`, `attrs` (`tabIndex`) |
| Single or multiple selection with Shift ranges | `createSelection(ctx, { key, mode })` | item `press`, `attrs` (`isSelected`) |
| Open items (accordion, tree) | `createDisclosure(ctx, { key, multiple, collapsible })` | trigger `press` |
| Escape, outside press, nesting, `--layer-index` | `pushLayer({ preset, element, onDismiss })` | content `bind` while open |
| Stay mounted until the exit animation ends | `whenExitEnds(el, done)` | content `bind`, after a close |
| A panel that animates open and shut, and that find in page can open | `bindPanel(el, panel)` | panel `bind`, `hiddenAttrs` in `attrs` ([example](define-a-primitive.md#a-panel-that-opens-and-closes)) |
| Focus kept inside a modal | `trapFocus`, `inertOutside`, `lockScroll` | content `bind` while open |
| Focus back to the trigger on close, and kept in the open content when its focused element goes | `createReturnFocus({ trigger, content })` | `opened()` and `closed()` in the `api`, content `bind` (`bind(layer)`) |
| Positioning next to a trigger | `autoPosition` | positioner `bind`; `'data-floating-content': ''` in the content's `attrs`, so it gets `data-side` |
| A highlight over options, filtered by a query | `createListbox(ctx, { key, query, filter })` | option `bind`, `attrs`, `present`; the focused element's `keydown` |
| One tab stop over rows and columns of cells | `createGridFocus(ctx, { key, rows, cols })` | cell `bind`, `on.keydown`, `attrs` (`tabIndex`) |
| A rectangle of cells, as in a spreadsheet | `createCellRange(ctx, { key, grid, rows, cols })` | the same three, plus `on.pointerdown` (`cellAttrs` in `attrs`) |
| Following a growing log to its end | `createStickToBottom(options)` | `connect(el)` in the scroller's `bind` |
| Drag and drop | `createReorder`, `createTreeReorder`, `createTransfer` | item `bind`, `on.keydown`, `on.pointerdown` |

The [behavior pages](../behaviors/) list every option.

## A Tag Picker

This primitive composes four behaviors: a trigger opens a list (a layer that closes on Escape and outside presses), the list keeps one tab stop (roving focus), its options toggle (multiple selection), and the list stays in the page until its exit animation ends (presence).

```ts title="tagPicker.ts"
import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createSelection,
  type LayerDismissReason,
  definePrimitive,
  type Layer,
  pushLayer,
  slotProps,
  whenExitEnds,
} from '@wallarm-org/behaviors';

export type TagPickerOpenReason = 'trigger-press' | LayerDismissReason;

export interface TagPickerOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<TagPickerOpenReason>) => void;
}

export interface TagPickerState {
  value: string[];
  open: boolean;
  /** In the page: while open, and after a close until the exit animation ends. */
  mounted: boolean;
  stop: string | null;
}

export const tagPicker = definePrimitive({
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
    const setOpen = (open: boolean, reason: TagPickerOpenReason, event?: Event) =>
      change('open', open, { reason, event });
    // An open shows the list at once; a close keeps it until `whenExitEnds` (below).
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, mounted } = ctx.store.get();
        if (open && !mounted) ctx.store.set({ mounted: true });
      }),
    );
    return {
      setOpen,
      roving: createRovingFocus(ctx, { key: 'stop', typeahead: () => true }),
      selection: createSelection(ctx, { key: 'value', mode: () => 'multiple' }),
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindContent(el: HTMLElement) {
        let layer: Layer | null = null;
        let stopExit: (() => void) | undefined;
        const sync = () => {
          const { open } = ctx.store.get();
          if (open && !layer) {
            stopExit?.();
            layer = pushLayer({
              preset: 'popover',
              owner: 'tag-picker',
              element: el,
              inside: () => (trigger ? [trigger] : []),
              onDismiss: (reason, event) => setOpen(false, reason, event),
            });
          } else if (!open && layer) {
            layer.remove();
            layer = null;
            stopExit = whenExitEnds(el, () => ctx.store.set({ mounted: false }));
          }
        };
        sync();
        const unsubscribe = ctx.store.subscribe(sync);
        return () => {
          unsubscribe();
          stopExit?.();
          layer?.remove();
        };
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
```

How the pieces meet:

- **One store.** Every behavior writes its own key: roving focus `stop`, selection `value`, the primitive `open` and `mounted`. `createChange` and `createSelection` both go through `on<Key>Change`, so a parent controls either key and can `cancel()` any change.
- **Layers own dismissal.** `pushLayer` decides whether Escape, an outside press or focus leaving belongs to this layer or to one nested in it — a menu opened from inside the list closes first. The trigger counts as inside, so pressing it toggles instead of dismissing and reopening.
- **Presence.** `mounted` outlives `open`: the content renders while `data-state="closed"` runs its exit animation, and `whenExitEnds` unmounts it after. Under reduced motion or in jsdom nothing animates, and it unmounts at once.
- **Agents.** `closed: true` tells the agent bridge that the value is always one of the options, so it refuses a name that isn't one.

## A Filtered List

`createListbox` is the engine under combobox, autocomplete, command, the trigger menu, menu and select: a highlight that the arrows and PageUp/PageDown move over options, filtered and ranked by a query. With `focus: 'real'` (the default) Home, End and typing a name move it too; with `focus: 'virtual'` those stay with the field, which keeps focus, and `aria-activedescendant` names the highlighted option. Choosing is yours. This primitive is a field over a list of fruit:

```ts title="fruitSearch.ts"
import {
  createChange,
  createListbox,
  definePrimitive,
  type ListboxBehavior,
  slotProps,
} from '@wallarm-org/behaviors';

export interface FruitSearchState {
  query: string;
  highlighted: string | null;
  chosen: string | null;
}

interface FruitSearchApi {
  search: (query: string) => void;
  choose: (key: string, event?: Event) => void;
  listbox: ListboxBehavior<FruitSearchState>;
}

export const fruitSearch = definePrimitive({
  name: 'fruit-search',
  state: (): FruitSearchState => ({ query: '', highlighted: null, chosen: null }),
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
    input: {
      role: 'combobox',
      focus: 'native',
      attrs: (state, { api }) => ({
        'aria-activedescendant': api.listbox.activeId(state),
        'aria-autocomplete': 'list',
      }),
      on: {
        input: (_, { api, el }) => el instanceof HTMLInputElement && api.search(el.value),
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
```

- **Mounted or data.** Options here register as they mount. Pass `items: () => data` instead and the list knows options that aren't mounted, so `listbox.move('last')` reaches the last of 10 000 rows a virtualizer hasn't rendered, and `aria-activedescendant` names it once its row binds.
- **Filtering.** `filter` is `'contains'`, `'startsWith'`, `false` (keep all) or a function of the item and the query; a function that returns a number, like `fuzzyFilter`, also ranks data items best first. A hidden option's `present` is false, so it leaves the page.
- **Reuse first.** For a field with a list, render `combobox` (a chosen value) or `autocomplete` (the text is the value) before composing your own.

## A Grid of Cells

`createGridFocus` moves one tab stop by row and column, and `createCellRange` selects a rectangle around it: Shift with the arrows, a drag, or a press with Shift. Both work by index, so they reach rows a virtualizer hasn't rendered: pass `reveal` to scroll there. This grid copies its range as a spreadsheet does:

```ts title="hitsGrid.ts"
import {
  type CellRange,
  createCellRange,
  createChange,
  createGridFocus,
  definePrimitive,
  type GridCell,
  slotProps,
} from '@wallarm-org/behaviors';

export interface HitsGridOptions {
  rows: string[][];
}
export interface HitsGridState {
  active: GridCell | null;
  range: CellRange | null;
}

export const hitsGrid = definePrimitive({
  name: 'hits-grid',
  options: { rows: 'value' },
  state: (_options: HitsGridOptions): HitsGridState => ({ active: null, range: null }),
  api: ctx => {
    const change = createChange(ctx);
    const size = {
      rows: () => ctx.options().rows.length,
      cols: () => ctx.options().rows[0]?.length ?? 0,
    };
    const grid = createGridFocus<HitsGridState>(ctx, { key: 'active', ...size });
    const range = createCellRange<HitsGridState>(ctx, {
      key: 'range',
      grid,
      ...size,
      set: (next, details) => change('range', next, details),
    });
    const text = () =>
      range.text(ctx.store.get(), ({ row, col }) => ctx.options().rows[row]?.[col] ?? '');
    return { grid, range, text };
  },
  slots: {
    root: {
      role: 'grid',
      attrs: () => ({ 'aria-multiselectable': true }),
      on: {
        copy(event, { api }) {
          event.clipboardData?.setData('text/plain', api.text());
          event.preventDefault();
        },
      },
    },
    row: { role: 'row' },
    cell: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<GridCell & { value: string }>({ value: true, row: 'number', col: 'number' }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.grid.tabIndex(state, props),
        ...api.range.cellAttrs(state, props),
      }),
      on: {
        keydown: (event, { api }) => api.range.keydown(event),
        // Tab lands on a cell before any key moves: make it the active one, so copy reads it.
        focus: (_event, { api, props }) => api.grid.focus(props),
        pointerdown: (event, { api, props }) => api.range.pointerdown(event, props),
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    },
  },
});
```

Give each cell its own `value`, like `"1:2"`: it tells the cells apart. Outline the range with `data-range-edge` (`"top left"`), and turn text selection off so a drag doesn't select text. `textToCells` reads what a spreadsheet pastes.

## Pick a Behavior Before Writing One

Before writing a handler, look for the behavior: `createTreeNavigation` for a tree's keys, `createTypeahead` for type-to-find, `createVirtualizer` for long lists, `createMove` and `createResize` for direct manipulation, `createPreview` for an option shown before it's chosen, `holdToRepeat` for steppers, `announce` for text a screen reader must hear. When the same interaction repeats in several components, write it once in their shape: `create<Thing>(ctx, options)` returning what `api` and the slots need, binding through a slot's `bind` with a cleanup.

## Next

- [Customize a Behavior](customize-a-behavior.md): change one of these behaviors' rules.
- [Build a Component](build-a-component.md): render a primitive, style it, check it.
