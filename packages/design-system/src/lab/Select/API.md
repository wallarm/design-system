# Lab Select — API sketch

Select on the behaviors `select` primitive, styled 1:1 like `components/Select`. No Ark/Zag type or
import; flat named exports only. Items with `children` open nested levels (`SelectLevels`, the look
and behavior of DS `FilterCascade`); `SelectApply` turns on a draft that Apply commits.

## ARIA (the kernel's)

A select-only combobox, as Zag's `select`:

- The trigger is `role="combobox" aria-haspopup="listbox" aria-expanded`, with `aria-controls` while
  the content is mounted, and `aria-invalid` / `aria-required` from the root props.
- The content is `role="listbox"` with `aria-labelledby` (the trigger), `aria-activedescendant` (the
  highlighted option) and `aria-multiselectable` when `multiple`.
- Options are `role="option" aria-selected`, with `aria-disabled` when disabled. A group is
  `role="group"`, labelled by its `SelectGroupLabel` while one is mounted.
- Nested (`SelectLevels`): each open level is `role="group"` with `aria-level` (1 for the top
  one), its options `role="treeitem"`; a branch has `aria-haspopup="menu"`, `aria-expanded` (open
  while it is on the highlighted path) and `aria-controls` (its level). A nested search lists its
  matches as plain `option`s, as flat.
- DOM focus moves into the popup on open: to the search field when there is one, else to the
  listbox (Ark moves it to its List). The APG keeps focus on the combobox, so `checkPattern
  combobox` runs with the `'moved DOM focus'` exemption (ruling R16); `checkPattern listbox` runs
  with none.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Select` | `div` (Ark's root), holding the hidden `<select>` | — | `select` | `{id}` |
| `SelectButton` | the DS `Button` (`button`), in a control `div` | `combobox` | `select-trigger` (control `select-control`) | `{id}--button` |
| `SelectButtonTag` | the DS `Tag` | `combobox` | `tag` (Tag sets its own) | as the DS (none) |
| `SelectButtonTagValue` | text | — | — | — |
| `SelectInput` | a focusable `div` | `combobox` | `select-trigger` | consumer's |
| `SelectClearTrigger` | `button` (`hidden` while there is no value) | — | `select-clear-trigger` | `{id}--clear-trigger` |
| `SelectPositioner` | the content `div` (via `contentProps.ref`), in a portaled positioner | `listbox` | `select-content` (positioner `select-positioner`) | consumer's (`contentProps`) |
| `SelectContent` | the scroll area `div` (every other prop and `ref`, as the DS spreads Ark's on `Select.List`) | `presentation` | `select-list` | `{id}--content` (`--viewport`, `--content`, `--scrollbar`) |
| `SelectGroup` | `div` | `group` | `select-item-group` | `{id}--content--group` |
| `SelectGroupLabel` | `div` | `presentation` | `select-item-group-label` | `{id}--content--group-label` |
| `SelectOption` | `div` | `option` | `select-item` | `{id}--content--option` |
| `SelectOptionText`, `SelectOptionDescription` | `span` | — | `select-item-text` | `…--option-text`, `…--option-description` |
| `SelectOptionIndicator` | `div` > indicator `div` | — | `select-item-indicator` | `…--option-indicator` |
| `SelectSearchInput` | the `<input>` (in the `search-input` group) | — | `input` | `{id}--search-input` (on the group) |
| `SelectLevels` | the row of panels `div` (no `ref`) | — | `select-levels`; panels `select-level-panel`, the level inside `select-level` | `{id}--levels`; panels `{id}--level`, rows `{id}--item` (FilterCascade's); its own `data-testid` scopes them: `{levels}--level`, `{levels}--item`; `header` and `footer` keep `{id}` |
| `SelectLevels` rows | `div` | `treeitem`; a search match is an `option` outside any level (FilterCascade: a `treeitem` in one level, R34) | `select-item`; `select-level-checkbox`, `select-level-chevron`, `select-level-path`, `select-level-description` inside | `{id}--item` |
| `SelectApply`, `SelectCancel` | the DS `Button` (`button`) on the kernel's apply / cancel trigger | — | `button` (the Button's) | `{id}--apply`, `{id}--cancel` |
| `SelectHeader`, `SelectFooter`, `SelectSeparator`, `SelectOptionHint`, `SelectEmptyState`, `selectFooterVariants` | the DS parts themselves (no Ark in them) | — | as the DS | as the DS |
| `createListCollection`, `useSelectSearch` | the lab collection (`collection.ts`) and the DS hook on it | — | — | — |

Drawn here, not reused, because the DS part reaches Ark:

- `SelectContent` uses the lab DropdownMenu scroll area (the DS `ScrollArea` is Ark's).
- `SelectSearchInput` is a plain `<input>` drawn with the `SearchInput` recipes (the DS `Input`
  reads Ark's Field).
- `SelectInput`'s chips are `components/OverflowList` redrawn on `useOverflowItems`, with its "+N"
  popover on the lab `Popover` (`OverflowListMore` is on Ark's).
- `SelectLevels` copies the panel, row and "No results" recipes of `FilterCascadeLevel`,
  `FilterCascadeItem` and `FilterCascadeEmpty`, and `FilterCascadeContent`'s panel alignment
  (`PANEL_INSET` 9): those files reach Ark through `components/DropdownMenu/index.ts`. The row
  recipe is built from `dropdownMenuItemVariants` and `dropdownMenuItemIndicatorClassName`
  (`DropdownMenu/classes`, Ark-free). `SelectPositioner` drops its surface around `SelectLevels`
  with `FilterCascadeContent`'s overrides (`overflow-visible rounded-none border-0 bg-transparent
  shadow-none`) plus `min-w-0 max-w-none`, so the panels carry it.
- `selectInputVariants` and `TAG_SIZE_BY_SELECT_SIZE` moved to `components/Select/classes.ts`, so
  both kits share them.

## Props

Every part keeps the DS props. `Select` changes these:

```ts
type SelectChangeDetails = ChangeDetails<
  | 'trigger-press' | 'trigger-key' | 'item-select' | 'escape' | 'outside-press' | 'focus-outside'
  | 'tab' | 'arrow-left' | 'apply' | 'cancel' | 'clear' | 'reset' | 'typeahead' | 'imperative'
>;                                    // reason, event, cancel()
type SelectHighlightDetails = ChangeDetails<
  'pointer' | 'keyboard' | 'typeahead' | 'filter' | 'imperative'
>;

type SelectValue<M extends boolean, V extends 'leaf' | 'path'> =
  V extends 'path' ? (M extends true ? string[][] : string[])
                   : (M extends true ? string[] : string | null);

type SelectProps<T extends SelectDataItem, M extends boolean, V extends 'leaf' | 'path'> =
  TestableProps & {
  multiple?: M;                       // default false
  valueMode?: V;                      // default 'leaf'
  value?: SelectValue<M, V>;
  defaultValue?: SelectValue<M, V>;
  onValueChange?: (value: SelectValue<M, V>, details: SelectChangeDetails) => void;
  children?: ReactNode;
  collection: ListCollection<T>;      // lab createListCollection (or a useSelectSearch result)
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SelectChangeDetails) => void;
  highlightedValue?: string | null;   // null: uncontrolled, as the DS
  onHighlightChange?: (value: string | null, details: SelectHighlightDetails) => void;
  closeOnSelect?: boolean;            // default !multiple
  deselectable?: boolean;             // single only, default false
  loading?: boolean;                  // SelectButton spinner
  disabled?: boolean;
  invalid?: boolean;                  // aria-invalid, SelectInput's data-invalid
  required?: boolean;
  name?: string;                      // the hidden select
  form?: string;
  id?: string;                        // the trigger's id, for <label htmlFor>
  positioning?: PositionOptions;      // behaviors type, merged over the defaults
  allowParentSelection?: boolean;     // nested: a branch can be picked, not only opened
};
```

`details.cancel()` in `onValueChange` keeps the old value, and the popup stays open.

**The value type follows `multiple` and `valueMode`** (generics inferred from the props, not a
union): `multiple` given as a literal and `valueMode` omitted give `string | null` or `string[]`, as
before. A `multiple` that is a plain `boolean` (InlineEditSelect passes one) gives the union of
both shapes; narrow it in the handler. A discriminated union could not do this: TypeScript rejects
`multiple={boolean}` once two props discriminate.

## Nested levels

Give items `children` and render `SelectLevels` in the positioner:

```tsx
const collection = createListCollection({ items: regions }); // { value, label, children? }[]
const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);

<Select collection={filteredCollection} value={value} onValueChange={setValue}>
  <SelectButton />
  <SelectPositioner>
    <SelectLevels
      header={<SelectHeader><SelectSearchInput value={searchValue} onChange={onSearchChange} /></SelectHeader>}
      footer={<SelectFooter><SelectCancel /><SelectApply /></SelectFooter>}
    />
  </SelectPositioner>
</Select>
```

- **`SelectLevels` must be a direct child of `SelectPositioner`.** The positioner finds it by
  component identity among its own children (as `FilterCascadeContent.isPart`); wrapped in another
  element it keeps the flat surface around the panels.
- **Item values are unique across the whole tree (R27).** The kernel and `valueMode: 'leaf'` find a
  value's path from its key, so the same key under two branches is not supported (Zag keys by
  path).
- `SelectLevels({ renderItem?, header?, footer?, 'data-testid'? })`. One 320 px panel per open
  level (the top one, then one per highlighted branch), side by side, each next one 4 px over the
  previous and moved down so its first row lines up with the option that opened it (FilterCascade's
  `PANEL_INSET` 9, measured after every render). `header` and `footer` go in the top panel, as
  FilterCascade's search and sections.
- `renderItem(item, { branch, checked })` replaces a row's content (icon, label, description) before
  its end slot (› on a branch, ✓ on a selected leaf). `checked` is `true`, `false` or
  `'indeterminate'`. With `multiple`, every row starts with a checkbox: a branch is indeterminate
  while only some of its leaves are selected, checked with all (`treeCheckedStates`, `leaf`
  strategy; FilterCascade has no multiple).
- `valueMode: 'leaf'` (default) gives the picked item's key: `'frankfurt'`. `'path'` gives the
  root-first path: `['europe', 'frankfurt']` (`[]` for none), or `string[][]` with `multiple`. A
  `'leaf'` value in is resolved to its path in the tree.
- `allowParentSelection`: a branch is a value of its own. Without it, picking a branch (click,
  Enter, Space) only opens its level. With `multiple`, picking a branch replaces its selected
  descendants and a leaf replaces its selected ancestor (Zag `selectItem`).
- Keys (the kernel's, FilterCascade's): ArrowDown/Up, Home/End within the level, no loop;
  ArrowRight opens a branch's level on its first item, ArrowLeft goes back and closes at the top
  (swapped right to left); Enter or Space picks a leaf and closes (`closeOnSelect`), and enters or
  picks a branch, which never closes. With `parentLabel` they leave a branch highlighted, as
  FilterCascade: its parent row is the pick. A highlighted search result loads nothing. No typeahead in levels (R25, measured). Hover on a branch
  opens its level at once; hover on a leaf keeps its parent highlighted. A double-click closes.
- **Search.** `useSelectSearch(collection, { filterFn, searchIn, searchThreshold })` keeps its
  flat API. Nested means an item with `children` or a lazy one (`hasChildren`).
  `searchThreshold` (R49): `SelectSearchInput` renders nothing while the unfiltered top level has
  fewer items; default 8 nested (FilterCascade's), 0 flat (DS Select has none).
  `searchIn: 'all'` (default, R50): with a query, `filteredCollection` is the whole collection, and
  `SelectLevels` runs `pathSearch(api.tree(), q, { branches: true })` over the merged tree, so it
  finds the levels loaded so far (a picked path's included) and grows as one loads, as
  FilterCascade's. It shows the top panel alone with the matches, branches too (R14), each the
  label, then where it sits on a second line (the ancestors joined with `PATH_SEPARATOR` ' › '),
  with no `<mark>` and no parent rows; "No results" when none match. The matches are `option`s
  outside any level, where FilterCascade has `treeitem`s in one level (R34, below). A result is a
  leaf of the search list, as FilterCascade's: picking one (a branch, loaded or not, too, without
  `allowParentSelection`) selects its full path (R10) and closes.
  `searchIn: 'top'`: the top level is filtered and its levels still open beside the kept items;
  "No results" when none is kept. ArrowDown in the field moves the focus to the list and
  highlights its first row (FilterCascadeSearch). `filterFn` replaces the label match, given the
  item at any depth. Without children, `useSelectSearch` filters as before.

## Apply

Rendering `SelectApply` (anywhere in the popup) turns apply mode on; unmounting the last one turns
it off.

- Picks edit a draft and the popup stays open (`closeOnSelect` is ignored). The options, rows and
  checkboxes show the draft; the trigger and the form (the hidden select) keep the committed value
  until Apply (R23).
- `SelectApply` commits the draft with reason `'apply'` (one `onValueChange`, none if nothing
  changed) and closes; a canceled `onValueChange` keeps the popup open with the draft.
- `SelectCancel`, Escape, an outside press and every other close drop the draft; reopening starts
  from the committed value.
- Keys on the closed trigger still commit at once. The clear trigger commits the empty value at
  once (`null`, or `[]` with `multiple` / `valueMode: 'path'`) and empties the draft too.
- **A controlled `value` that changes while a draft is open re-seeds an untouched draft** (R52):
  the draft takes the new value while it still equals the value it started from. An edited draft
  is kept, and Apply commits it over the new value. No oracle.
- Both are DS `Button`s (Ark-free) with the WithFooter story's looks: `SelectApply` primary brand
  small "Apply", `SelectCancel` ghost neutral small "Cancel". Every Button prop, `children` and
  analytics attributes land on the `<button>`.

Defaults, as the DS: `positioning` is
`{ placement: 'bottom-start', offset: { mainAxis: 4 }, gutter: 4, overflowPadding: 4 }`, with the
consumer's merged over it (`bottom-start` is Zag's default; the kernel's is `bottom`). `sameWidth`
stays off (measured: 240 px content under a 120, 300 or 600 px trigger). Content mounts on the
first open and unmounts after its exit animation (`lazyMount` + `unmountOnExit`).

`id`, `invalid`, `disabled` and `required` are plain props: the lab Select does not read Ark's
`Field` context. Inside a DS `Field`, pass them yourself (the label's `htmlFor` = `id`).

### Dropped

| Ark prop | Why |
| --- | --- |
| `ids` | The kernel owns the part ids; `id` names the trigger. |
| `readOnly` | No lab component takes it (spec §5.6); use `disabled`. |
| `onSelect` | No consumer uses it; `onValueChange` with `details.cancel()` vetoes a pick. |
| `loopFocus` | No consumer sets it; the list does not wrap, as Zag's default. |
| `defaultHighlightedValue` | Not in the lab API; `highlightedValue` with `onHighlightChange` covers InlineEditSelect. |
| `autoComplete`, `dir`, `composite`, `scrollToIndexFn` | Zag internals or unused; direction comes from the trigger's computed `dir`. |
| `onInteractOutside`, `onPointerDownOutside`, `onFocusOutside`, `onEscapeKeyDown`, `onExitComplete` | No layer event in the kernel yet; `onOpenChange` gets the reason. |
| `lazyMount`, `unmountOnExit` | Always on, as the DS forces them. |
| root `className` and other root HTML attributes | The root `div` is Ark's layout box only; style the trigger. |
| `id` on `SelectButton`, `SelectClearTrigger`, `SelectOption`, `SelectGroup`, `SelectGroupLabel`, `SelectPositioner` (and `contentProps.id`) | The kernel owns those ids (`aria-controls`, `aria-activedescendant` and `aria-labelledby` name them). |

## Behavior that differs from Ark (oracle bugs, not copied)

- **The highlight scrolls into view**, on open and on every keyboard move (not under the pointer),
  as Zag intends. DS never scrolls: Zag scrolls the content, and in the DS only the ScrollArea
  viewport inside it scrolls.
- **A search that hides the highlighted option moves the highlight to the first match.** Zag keeps
  the hidden one (`aria-activedescendant` names a missing node), and Enter and the arrows go dead.
- **Space after a finished typeahead selects.** Zag reads its typeahead buffer at render time, so
  with no render since a typeahead, Space is still a typeahead key 600 ms later and does nothing.
- **A value the search hides stays in the hidden select**, so the form still sends it. Zag renders
  the hidden select from the filtered collection and drops it.
- **The open that a chip's remove button causes highlights the first selected option.** The
  press bubbles to the `SelectInput`, which opens; Ark highlights the value the press just removed
  (Zag reads the value before the removal).
- **A press on a `SelectInput`'s "+N" opens only its overflow popover.** In Ark the press bubbles
  to the trigger too, and the select opens under the popover.
- **Enter and Space on a button inside the popup press that button** (a footer's See all, Cancel or
  Apply). Zag's content keymap takes them from every descendant and picks the highlighted option.

Nested, against FilterCascade (Zag `cascade-select`):

- **R8: the closed trigger takes the flat trigger's keys.** FilterCascade overrides them, so its
  trigger arrows do nothing; in the lab, nested is flat with levels: Enter, Space and ArrowDown /
  ArrowUp open, and on a single select ArrowLeft / ArrowRight, Home / End and typeahead step
  through the leaves at every depth, in tree order, and pick one (R31).
- **R9: Space acts as Enter in levels.** Zag's cascade keymap key is `" "`, which its event
  normalization never yields, so Space does nothing there.
- **R10: a search result selects its full path**, by keyboard and pointer alike. FilterCascade's
  Enter on a result stores a single un-split path key; its click picks the path.
- **The exit animation plays.** FilterCascade's content stays mounted and Zag hides it at once
  on close, so its `animate-out` classes never run; the lab keeps the DS Select exit
  (`unmountOnExit` after the animation).
- **R34: a nested search lists its matches as `option`s outside any level.** FilterCascade keeps
  them as `treeitem`s in one level (`role=group aria-level`). ARIA only: keys, focus, pointer and
  picks match (probe); a screen reader announces a list, not a tree level.
- **Tab stays in the popup**, as in Ark's Select (R37: one Tab model in both modes). FilterCascade's
  Tab from its last stop leaves the open popup for the page, and the popup stays open. Its Tab
  also skips the list (search → section row); the lab keeps the list as a stop in between.
- **R26: `aria-level` counts from 1** (Zag's from 0; ARIA requires ≥ 1), and **leaves get no
  `aria-expanded`** (Zag's `false` says a leaf could expand). Branches keep Zag's
  `aria-haspopup="menu"`; `aria-owns` is not copied (it would reparent the level).

Also not the same, by the lab rules:

- `data-slot` belongs to the kernel: a consumer's `data-slot` on a part does not replace it (the DS
  test that sets one on `SelectGroup` is inverted). `SelectButtonTag` keeps the Tag's `tag`.
- A disabled `SelectInput` and its clear icon get `aria-disabled="true"` (the kernel adapter); Ark
  puts a bare `disabled` on a `div`, which does nothing.
- `onValueChange(value, details)`, `onOpenChange(open, details)`, `onHighlightChange(value,
  details)` replace Ark's object arguments.
- The value text has no `data-focus` (Zag's valueText sets one while the trigger is focused):
  style on the trigger's `:focus-visible`.
- **`SelectLevels` rows are closed targets** (FilterCascade precedent: its default items): they
  take no consumer attributes. Analytics read the row's `data-value` and the picked value from
  `onValueChange`; `renderItem` content can carry its own attributes. Export a row part when a
  consumer needs one.

Kept as measured: a tag's close button removes its value and the click still bubbles to the
`SelectInput`, which opens; the clear icon clears without opening. Tab stops as Ark's: a list
that scrolls with no stop inside is a Tab stop after the list, as Chromium makes Ark's ScrollArea
viewport keyboard-focusable (measured in Chromium only; Firefox and Safari not checked); a stop
that refuses focus is skipped, so Tab never traps.

## Look

- The scroll area is the lab DropdownMenu one (native scroller, hover thumb, no thumb drag); Ark's
  `[data-part=thumb]` selectors on the List read as `[data-slot=scroll-area-thumb]`.
- The hidden `<select>` carries `data-slot="select-hidden-select"`; Ark's has no part attributes.

## Usage

```tsx
const collection = createListCollection({ items });

<Select collection={collection} value={value} onValueChange={setValue}>
  <SelectButton />
  <SelectPositioner>
    <SelectContent>
      {collection.items.map(item => (
        <SelectOption key={item.value} item={item}>
          <SelectOptionText>{item.label}</SelectOptionText>
          <SelectOptionIndicator />
        </SelectOption>
      ))}
    </SelectContent>
  </SelectPositioner>
</Select>
```

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `import { createListCollection } from '@ark-ui/react/collection'` (or `components/Select`) | `createListCollection` from the lab Select (same `items`, `itemToString`, `groupBy`, `isItemDisabled`; `items`, `size`, `firstValue`, `group()`, `filter()`) |
| `value={['react']}`, `defaultValue={['react']}` (single) | `value='react'`, `defaultValue='react'`; `null` for none |
| `multiple value={['a', 'b']}` | unchanged (`string[]`) |
| `onValueChange={({ value, items }) => …}` | `onValueChange={(value, details) => …}`; `details.cancel()` keeps the old value; there is no `items`: use `collection.find(value)` (any depth) |
| `onOpenChange={({ open }) => …}` | `onOpenChange={(open, details) => …}`; `details.cancel()` vetoes |
| `onHighlightChange={({ highlightedValue }) => …}` | `onHighlightChange={(value, details) => …}` |
| `defaultHighlightedValue` | gone: `highlightedValue` + `onHighlightChange` |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`; same names for what DS passes: `placement`, `sameWidth`, `offset`, `gutter`) |
| `FilterCascade` (nested) | `Select` with `children` in the items and `SelectLevels`; `valueMode: 'path'` for FilterCascade's `string[]` value |
| `invalid` / `disabled` / `required` from `<Field>` | pass them to `Select`; `id` + `<label htmlFor>` for the name |
| `ids`, `readOnly`, `onSelect`, `loopFocus`, `onInteractOutside`… | gone (see Dropped) |
| `SelectPositioner contentProps={{ id }}` | gone: the kernel sets it; locate by `data-testid` |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`select-trigger`, `select-item`, `select-list`…) and state attributes |
| nests with Ark overlays (one Zag layer stack) | does not, until every DS overlay moves (spec step 3 §4) |
