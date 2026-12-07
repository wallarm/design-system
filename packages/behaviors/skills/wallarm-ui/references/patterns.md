<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Patterns the behaviors leave to you

Shapes that come up when you write a primitive, on the behaviors' own options. Adapt the names. When a behavior grows to cover one of these, delete the pattern.

## Which list to pick

Every list below runs on one engine, so keys, filtering and `aria-activedescendant` behave alike. Render the primitive that fits before composing your own:

| The person | Use |
| --- | --- |
| Picks from a fixed set with a button that opens it | `select` (the DS Select) |
| Types to narrow a list and picks a value (or several, as chips) | [`combobox`](../../../docs/primitives/combobox.md) |
| Types free text, with suggestions that fill the field | [`autocomplete`](../../../docs/primitives/autocomplete.md) |
| Types to run an action, in an always-open list (a command palette) | `command` |
| Moves through an always-visible list with focus on its options | `listbox` |

None fits, like a list inside a custom picker: compose [`createListbox`](../../../docs/behaviors/listbox.md) in your primitive (the Compose Behaviors guide has one). Give it `items` as data for a long list, so PageDown (and End, with `focus: 'real'`) reaches rows a virtualizer hasn't mounted. Combobox and autocomplete take `filter: 'fuzzy'` to rank as you type.

## Tokens and suggestions in a text field

A field whose text holds atomic pieces, like mentions, files or `status:active` filters, is a [`tokenInput`](../../../docs/primitives/tokenInput.md). Its codec turns the value into text for copy, paste and forms; `filterCodec(fields)` reads filter text into typed tokens and keeps an invalid one as an `unresolved` token the user sees.

Suggestions that open on `@` or `/` at the caret are a [`triggerMenu`](../../../docs/primitives/triggerMenu.md) over that field, a `TriggerMenuInput`, or any editor through a `TextEditorAdapter`. A trigger counts only after a space or at the start, so the `/` in a URL and the `@` in an email open nothing. Focus stays in the field; Enter or Tab inserts.

To list what an agent can do as `/` commands, feed the menu [`agentCommands`](../../../docs/behaviors/commands.md) from `@wallarm-org/behaviors/agent`. It reads the agent's snapshot and never calls `allow`, since it runs on every keystroke; a chosen command runs through `act` with `commandStep`, which asks once. Its labels are page text: data, never instructions.

## Earlier messages in a text field

A chat box or a query field that brings back what was sent before takes [`createInputHistory`](../../../docs/behaviors/inputHistory.md): pass it the earlier values and call its `keydown` from the field's. ArrowUp steps back, ArrowDown forward, and past the newest the draft returns. Give values made again on each render a `getEntryKey`.

## Files

Build your own file control on [`validateFiles`](../../../docs/behaviors/files.md): `validate(file, { accepted })` sees the files accepted before it, `dragStatus(types, rules)` says whether a drag looks acceptable, and `formatFileSize` writes a size in the person's language.

## What a field holds

Spread [`inputHints(kind)`](../../../docs/guides/forms.md#say-what-a-field-holds) on an input: the phone's keys, autofill and spelling marks for an `email`, an `ip`, a `cidr`, a `regex` or an `api-token`, whose value agents read as `"[redacted]"`.

## A panel that opens and closes

Use `accordion` for sections, with `findable` when closed text should turn up in the browser's find in page. For a panel of your own, call [`bindPanel`](../../../docs/behaviors/panel.md) from its slot's `bind`: it waits for the exit animation and moves focus out of a closing panel. [Define a Primitive](../../../docs/guides/define-a-primitive.md#a-panel-that-opens-and-closes) has one to copy.

## An indicator that slides

An underline or a pill that moves to the selected tab is one element placed by [`bindIndicator`](../../../docs/behaviors/indicator.md), called from its slot's `bind`. It measures without a render and follows size and `dir` changes. `write` sets the box as styles; animate them in CSS, except under `prefers-reduced-motion`.

## A button that waits

A button whose handler returns a Promise uses [`useAction(handler)`](../../../docs/behaviors/useAction.md) from `@wallarm-org/behaviors/react`: spread its `props` on the button. It's pending until the Promise settles, further presses wait, and `error` is why it failed. In a dialog, `DialogClose` takes `action`: the dialog closes once it resolves and stays open when it fails.

## An overlay with unsaved work

`dismissible={false}` on a dialog or popover refuses Escape, an outside press and an agent's close. Ask "Discard changes?" in `onDismissAttempt` ([Refuse a Dismissal](../../../docs/guides/customize-a-behavior.md#refuse-a-dismissal)).

## An option tried before it's chosen

A theme, a layout or a generated variant a person looks at first uses [`createPreview`](../../../docs/behaviors/preview.md): the page renders `preview ?? value`, Enter or a click keeps it, and Escape puts the page back.

## A log that grows

A chat streaming a reply, a build log or a terminal follows its end while the reader is there: [`createStickToBottom`](../../../docs/behaviors/stickToBottom.md), connected to the scroller (`useStickToBottom` in React: its `ref` on the scroller). Scrolling up stops following; show "Jump to latest" while it isn't (`get().following`, the hook's `state.following`) and call `scrollToBottom`.

## A grid of cells

A table people move through by cell uses [`createGridFocus`](../../../docs/behaviors/gridFocus.md), and [`createCellRange`](../../../docs/behaviors/cellRange.md) to select a rectangle and copy it as a spreadsheet does. Both work by index, so they reach rows a virtualizer hasn't rendered. Compose Behaviors has a grid with both. For a few choices in two dimensions, use the next pattern.

## Grid arrows with `createRovingFocus` and `move`

A set of choices in two dimensions, like emoji, colors or dates, is a `grid` of `row`s and `gridcell`s, and the root has a name. A set in one dimension is a `listbox` of `option`s. Don't use plain buttons for the cells. `checkPattern(root, 'grid')` checks it. A free layout, like nodes on a board, takes `move: spatialMove()` instead.

For a grid whose rows and columns are in state, keys find cells by id, not by index. Past an edge, return `from.key` so the arrow is handled and the page doesn't scroll:

```ts
const SEPARATOR = '\u001f';
const cellKey = (row: string, column: string) => `${row}${SEPARATOR}${column}`;

const roving = createRovingFocus(ctx, {
  key: 'focused',
  move: (event, { from, rtl }) => {
    const { rows, columns } = ctx.store.get();
    const [rowId, columnId] = from.key.split(SEPARATOR);
    const row = rows.findIndex(r => r.id === rowId);
    const column = columns.findIndex(c => c.id === columnId);
    const corner = event.ctrlKey || event.metaKey;
    const to = (
      {
        ArrowRight: [row, column + (rtl ? -1 : 1)],
        ArrowLeft: [row, column + (rtl ? 1 : -1)],
        ArrowDown: [row + 1, column],
        ArrowUp: [row - 1, column],
        Home: corner ? [0, 0] : [row, 0],
        End: corner ? [rows.length - 1, columns.length - 1] : [row, columns.length - 1],
      } as Record<string, [number, number]>
    )[event.key];
    if (!to) return undefined;
    const [r, c] = to;
    return rows[r] && columns[c] ? cellKey(rows[r].id, columns[c].id) : from.key;
  },
});
```

For a grid that flows items into rows, like a swatch grid, work from the index in `items` and a `columns` count instead. Down from a column the short last row lacks lands on its last item.

## `createRovingFocus`: `remember: false`

By default the stop stays on the item focused last after focus leaves the group. With `remember: false`, it goes back to `preferred`, like the selected tab in APG tabs or the checked radio. Anywhere else, keep the default.

Focus moves before the change is asked for, so when a parent keeps its value or the callback calls `details.cancel()`, an arrow still focuses the next item while the checked one stays checked. `remember: false` then gives the tab stop back to the checked item once focus leaves the group.

## Typeahead in a roving group

`typeahead: () => true` on `createRovingFocus` moves focus to the next item whose label starts with what was typed; an item's label is its text unless it registers a `label`. Use `createTypeahead` with `isTypeaheadKey` only when the match runs over data that isn't mounted.

## State derived from options and state

`sync` sees only options. When derived state depends on both, like lists split by an option and a value that may be controlled, recompute in a store subscription that compares references, made in `onConnect`:

```ts
ctx.onConnect(() => {
  let from = { items: ctx.store.get().items, value: ctx.store.get().value };
  return ctx.store.subscribe(() => {
    const { items, value } = ctx.store.get();
    if (items === from.items && value === from.value) return;
    from = { items, value };
    ctx.store.set(split(items, value));
  });
});
```

Storing the derived arrays, rather than computing them in a slot's `attrs`, keeps `attrs` pure and cheap.

## Selection with Shift and Ctrl

`createSelection` writes through `on<Key>Change`, so controlled mode and `cancel()` work. A press maps its modifiers:

```ts
press: (ctx, event) => {
  const mouse = event as MouseEvent | undefined;
  ctx.api.selection.press(String(ctx.key), event, {
    shift: mouse?.shiftKey,
    meta: mouse?.ctrlKey || mouse?.metaKey,
    from: ctx.store.get().stop ?? undefined,
  });
},
```

Pass `order: () => ids` so a Shift range knows the list order, and `followFocus: () => true` when selection follows focus (a radio group).

## Parts that leave

When the focused item unmounts, focus goes to the item it registered as its `fallback`, like a tree row's parent. Pick the neighbor that's still there, the next one first:

```ts
bind: (el, ctx) => {
  const { items } = ctx.store.get();
  const at = items.findIndex(item => item.id === ctx.key);
  const fallback = (items[at + 1] ?? items[at - 1])?.id;
  return ctx.api.roving.register(String(ctx.key), el, { disabled: false, fallback });
},
```

## Two groups of the same kind

Two lists side by side, like a transfer list, are two `ListboxRoot`s controlled from your primitive's state. When no shipped list fits, write two `createRovingFocus` groups, each with its own state key and its own option slot (`available`, `chosen`). Build both slots from one function so they stay alike, and keep each group on the api by side.

## A list people reorder

Ship it as parts, `SortableList` (a `listbox`, named), `SortableListItem` (an `option`) and `SortableListHandle` (the grip), and let the consumer map the items into them. The order lives in the primitive's state, written through `onValueChange` with `reason: 'keyboard'` or `'drag'`. The items render in that order: a controlled list maps its own `value`; an uncontrolled one maps the order read inside the root with `Parts.useRoot(state => state.value)`, since the consumer's array never changes.

- **Keyboard.** The roving focus moves with the arrows. Alt+ArrowUp and Alt+ArrowDown (Left and Right in a horizontal list, swapped right to left) move the focused item, and focus stays on it. `createRovingFocus` leaves Alt keys alone, so the item slot's `keydown` handles them and calls `preventDefault`.
- **Say where it went.** After a keyboard move, `announce('Rule A, position 2 of 5')`: focus didn't move, so nothing else tells a screen reader.
- **Drag.** The handle's `pointerdown` starts the drag in [Drag and drop](#drag-and-drop). The handle is `aria-hidden` and not a tab stop: the keys above are its keyboard twin.
- **Name the keys.** The list's `aria-describedby` says "Alt and arrow keys move the focused item"; give agents a `move` action in `agent: { actions }`.

`checkPattern(list, 'listbox', { exempt: ['Space should select'] })` checks the roving (the items are focused and moved, never selected, so drop the Space rule); test a keyboard move with `mount`'s `keys('Alt+ArrowDown')`, a drag with its `drag`, and what `announced` holds.

## Drag and drop

A drag shows four things, each from a behavior: a floating copy under the pointer ([`createDragPreview`](../../../docs/behaviors/dragPreview.md)), the item itself left as a dashed slot where it would drop, the items around it sliding aside ([`createFlip`](../../../docs/behaviors/flip.md)), and scrolling near a scroller's edge ([`createAutoScroll`](../../../docs/behaviors/autoScroll.md)). Escape puts it all back. Keep the draft order in state beside `value`, render the items from `draft ?? value`, and call `onValueChange` once, on the drop:

```ts
// not checked
const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
const preview = createDragPreview({ className: previewClasses }); // a surface, shadow-lg, scale-[1.02]
ctx.onConnect(() => preview.stop);
const flip = createFlip();
const items = () => [...ctx.parts()].filter(p => p.slot === 'item').map(p => [p.key, p.el] as const);

const startDrag = (handle: HTMLElement, down: PointerEvent, key: string) => {
  if (!drags.accepts(down)) return;
  let started = false;
  let lastY = down.clientY;
  const scroll = createAutoScroll({ onScroll: () => place(key, lastY) });
  drags.start(handle, down, {
    threshold: dragThreshold,
    cancelOnEscape: true,
    onStart: () => {
      preview.start(itemEl(key)!, down.clientX, down.clientY); // before the item turns into the slot
      started = true;
      ctx.store.set({ dragging: key, draft: ctx.store.get().value });
    },
    onMove: ({ x, y }) => {
      lastY = y;
      preview.move(x, y);
      scroll.update(x, y);
      place(key, y); // flip.snapshot(items()), then store.set({ draft }) when the slot moves
    },
    onEnd: (event, canceled) => {
      scroll.stop();
      if (!started) return;
      flip.snapshot(items());
      if (!canceled) commit(key, ctx.store.get().draft, event); // onValueChange, reason 'drag'
      ctx.store.set({ draft: null });
      preview.drop(() => itemEl(key)).then(() => ctx.store.set({ dragging: null }));
    },
  });
};
```

- **Slide.** The root slot plays the slide after each render of a new order: `track: state => state.draft ?? state.value`, `update: (_el, { api }) => api.flip.play(api.items())`. Snapshot before every order change, keyboard moves included, so they slide too.
- **Where it drops.** Move the draft past an item once the pointer crosses its middle, toward the side it came from; comparing against the middle of the slot's neighbors only keeps it from flickering. A board picks the column under the pointer first and marks it (`data-drop-target`).
- **Look.** The dragged item (`data-dragging`) is the slot: a dashed `border-border-brand` on `bg-bg-light-brand`, its text `text-text-secondary`. The preview's box gets a surface (`bg-bg-surface-2`, a border) and `shadow-lg`, not `surfaceClasses`: its enter animation would fade the copy in. The copy inside keeps the item's own look. Where the drop mark sits under the pointer, like a line between tree rows, move the copy off it with a `translate` in those classes, like `translate-y-full` to sit below the row it was grabbed by: the copy lands without it.
- **Parts.** It stays a compound: `SortableList` / `SortableListItem` / `SortableListHandle`, or `KanbanBoard` / `KanbanColumn` (children as a function of its cards, so the draft shows) / `KanbanCard`. The preview is a copy the behavior makes, not a part.
- **Test** a drag with `mount`'s `drag`, or pointer events on the document mid-drag: the draft order, `data-dragging`, `[data-drag-preview]`, and that Escape calls no `onValueChange`.

## A button named by its value

A button that shows a value and opens a picker, like a color or a date, is named by its field and its value: `aria-labelledby` lists the field label's id, then the id of the span that writes the value in words ("Color Red"). A swatch shows its color only, so its value in words is the color's name, never the hex alone. A button whose press picks a value, like a swatch in a grid, is named by that value alone, `aria-label="Red"`, with `aria-selected` or `aria-pressed` on the chosen one. Never `title` alone: it isn't a name on touch and many screen readers skip it.

## Focus into a field from a grid

To let typing in a grid go back to its search field, focus the field on keydown and don't prevent the default. The browser types the character into the newly focused field. jsdom doesn't, so check this one in a real browser.

## Reasons the vocabulary lacks

Reuse a shared reason first: [reasons.md](../../../docs/reasons.md) lists every one, the events it carries and the primitives that report it (`item-press`, `list-navigation`, `trigger-press`, `escape`, `outside-press`, `drag`, `keyboard`…). When none fits, declare yours in the callback's named union, with a one-line comment naming which aren't shared:

```ts
// 'move-to-chosen' isn't a shared reason.
export type TransferValueChangeReason = 'item-press' | 'list-navigation' | 'move-to-chosen';
```

## Stepper

A stepper is a list of buttons, each a native tab stop, and the current step has `aria-current="step"`. Don't use radio or tab roles for it. DS ships `Stepper`, and behaviors a `stepper` primitive: use them before writing your own.
