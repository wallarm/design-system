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
| Picks a time from a list under a date or time input, focus staying in its segments | [`timeList`](../../../docs/primitives/timeList.md) |

None fits, like a list inside a custom picker: compose [`createListbox`](../../../docs/behaviors/listbox.md) in your primitive (the Compose Behaviors guide has one). Give it `items` as data for a long list, so PageDown (and End, with `focus: 'real'`) reaches rows a virtualizer hasn't mounted. Combobox and autocomplete take `filter: 'fuzzy'` to rank as you type.

## A tree people browse

A file browser, a nav sidebar or a schema tree is the `tree` primitive (`TreeRoot` and its parts), never `role="tree"` by hand. The DS TreeView keys it with a tab stop per pressable row; for an APG tree (one tab stop, arrows, typeahead) pass `navigation="apg"` to nested parts, or `items` for flat mode. Open a file with `onAction(value)`, mark the page shown with `current` (its ancestors open), and load a folder's children on first open with `loadChildren(value, { signal })`: no hand-written `aria-current`, spinners' `aria-busy` or fetch-on-expand.

A command palette over server results keeps filtering yours (Command never filters): page it with `onLoadMore` and `status`, give each item its `index` and the root `count` when only some render, and read the highlight from `onValueChange(value, { index })`.

## A filter menu

A filter on a select (the DS FilterDropdown) needs no value mapping: an «All» row is a node with `clears: true` (picking it clears the value; it reads checked while none is), and a "Selected" section on top repeats picked items as nodes with `alias: 'value'` (they toggle that item). Neither is ever a value, so the form and an agent never see them. With `multiple`, `SelectSelectAll` picks every enabled item of its list; `SelectSeparator` is `role="none"`. `SelectItemIcon` and `SelectValueIcon` carry an item's icon to the trigger. Filtering is yours: pass the text as `query`, so the result count is announced, and render `SelectEmpty` for "Nothing matches". Style the trigger with `filterPillRecipe` and `filterPillTriggerRecipe`.

## Select all over a checklist

A checklist with a "select all" box (permissions, columns to show) is a `CheckboxGroupRoot` with one `CheckboxRoot parent` in it, never a hand-wired `groupChecked`: the parent shows checked, unchecked or indeterminate from the items, checks every enabled one (or unchecks them once all are), and names them in `aria-controls`. `parentCounts='enabled'` counts only enabled items and disables the parent while none is, like the DS Selection. Pass `allValues` to render it right on the server; add `CheckboxGroupInput` for a `required` group.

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

Use [`collapsible`](../../../docs/primitives/collapsible.md) for one section that shows and hides (a step's details, "Show details", a navigation group): `CollapsibleRoot`, `CollapsibleTrigger` and `CollapsiblePanel`, with `keepMounted` to keep it in the page `hidden` and `hiddenUntilFound` for find in page. It writes `data-open` / `data-closed` and `data-starting-style` / `data-ending-style`, not `data-state`: animate the DS grid rows (`grid-rows-[1fr] data-closed:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]`, an inner `min-h-0 overflow-hidden` box). Use `accordion` for sections, with `findable` when closed text should turn up in the browser's find in page. For a panel of your own, call [`bindPanel`](../../../docs/behaviors/panel.md) from its slot's `bind`: it waits for the exit animation and moves focus out of a closing panel. [Define a Primitive](../../../docs/guides/define-a-primitive.md#a-panel-that-opens-and-closes) has one to copy.

## An indicator that slides

For tabs or a segmented control, use the part that ships: `TabsIndicator` inside a [`tabs`](../../../docs/primitives/tabs.md) list, `RadioGroupIndicator` inside a [`radioGroup`](../../../docs/primitives/radioGroup.md) root (add `relative`). Each positions itself inline, writes `--left` / `--top` / `--width` / `--height` that `tabsIndicatorRecipe` and `segmentedControlIndicatorClasses` read, stays `hidden` until measured, and slides only while the selection moves (`data-moving`, `data-activation-direction`). For a list of your own, an underline or a pill is one element placed by [`bindIndicator`](../../../docs/behaviors/indicator.md), called from its slot's `bind`. It measures without a render and follows size and `dir` changes. `write` sets the box as styles; animate them in CSS, except under `prefers-reduced-motion`.

Tab panels and accordion panels leave the page while closed (UI SDK); pass `keepMounted` to keep them hidden (a tab panel's `keepMounted='visited'` keeps it from its first selection on). An accordion item's `onOpenChange` can cancel, its `onOpenChangeComplete` runs after the animation, and `createAccordionController()` gives "Expand all" (`openAll`, `closeAll`).

## A button that waits

A button of your own is [`ButtonRoot`](../../../docs/primitives/button.md) with `buttonBasePartRecipe` and `buttonPartRecipe`: when its `onClick` returns a Promise it's pending (`aria-busy`, focus kept) until it settles, further presses do nothing, and `onActionError` gets why it failed; `pending` shows a wait the app runs itself. It is `type="button"` unless you pass `type="submit"`, and `disabled` with `focusableWhenDisabled` keeps it focusable for a tooltip that says why. For a `<button>` you must render yourself, [`useAction(handler)`](../../../docs/behaviors/useAction.md) gives the same wait: spread its `props` on it. In a dialog, `DialogClose` takes `action`: the dialog closes once it resolves and stays open when it fails.

## A bar, a reading, a history

- How far a task has come (an upload, an import) is [`progress`](../../../docs/primitives/progress.md): `ProgressRoot` with `ProgressLabel`, `ProgressTrack`, `ProgressIndicator` and `ProgressValue`; `progressTrackRecipe` on the track, `progressIndicatorPartRecipe` on the indicator. `value={null}` is indeterminate. `getValueLabel` says "3 of 12 files" to screen readers.
- A reading within bounds that isn't a task (disk, quota, score) is [`meter`](../../../docs/primitives/meter.md), with the same parts and recipes. Never `role="progressbar"` for it.
- Dated events in order (a rule's lifecycle, an audit log) are [`timeline`](../../../docs/primitives/timeline.md): `TimelineRoot` with `TimelineItem`s, `status` for `aria-current="step"`, `TimelineTitle` names an event. `interactive={false}` is a static list, as the DS Timeline; `feed` with `busy` is an activity feed that loads more (pair it with `createLoadMore`).

## An overlay with unsaved work

`dismissible={false}` on a dialog or popover refuses Escape, an outside press and an agent's close. Ask "Discard changes?" in `onDismissAttempt` ([Refuse a Dismissal](../../../docs/guides/customize-a-behavior.md#refuse-a-dismissal)).

## A confirm, a panel beside a field, a named popover

- A "Delete X?" question is `DialogRoot role='alertdialog'`: it is always modal, an outside press never answers it, and focus starts on its first `DialogClose`, so put Cancel first.
- `initialFocus` and `finalFocus` on a dialog or popover take `'none'`, `'content'`, a selector, an element or a function. A hint panel that opens beside a field the person keeps typing in is a popover with `initialFocus='none'`.
- `modal='trap-focus'` keeps Tab in a dialog but leaves the page usable, like an expanded code view. `persistentElements` keeps a chat launcher usable over a modal.
- A `<form method="dialog">` in a dialog or popover closes it with the submit button's `value` as `returnValue`.
- Name a popover with `PopoverTitle` (and `PopoverDescription`), not a hand-written `aria-labelledby`.
- A disabled trigger that needs a tooltip saying why takes `focusableWhenDisabled`.

## An option tried before it's chosen

A theme, a layout or a generated variant a person looks at first uses [`createPreview`](../../../docs/behaviors/preview.md): the page renders `preview ?? value`, Enter or a click keeps it, and Escape puts the page back.

## A log that grows

A chat streaming a reply, a build log or a terminal follows its end while the reader is there: [`createStickToBottom`](../../../docs/behaviors/stickToBottom.md), connected to the scroller (`useStickToBottom` in React: its `ref` on the scroller). Scrolling up stops following; show "Jump to latest" while it isn't (`get().following`, the hook's `state.following`) and call `scrollToBottom`. A log in the DS scrollbar is a `ScrollAreaRoot` with `stickToEnd` (`stickThreshold={70}` as the DS Conversation) and a `ScrollAreaScrollToEnd` button: the same engine, no hook.

## Attachments in a composer

Files a person picks, drops or pastes are a `fileInput`: `FileInputDropzone pasteTarget` takes a screenshot pasted into the message box (a text paste stays text), `details.added` in `onValueChange` is what to upload, and `FileInputList` / `FileInputItem` / `FileInputItemRemove` give the chips one tab stop with Backspace to remove. Don't read the clipboard by hand.

## Press and hold, key sequences

A button held to confirm, push to talk or a touch long press uses [`bindHold`](../../../docs/behaviors/hold.md) (`data-holding`, `--hold-delay` for the fill); a stepper that steps on the press stays `holdToRepeat`. An app-level sequence like "G then D" is one shortcut: `useShortcut('g then d', go)`, not a key listener with a timer.

## Copy, edit in place, fit a row

A copy button uses [`useCopy`](../../../docs/behaviors/useCopy.md) (`createCopy` outside React): `copy(text)` on click, `copied` for the check icon or "Copied" for `resetDelay`, and screen readers hear it. A value edited where it's shown, like a name in a detail panel or a table cell, uses [`useInlineEdit`](../../../docs/behaviors/useInlineEdit.md) (`createInlineEdit` in a primitive): Enter or a double click starts, Enter or leaving saves, Escape reverts, a Promise from `commit` holds the edit, and `submitOn`, `draft` and `tab` fit a textarea, a select or a grid. Tags or path segments that must fit one line use [`bindOverflowFit`](../../../docs/behaviors/overflowFit.md) over a hidden layer with every item: it reports which show, and you render the rest as "+N" (`from: 'middle'` keeps the first and the last).

## A grid of cells

A table people move through by cell uses [`createGridFocus`](../../../docs/behaviors/gridFocus.md), and [`createCellRange`](../../../docs/behaviors/cellRange.md) to select a rectangle and copy it as a spreadsheet does. Both work by index, so they reach rows a virtualizer hasn't rendered. Compose Behaviors has a grid with both. For a few choices in two dimensions, use the next pattern.

A data table keeps TanStack Table for columns, sorting and sizing, and takes its interactions from behaviors: rows the page scrolls are a [`createVirtualizer`](../../../docs/behaviors/virtualizer.md) connected to `document.scrollingElement` with `scrollMargin` reading the body's offset in the page; a previous page is [`createLoadMore`](../../../docs/behaviors/loadMore.md) with `edge: 'start'` bound to `document`, and `virtualizer.prepend()` before the `refresh()` keeps the rows in view still; checkbox Shift-clicks are `createKeySelection`'s `extend` with `toggle: true`; a column's edge is [`bindSizeHandle`](../../../docs/behaviors/sizeHandle.md) writing `setColumnSizing`; the bar of bulk actions is `autoPosition` on a virtual reference (the table's visible bottom edge) and `pushLayer`, whose Escape clears the selection. Row actions stay in the first cell's menu, never in a column of their own.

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
    const moves: Record<string, [number, number]> = {
      ArrowRight: [row, column + (rtl ? -1 : 1)],
      ArrowLeft: [row, column + (rtl ? 1 : -1)],
      ArrowDown: [row + 1, column],
      ArrowUp: [row - 1, column],
      Home: corner ? [0, 0] : [row, 0],
      End: corner ? [rows.length - 1, columns.length - 1] : [row, columns.length - 1],
    };
    const to = moves[event.key];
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

When the focused item unmounts, focus goes to the item it registered as its `fallback`, like a tree row's parent. Pick the neighbor that's still there, the next one first, and keep it current: `update` runs after each commit while the item is bound, and `track: state => state.items` makes it run when the items change even if no attribute did, so the fallback follows items added and removed around it:

```ts
// not checked
const fallbackOf = (items: Item[], key: string) => {
  const at = items.findIndex(item => item.id === key);
  return (items[at + 1] ?? items[at - 1])?.id;
};

bind: (el, ctx) =>
  ctx.api.roving.register(String(ctx.key), el, {
    disabled: false,
    fallback: fallbackOf(ctx.store.get().items, String(ctx.key)),
  }),
update: (_el, ctx) =>
  ctx.api.roving.update(String(ctx.key), {
    disabled: false,
    fallback: fallbackOf(ctx.store.get().items, String(ctx.key)),
  }),
track: state => state.items,
```

## Chips a person removes

A chip that toggles and can also be removed is two sibling buttons in one item, since a button can't hold another: the toggle, then a remove button for the pointer (`aria-label="Remove Urgent"`, `tabIndex={-1}`). The toggle stays the one tab stop; Delete or Backspace on it removes the chip, announced with `aria-keyshortcuts="Delete"`, and focus goes to its `fallback` ([Parts that leave](#parts-that-leave)). An agent removes it through an action that takes its label. Chips that are a text field's tokens are a `tokenInput`.

## Two groups of the same kind

Two lists side by side, like a transfer list, are two multi-select `ListboxRoot`s controlled from your primitive's state. When no shipped list fits, write two `createRovingFocus` groups, each with its own state key and its own option slot (`available`, `chosen`). Build both slots from one function so they stay alike, and keep each group on the api by side.

For a transfer list:

- **The root owns the items.** It takes every option as `items` (`{ value, label }[]`) and the chosen keys as `value`; each side's items are derived from both ([State derived from options and state](#state-derived-from-options-and-state)). Never make the consumer render every option in both panels.
- **A panel renders its side.** It reads its items with `Parts.useRoot(state => state.lists[side])` and takes `children: (items) => ReactNode`, so the consumer writes each option once:

  ```tsx
  // not checked
  <TransferListPanel side='source' aria-label='Available'>
    {items => items.map(item => <TransferListOption key={item.value} value={item.value}>{item.label}</TransferListOption>)}
  </TransferListPanel>
  ```

- **Selection per side**, `selected: { source: string[]; target: string[] }`, each panel's listbox controlled by its own. When `value` changes from a parent, drop the selected keys that changed sides.
- **Moving is a button** (`aria-disabled` while its side has nothing selected): Space and Enter already toggle an option in a multi-select listbox.
- **Agents move by label.** `agent.items` returns the root's `items`; `moveToTarget(api, labels: string[])` resolves the labels through them to keys.

## A list people reorder

Ship it as parts, `SortableList` (a `listbox`, named), `SortableListItem` (an `option`) and `SortableListHandle` (the grip), and let the consumer map the items into them. Don't write the drag or the keys yourself: [`createReorder`](../../../docs/behaviors/reorder.md) does both. Keep the order in state with a draft beside it, and connect `set` to your change:

```ts
// not checked
interface SortableState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null; // start it at null
}

api: ctx => {
  const change = createChange(ctx);
  return {
    roving: createRovingFocus(ctx, { key: 'focused' }),
    reorder: createReorder<SortableState>(ctx, {
      slot: 'item',
      key: 'value',
      draft: 'moving',
      set: (value, details) => change('value', value, details), // reason 'drag', 'move-key' or 'imperative'
    }),
  };
},
```

- **Render the draft.** Map `reorder.order(state)`, read with `Parts.useRoot((state, api) => api.reorder.order(state))` inside the root: it's the draft while an item moves and `value` otherwise. `onValueChange` fires once, on the drop.
- **Wire the item.** `bind` returns the cleanups of `roving.register(key, el, …)` and `reorder.bind(el, ctx)`; `keydown` calls `reorder.keydown(event, key)` first and the roving's only when it returns `false`; `pointerdown` calls `reorder.pointerdown(event, key)`. Give it `touch-action: none`. With a grip, put the `keydown` and `pointerdown` on the handle button instead.
- **Keys.** Space or Enter picks the focused item up, the arrows, Home and End move it, Space or Enter drops it, Escape and Tab put it back. Screen readers hear every step (`label`, `message`, `reorderMessage`).
- **Look.** `aria-selected` and `data-moving` on the picked-up item, `data-dragging` while a pointer drags it. Without `preview`, translate it by `--drag-x` and `--drag-y`; with `preview: true`, the item is a dashed placeholder (`border-border-brand` on `bg-bg-light-brand`) and a copy with `data-drag-preview` rides the pointer and scrolls the list near its edges.
- **Options.** `orientation: () => 'grid'` for wrapping items, `group` to move the selection together, `disabled` for items that stay put. `move(key, index)` and `grab`, `moveTo`, `drop`, `cancel` are the agent's and your buttons' way in.

`checkPattern(list, 'listbox', { exempt: ['Space should select'] })` checks the roving (Space picks up, it doesn't select); test a keyboard move with `mount`'s `keys(' ')`, `keys('ArrowDown')`, a drag with its `drag`, and what `announced` holds.

## Drag and drop

Pick the behavior by what moves, and keep the result in state with a draft beside it: each renders the draft while an item moves and calls your `set` once, on the drop, with the keyboard twin, announcements and Escape built in.

- **A list or a grid in a new order:** [`createReorder`](../../../docs/behaviors/reorder.md), above.
- **Rows of a tree, nested by dragging sideways:** [`createTreeReorder`](../../../docs/behaviors/treeReorder.md). State is a flat `TreeReorderRow[]` (`{ key, depth }` in reading order); render `tree.rows(state)`, bind each row with `tree.bind(el, key)`, set `aria-level` and indent from `--depth`. `indent`, `maxDepth`, `disabled`; `set` gets the new `parent` and `index`.
- **Items between lists, like a board's columns:** [`createTransfer`](../../../docs/behaviors/transfer.md). State is `TransferLists` (keys by list); render `transfer.lists(state)`, bind each list with `bindList(el, list)` and each item with `bindItem(el, key)`. It always drags a copy and scrolls near edges; `accepts` refuses a full list, `order` sets Left and Right.
- **A drag of your own** (a drop onto a target, a resize): follow the pointer with [`bindDrag`](../../../docs/behaviors/drag.md), show a copy with [`bindDragPreview`](../../../docs/behaviors/bindDragPreview.md) made in `onStart` and removed on every exit, scroll with [`createAutoScroll`](../../../docs/behaviors/autoScroll.md) (`update` beside `preview.move`, `stop` beside `preview.remove`, `ignore: () => preview?.el`), and add a keyboard path that makes the same change.

```ts
// not checked
const transfer = createTransfer<BoardState>(ctx, {
  key: 'lists',
  draft: 'moving',
  set: (value, details) => change('lists', value, details), // details: key, from, to, index
  order: () => ['todo', 'doing', 'done'],
  accepts: (key, list) => list !== 'doing' || (ctx.store.get().lists.doing ?? []).length < 3,
  listLabel: list => COLUMNS[list],
});
```

- **Parts.** It stays a compound: `SortableList` / `SortableListItem` / `SortableListHandle`, `KanbanBoard` / `KanbanColumn` / `KanbanCard`, `ReorderTree` / its rows. The copy is something the behavior makes, not a part.
- **Look.** Style the copy from `data-drag-preview` on the item's own classes (it leaves its parents: `in-*` and `group-*` don't reach it, and its box styles are inline, so use `!`). A raised surface: `bg-bg-surface-2`, `shadow-lg`, a `ring-1`.
- **Test** a drag with `mount`'s `drag`, or pointer events on the document mid-drag: the draft, `data-dragging`, `[data-drag-preview]`, and that Escape calls no `onValueChange`.

## A button named by its value

A button that shows a value and opens a picker, like a color or a date, is named by its field and its value: `aria-labelledby` lists the field label's id, then the id of the span that writes the value in words ("Color Red"). A swatch shows its color only, so its value in words is the color's name, never the hex alone. A button whose press picks a value, like a swatch in a grid, is named by that value alone, `aria-label="Red"`, with `aria-selected` or `aria-pressed` on the chosen one. Never `title` alone: it isn't a name on touch and many screen readers skip it.

## Focus into a field from a grid

To let typing in a grid go back to its search field, focus the field on keydown and don't prevent the default. The browser types the character into the newly focused field. jsdom doesn't, so check this one in a real browser.

## Reasons the vocabulary lacks

Reuse a shared reason first: [reasons.md](../../../docs/reasons.md) lists every one, the events it carries and the primitives that report it (`item-press`, `list-navigation`, `trigger-press`, `escape-key`, `outside-press`, `drag`, `imperative`…), UI SDK's words (`ReasonVocabulary`). Arrows, Home, End and typeahead are `list-navigation`, a key that opens is `trigger-press`, and an api or agent call is `imperative`. When none fits, declare yours in the callback's named union, with a one-line comment naming which aren't shared:


```ts
// 'move-to-chosen' isn't a shared reason.
export type TransferValueChangeReason = 'item-press' | 'list-navigation' | 'move-to-chosen';
```

## Stepper

A stepper is a list of buttons, each a native tab stop, and the current step has `aria-current="step"`. Don't use radio or tab roles for it. DS ships `Stepper`, and behaviors a `stepper` primitive: use them before writing your own.
