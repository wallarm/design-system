# Lab Select — API sketch

Select on the behaviors `select` primitive, styled 1:1 like `components/Select`. No Ark/Zag type or
import; flat named exports only. Items with `children` open nested levels (`SelectLevels`, the look
and behavior of DS `FilterCascade`); `SelectApply` turns on a draft that Apply commits.

## ARIA (the kernel's)

A select-only combobox, as Zag's `select`:

- The trigger is `role="combobox" aria-haspopup="listbox" aria-expanded` (`"tree"` with levels),
  with `aria-controls` (the list) while the content is mounted, and `aria-invalid` /
  `aria-required` from the root props.
- The content is the popup (`role="presentation"`). The list inside it is the kernel's List
  (`SelectListbox`, `data-slot="select-listbox"`, `{id}--listbox`): `role="listbox"` (`"tree"` with
  levels) with `aria-labelledby` (the trigger, or a Field's label), `aria-activedescendant` (the
  highlighted option) and `aria-multiselectable` when `multiple`; it takes the focus. A header, a
  footer and the page's status rows sit beside it, not in it (DS keeps them in its listbox: an
  a11y bug fixed, select-api #9).
- Options are `role="option" aria-selected`, with `aria-disabled` when disabled. A group is
  `role="group"`, labelled by its `SelectGroupLabel` while one is mounted.
- Nested (`SelectLevels`): the list is a `tree`; each open level is a `role="group"` and its
  options `role="treeitem"` with `aria-level` (1 for the top level; DS puts `aria-level` on the
  group inside a listbox). The top level's group is in the List in the first panel; the deeper
  panels' groups join the tree through the List's `aria-owns`. A branch has `aria-haspopup="menu"`, `aria-expanded` (open
  while it is on the highlighted path) and `aria-controls` (its level). A nested search lists its
  matches as plain `option`s, as flat.
- Lazy levels: a level that loads is `aria-busy="true"` on its `role=group` (R45; FilterCascade puts
  it on an inner `div`), and it and its branch row carry `data-loading` or `data-failed`. A parent
  row is a `treeitem` with `data-parent`. A load announces `'Loading'`, and a failure
  `` `Couldn’t load ${label}.` ``, politely (R46; FilterCascade is silent).
- Content levels (R76, R80): a content row is a `treeitem` with `aria-haspopup="dialog"` and
  `data-type="content"`; its open level is a `role="dialog"` (`tabindex=-1`) named by the row
  (`aria-labelledby`). It is a panel beside the tree, not in it (DS's is in its listbox), so
  `checkPattern combobox` needs no `'content level'` exemption; `checkCascade` runs the dialog
  checks on it (it is named, focus moves in on open, Escape returns focus to the row).
- Group labels in levels (`SelectLevelGroupLabel`) have no role, as FilterCascade's.
- Sections keep FilterCascade's ARIA (R51): `SelectSection` is `role="group"`, and
  `SelectCheckboxItem` is a `button role="menuitemcheckbox" aria-checked` inside the listbox popup.
  `checkPattern combobox` accepts it with no exemption.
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
| `SelectFilterButton` | the kernel trigger `button` (every other prop and `ref`), in the pill `div`; a set path wraps the pill in a `Tooltip` with the whole path | `combobox` | `filter-dropdown-trigger` (pill `select-filter-button`, or its `data-slot`; path segments `filter-cascade-segment`) | `{id}--trigger` (pill `{id}--control`) |
| `SelectFilterClear` | `button` (rendered while a path or a multiple value is set) | — | `select-filter-clear`, or its `data-slot` | `{id}--clear` |
| `SelectClearTrigger` | `button` (`hidden` while there is no value) | — | `select-clear-trigger` | `{id}--clear-trigger` |
| `SelectPositioner` | the content `div` (via `contentProps.ref`), in a portaled positioner | `listbox` | `select-content` (positioner `select-positioner`) | consumer's (`contentProps`) |
| `SelectContent` | the scroll area `div` (every other prop and `ref`, as the DS spreads Ark's on `Select.List`) | `presentation` | `select-list` | `{id}--content` (`--viewport`, `--content`, `--scrollbar`, `--thumb`, `--corner`) |
| `SelectGroup` | `div` | `group` | `select-item-group` | `{id}--content--group` |
| `SelectGroupLabel` | `div` | `presentation` | `select-item-group-label` | `{id}--content--group-label` |
| `SelectOption` | `div` | `option` | `select-item` | `{id}--content--option` |
| `SelectOptionText`, `SelectOptionDescription` | `span` | — | `select-item-text` | `…--option-text`, `…--option-description` |
| `SelectOptionIndicator` | `div` > indicator `div` | — | `select-item-indicator` | `…--option-indicator` |
| `SelectSearchInput` | the `<input>` (in the `search-input` group) | — | `input` | `{id}--search-input` (on the group) |
| `SelectLevels` | the row of panels `div` (no `ref`) | — | `select-levels`; panels `select-level-panel`, the level inside `select-level`, the `header` box `select-levels-header` | `{id}--levels`; panels `{id}--level`, rows `{id}--item` (FilterCascade's); its own `data-testid` scopes them: `{levels}--level`, `{levels}--item`; `header` and `footer` keep `{id}` |
| `SelectLevelItem` (a row; `LevelRow` inside `SelectLevels`) | `div`, with every consumer attribute | `treeitem`; a search match is an `option` outside any level (FilterCascade: a `treeitem` in one level, R34) | `select-item`; `select-level-checkbox`, `select-level-chevron`, `select-level-path`, `select-level-description` inside | `{id}--item` |
| `SelectLevelParentItem` | a `SelectLevelItem` (`data-parent="true"`, as FilterCascade), the branch's icon, no description | `treeitem` | `select-item` | `{id}--item` |
| `SelectLevelItems` | the level's rows (no element of its own) | — | — | — |
| `SelectLevelGroupLabel` | `div` | — | `select-level-group-label` | `{id}--group-label` |
| `SelectLevelEmpty` | `div` ("No results") | — | `select-level-empty` | `{id}--empty` |
| loading / error rows (drawn by `SelectLevels`) | `div`; the error row's Retry is a DS `Button` (`type=button`) on the kernel's `SelectRetryTrigger` | — | `select-level-loading`, `select-level-error` | `{id}--level-loading`, `{id}--retry` (a page's error row: `{id}--load-error`, `{id}--load-more-retry`) |
| `SelectSection` | `div` | `group` | `select-section` | `{id}--section` |
| `SelectCheckboxItem` | `button type=button` | `menuitemcheckbox` | `select-checkbox-item` | `{id}--checkbox-item` |
| `SelectApply`, `SelectCancel` | the DS `Button` (`button`) on the kernel's apply / cancel trigger | — | `button` (the Button's) | `{id}--apply`, `{id}--cancel` |
| `SelectHeader`, `SelectFooter`, `SelectOptionHint`, `SelectEmptyState`, `selectFooterVariants` | the DS parts themselves (no Ark in them) | — | as the DS | as the DS |
| `SelectSeparator` | the DS `<hr>` and classes; in a Select the kernel `separator` part (`role="none"`, `aria-hidden`, `select-api` #8), alone a plain `<hr>` | — | `select-separator` | as the DS |
| `createListCollection`, `useSelectSearch` | the lab collection (`collection.ts`) and the DS hook on it | — | — | — |

Drawn here, not reused, because the DS part reaches Ark:

- `SelectContent` uses the lab `ScrollArea` (the DS one is Ark's).
- `SelectSearchInput` is the lab `Input` with the `SearchInput` recipes, fenced from an enclosing
  lab Field (`FieldControlScope value={null}`, R64): it takes none of the Field's id,
  description, invalid or disabled. The DS one takes the Field's id, so the id is on the search
  input and the hidden select at once (W6): a DS bug, not copied.
- `SelectInput`'s chips are `components/OverflowList` redrawn on `useOverflowItems`, with its "+N"
  popover on the lab `Popover` (`OverflowListMore` is on Ark's).
- `SelectLevels` copies the panel, row and "No results" recipes of `FilterCascadeLevel`,
  `FilterCascadeItem` and `FilterCascadeEmpty`, and `FilterCascadeContent`'s panel alignment
  (`PANEL_INSET` 9): those files reach Ark through `components/DropdownMenu/index.ts`. The row
  recipe is built from `dropdownMenuItemVariants` and `dropdownMenuItemIndicatorClassName`
  (`DropdownMenu/classes`, Ark-free). The loading skeleton and error row (`FilterCascadeLevel`),
  `SelectLevelGroupLabel` (`FilterCascadeGroupLabel`), `SelectSection` and `SelectCheckboxItem`
  (`FilterCascadeSection`) are copies too. `SelectPositioner` drops its surface around `SelectLevels`
  with `FilterCascadeContent`'s overrides (`overflow-visible rounded-none border-0 bg-transparent
  shadow-none`) plus `min-w-0 max-w-[none]` (`max-w-none` is the 0 spacing token), so the panels carry it.
- `selectInputVariants` and `TAG_SIZE_BY_SELECT_SIZE` moved to `components/Select/classes.ts`, so
  both kits share them.

## Props

Every part keeps the DS props and exports its `…Props` type. `SelectButton` drops `as` (DS
Button's polymorphism, `select-api` #7). `Select`, `SelectSearchInput` and `SelectCheckboxItem`
change these:

```ts
type SelectValueChangeReason =
  | 'item-press' | 'list-navigation' | 'action' | 'clear-press' | 'remove-press'
  | 'content-commit' | 'reset' | 'imperative'; // imperative: an agent's setValue; list-navigation: an arrow, Home, End or typeahead on a closed single trigger; remove-press: a SelectInput tag's close
type SelectValueChangeDetails = ChangeDetails<SelectValueChangeReason>; // reason, event, cancel(); custom? on a content commit
type SelectOpenChangeReason =
  | 'trigger-press' | 'item-press' | 'escape-key' | 'outside-press' | 'focus-out'
  | 'action' | 'content-commit' | 'parent-close' | 'back' | 'imperative';
                                      // action: SelectApply or SelectCancel; parent-close: its logical parent closed, no event; back: Android's back gesture; imperative: an agent's setOpen
type SelectOpenChangeDetails = ChangeDetails<SelectOpenChangeReason>;
type SelectHighlightChangeReason =
  | 'item-hover' | 'item-press' | 'list-navigation' | 'trigger-press' | 'item-removed'
  | 'close' | 'imperative';           // close: the list closed; item-removed: a search unmounted the highlighted row
type SelectHighlightChangeDetails = ChangeDetails<SelectHighlightChangeReason>;
type SelectHighlightDetails = ListHighlightDetails;          // onHighlight's: { index, event? }
interface SelectLoadChildrenDetails { signal: AbortSignal } // aborted on unmount
type SelectSearchInputValueChangeReason = 'input-change' | 'clear-press'; // clear-press: the clear button
type SelectSearchInputValueChangeDetails = ChangeDetails<SelectSearchInputValueChangeReason>;
type SelectCheckboxItemCheckedChangeReason = 'press';                    // a click (Enter / Space click natively)
type SelectCheckboxItemCheckedChangeDetails = ChangeDetails<SelectCheckboxItemCheckedChangeReason>;

type SelectValue<M extends boolean, V extends 'leaf' | 'path'> =
  V extends 'path' ? (M extends true ? string[][] : Array<string | object>)
                   : (M extends true ? string[] : string | object | null);
                                      // an object: a content level's custom value (R77)

type SelectProps<T extends SelectDataItem, M extends boolean, V extends 'leaf' | 'path'> =
  TestableProps & {
  multiple?: M;                       // default false
  valueMode?: V;                      // default 'leaf'
  value?: SelectValue<M, V>;
  defaultValue?: SelectValue<M, V>;
  onValueChange?: (value: SelectValue<M, V>, details: SelectValueChangeDetails) => void;
  children?: ReactNode;
  collection: ListCollection<T>;      // lab createListCollection (or a useSelectSearch result)
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SelectOpenChangeDetails) => void;
  highlightedValue?: string | null;   // controlled; null: controlled, nothing highlighted (R206)
  defaultHighlightedValue?: string | null;
  onHighlightChange?: (value: string | null, details: SelectHighlightChangeDetails) => void;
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
  highlightOnOpen?: boolean;          // default true; false: a keyboard open with nothing picked highlights nothing (FilterCascade's)
  loadChildren?: (item: T, path: string[], details: SelectLoadChildrenDetails) => Promise<T[]>;
                                      // a `hasChildren` item's level (FilterCascade's, + signal)
  parentLabel?: string | ((item: T) => string); // every branch level starts with a parent row
  formatCustom?: (custom: unknown) => string;   // the value text of a custom value (R77)
  onHighlight?: (value: string | null, details: SelectHighlightDetails) => void;
                                      // a non-pointer highlight landed (see Virtualization)
  virtual?: boolean | VirtualOptions; // the turnkey window (see Virtualization)
  onLoadMore?: () => void;            // the next page (see Infinite scroll)
  status?: 'idle' | 'loading' | 'error'; // the paged list's; default 'idle'
};

type SelectSearchInputProps = Omit<InputHTMLAttributes<HTMLInputElement>,
  'children' | 'onChange' | 'color' | 'size' | 'type' | 'value' | 'defaultValue'> & TestableProps & {
  value: string;                      // controlled only (defaultValue deferred, R205)
  onValueChange?: (value: string, details: SelectSearchInputValueChangeDetails) => void;
  ref?: Ref<HTMLInputElement>;        // onChange and onClear removed (select-api #4)
};
// SelectCheckboxItemProps: checked: boolean;
//   onCheckedChange?: (checked: boolean, details: SelectCheckboxItemCheckedChangeDetails) => void;

createListCollection({ items, hasChildren?: (item) => boolean,     // lazy: no `children` yet
  isContent?: (item) => boolean, … });                              // opens a content level (R76)

useSelectSearch(collection, {
  filterFn?, searchIn?: 'all' | 'top',   // default 'all'
  searchThreshold?: number,              // default 8 nested, 0 flat (R49)
  filter?: false,                        // server search: no filtering here (see Server search)
});
```

`details.cancel()` in `onValueChange` keeps the old value, and the popup stays open.

`SelectSearchInput` and `SelectCheckboxItem` are controlled only, so their `details.cancel()` has
nothing to keep. `useSelectSearch` keeps `searchValue` / `onSearchChange` (a hook result, R205):
`onValueChange={onSearchChange}` type-checks, the details argument is ignored. The clear button
reports `onValueChange('', { reason: 'clear-press' })` once, where `onClear` then `onChange('')` were.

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
      header={<SelectSearchInput value={searchValue} onValueChange={onSearchChange} />}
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
- `SelectLevels({ renderItem?, header?, footer?, children?, empty?, 'data-testid'? })`. One 320 px
  panel per open level (the top one, then one per highlighted branch), side by side, each next one
  4 px over the previous and moved down so its first row lines up with the option that opened it
  (FilterCascade's `PANEL_INSET` 9), but no lower than keeps the panel inside the window; measured
  after every render and again whenever a panel scrolls (an oracle bug below). `header` and `footer` go in the
  top panel, as FilterCascade's search and sections (`SelectSection` with `SelectCheckboxItem`
  rows: they toggle, never pick and never close). `header` takes a bare `SelectSearchInput`: it
  sits in FilterCascadeSearch's box (`pb-4`, `select-levels-header`), so the field is flush with
  the panel padding and the rows start 4 px below it, as measured on `ScopeFilter` (a
  `SelectHeader` around it would inset it 8 px and push the rows 4 px down).
- `children(level)` lays a ready level out, as `FilterCascadeLevels`: `level` is
  `SelectLevelData` (`parent`, `depth`, `items`, `parentItem?`, `status`), and the parts are
  `SelectLevelParentItem`, `SelectLevelItems({ filter?, children? })`, `SelectLevelItem({ node })`
  and `SelectLevelGroupLabel`. The default is the parent row, then the rows. While a level loads
  or fails, only its parent row stays above the skeleton or error row (R44). The search list
  ignores `children`. `empty` replaces `SelectLevelEmpty` ("No results").
- `SelectLevelItem` is an open target: `ref`, `className`, `data-testid` and every attribute
  (`data-analytics-id`, `aria-describedby`…) land on the row's `div`. Retry and the search list's
  rows are closed targets: see [ANALYTICS_GAPS.md](./ANALYTICS_GAPS.md).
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
  ArrowRight opens a branch's level on its first item (its parent row under `parentLabel`),
  ArrowLeft goes back and closes at the top (swapped right to left). Enter or Space picks a leaf
  and closes (`closeOnSelect`). On a branch they never close: without `parentLabel` they enter
  its level, or pick it with `allowParentSelection`; with `parentLabel` they do nothing and the
  branch stays highlighted, as FilterCascade (its parent row is the pick). No typeahead in levels
  (R25, measured). Hover on a branch opens its level at once; hover on a leaf keeps its parent
  highlighted. A double-click closes.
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

## Content levels

A node marked by the collection's `isContent` (a `PathNode` with `content: true`, no children)
opens a content level: a form instead of options, drawn by `SelectLevels renderContent`. No oracle
(FilterCascade has none); kernel spec §6.5 and R76–R81 are the source.

```tsx
const periods = createListCollection({ items, isContent: item => item.value === 'custom' });
const toRange = (data: FormData) => ({ from: data.get('from'), to: data.get('to') });
const renderPeriodContent = () => (
  <SelectContentLevel toValue={toRange}>
    <Input name='from' aria-label='From' />
    <Input name='to' aria-label='To' />
    <Button type='submit'>Apply</Button>
  </SelectContentLevel>
);

<Select collection={periods} valueMode='path' formatCustom={formatRange}>
  <SelectButton placeholder='Period' />
  <SelectPositioner>
    <SelectLevels renderContent={renderPeriodContent} />
  </SelectPositioner>
</Select>
```

- `SelectContentLevel` (`Omit<FormHTMLAttributes, 'onSubmit'> & TestableProps & { toValue: (data: FormData) => string | object }`)
  renders the kernel `content-level` slot as a `<form>` in a level panel (`filterCascadePanelClassNames` plus
  `p-8 gap-8`, `data-slot="select-content-level"`, test id `--content-level`). It is inside the
  portalled popup, so it never nests in a page form. Its fields are fenced from an enclosing lab
  Field (`FieldControlScope value={null}`): the Field's control is the Select.
- **Value (R77, single select only).** A submit (Enter in a field, or a submit button) calls
  `preventDefault` and commits `toValue(new FormData(form))` as the custom value, with reason
  `'content-commit'` and `details.custom`; the select closes and the trigger takes the focus.
  `valueMode="path"` gives `[...keys, contentKey, custom]`; leaf mode gives `custom` itself. A
  custom value is what `toValue` returns, a `string | object`. Picking an option replaces it. `formatCustom(custom)` is the
  value text, else the content node's label. The hidden select submits the content key only.
- **With `SelectApply` (R78).** The submit writes the draft and the popup stays open; Apply commits
  it, every other close drops it.
- **Keys, hover and Tab (R79).** ArrowRight, Enter or Space on the content row, or a hover, opens the
  level; the keyboard ones move DOM focus to its first focusable (`[autofocus]` first). A click on
  the row only highlights it. Inside, the select keymap ignores every key but Escape, so ArrowLeft
  and Home move the caret. Escape closes the level and focuses the listbox with the row
  highlighted; a second Escape closes the select. Hover-out keeps it open while the focus or a
  pointer press is inside. Tab is native inside it; at its edge the select's Tab model takes over
  (R37).
- **Popups inside (R81).** A lab popover opened from the content is a child of the select's layer,
  so a press in it does not close the select.
- Known limits:
  - `renderContent(node)` gets no custom value, so the fields reopen empty (no pre-fill hook yet).
  - In leaf mode a controlled or default custom value sits at the tree's first content node; with
    two content nodes use `valueMode="path"`.
  - `multiple` with a content node gives a dev warning and renders the row disabled (it still
    shows its ›).

## Lazy levels

Mark lazy items with `hasChildren` on the collection and pass `loadChildren`; the engine owns the
rest (the kernel's `createLazyChildren`, ported from UI SDK's tree `loadChildren`):

```tsx
const collection = createListCollection({ items: deployments, hasChildren: isDeployment });

<Select collection={collection} valueMode='path' loadChildren={loadApplications}
  parentLabel='Deployment level'>
```

- **Contract (R39):** `loadChildren(item, path, { signal })` returns the children, as
  FilterCascade's (plus `signal`). A synchronous throw or a rejection fails the level. Known
  `children` win over a load (R42).
- **When it loads:** on the branch's first highlight (hover, arrows, ArrowRight), and for each
  selected path, the first unloaded lazy node on it, level by level, at mount too, so the trigger
  can name the value (R47). A highlighted search result loads nothing. Announcements (R46) follow
  every load, the mount-time ones too, while the select is closed.
- **Dedupe and retry (R40):** a load runs once per branch; a highlight while it runs neither
  calls again nor cancels. A loaded level is cached with no invalidation. A failed level reloads
  only through its Retry, which keeps the focus in the list.
- **Abort (R41):** closing does not abort; a load that finishes while closed is shown on reopen
  with no second call. Unmounting aborts every running load (`signal`) and ignores its result.
- **Loading branch (R43):** ArrowRight leaves the highlight on the branch (on its parent row under
  `parentLabel`), and it does not move into the level when the children arrive.
- **Loaded empty (R42):** without `parentLabel` the branch becomes a leaf (no ›, a click picks it);
  with it, the level holds only its parent row (L7).
- **Deep lazy values need `valueMode: 'path'` (R47).** A `'leaf'` value inside an unloaded subtree
  has no path to load, so the trigger names it by its key.
- **Values stay unique (R27) across loads too.** A loader that returns a value already in the tree
  (FilterCascade's fixture repeats `api` under every deployment) makes a pick resolve to the wrong
  path, with no warning. Give each loaded item a key of its own (`${deployment}-api`).
- **Parent row (R48):** with `parentLabel`, every branch level starts with a row that picks the
  branch path and closes, as a leaf does. Its key is the kernel's `parentKey(branch)`
  (`__parent__:…`), never a value, a search match or a check state. A branch row then only opens
  (`allowParentSelection` is ignored). Reopening on a picked branch highlights its parent row; single: the parent row is
  checked and the branch row is not (P3); `multiple`: both show the tree state.

## Apply

Rendering `SelectApply` (anywhere in the popup) turns apply mode on; unmounting the last one turns
it off.

- Picks edit a draft and the popup stays open (`closeOnSelect` is ignored). The options, rows and
  checkboxes show the draft; the trigger and the form (the hidden select) keep the committed value
  until Apply (R23).
- `SelectApply` commits the draft with reason `'action'` (one `onValueChange`, none if nothing
  changed) and closes with `onOpenChange(false, { reason: 'action' })`; a canceled
  `onValueChange` keeps the popup open with the draft. `SelectCancel` closes with the same
  `action`, so an Apply that commits nothing reports exactly what Cancel reports (R202).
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

### In a lab `Field` (R65)

`disabled`, `invalid`, `required` and `readOnly` default to the enclosing lab `Field`'s, key by
key: an own prop wins, and `undefined` never erases the Field's value (R56). The DS Select passes
`disabled={false}` to Ark, so a DS Field's `disabled` never reaches it (W1): a DS bug, not copied.

- The trigger is the Field's control part, as UI SDK's: it takes the Field's id, so the
  `FieldLabel`'s `for` names it and a click on the label opens the list (the browser clicks the
  trigger; a `SelectInput`, a `div` that `for` cannot name, is focused and clicked by the Field).
  Ark gives the id to the hidden select, so Chrome opens its native picker and other browsers focus
  the trigger: not copied. The hidden
  select keeps what a form reads (`name`, `form`, the value, `required`, `disabled`) and nothing
  labels it.
- The trigger takes `aria-labelledby`, `aria-invalid` and `aria-required`, as Ark's, plus
  `aria-describedby` and `aria-errormessage` (the error, while mounted and the Select is invalid:
  its own `invalid={false}` names none). Ark gives the
  visible trigger no description, so a screen reader never hears `FieldDescription`: a DS bug, not
  copied. A trigger's own `aria-*` props win over the Field's.
- An own `id` replaces the Field's on the trigger, and the label's `for` follows it (R57).
- `readOnly`, as Zag's `isInteractive`: the trigger stays enabled and focusable and gets
  `data-readonly` (the root too), but no press or key opens it and the clear button does nothing.
  Zag's clear button still clears a read-only select: a bug, not copied.
- Ark renders `aria-invalid="false"` / `aria-required="false"` on a valid, optional trigger; the
  kernel leaves them out.

Outside a lab Field they are plain props. The lab Select reads only the lab Field: inside a DS
`Field` (Ark) it takes nothing.

### Dropped

| Ark prop | Why |
| --- | --- |
| `ids` | The kernel owns the part ids; `id` names the trigger. |
| `onSelect` | No consumer uses it; `onValueChange` with `details.cancel()` vetoes a pick. |
| `loopFocus` | No consumer sets it; the list does not wrap, as Zag's default. |
| `autoComplete`, `dir`, `composite`, `scrollToIndexFn` | Zag internals or unused; direction comes from the trigger's computed `dir`. |
| `onInteractOutside`, `onPointerDownOutside`, `onFocusOutside`, `onEscapeKeyDown`, `onExitComplete` | No layer event in the kernel yet; `onOpenChange` gets the reason. |
| `lazyMount`, `unmountOnExit` | Always on, as the DS forces them. |
| root `className` and other root HTML attributes | The root `div` is Ark's layout box only; style the trigger. |
| `id` on `SelectButton`, `SelectClearTrigger`, `SelectOption`, `SelectGroup`, `SelectGroupLabel`, `SelectPositioner` (and `contentProps.id`) | The kernel owns those ids (`aria-controls`, `aria-activedescendant` and `aria-labelledby` name them). |

## Virtualization

Neither DS Select nor FilterCascade windows its list, so there is no oracle: the lab follows UI
SDK's virtual list (`createVirtualizer`, ported into `@wallarm-org/behaviors`, read in React
through `useVirtualizer` from `@wallarm-org/behaviors/react`). Stories: `Virtualized`, `VirtualizedSearch`, `VirtualizedNested`,
`VirtualizedComposition` (lab-only, 10 000 items).

**The `virtual` prop** renders only the rows in view:

```ts
type VirtualOptions = { estimate?: number; overscan?: number; findable?: boolean };

<Select collection={collection} virtual>          // or virtual={{ estimate: 40 }}
  <SelectButton />
  <SelectPositioner>
    <SelectContent />                             // no children: default rows
  </SelectPositioner>
</Select>
```

- A flat `SelectContent` with no children renders the visible items as default rows
  (`SelectOption` with its text, description and indicator: the `WithSearch` row). `SelectLevels`
  without a `children` render function windows each level panel and the search list.
- `estimate` (a row's height before it is measured) defaults to 33 px: a row and the list's
  `gap-1`, measured in row L1 of the step 7 measurements. `overscan` defaults to 4 rows past each
  edge, as UI SDK. Every rendered row is measured, so a row with a description takes its height.
- The highlighted row stays rendered wherever the list scrolls, and so does each nested panel's
  opener, so the next panel stays aligned and ArrowLeft finds it (R89).
- With `SelectContent` children, or a `SelectLevels` `children` function, `virtual` gives a dev
  warning and renders every row.
- **`findable: true`** (UI SDK's `findable`): the browser's find (Ctrl/Cmd+F)
  also matches the rows out of view, through `hidden="until-found"` stand-ins in a wrapper around
  the window's sizer (`data-slot='virtual-find'`, R109). Each default row's label renders empty
  and the window fills it, so a match highlights the row's own text (R111). A match scrolls its
  row to the middle and gives its row box `data-found` until the next press or key in the list;
  there is no found style (R112). Chromium only (`onbeforematch`); elsewhere the labels just hold
  their text. The module loads lazily on the first findable connect.
  On Select it exists for symmetry with Listbox and Tree (R114): find in page only searches open
  content, so it reaches the rows of an open list, never a closed one. A flat `SelectContent`'s
  default rows only; the label is the collection's (`itemToString`), and `SelectLevels` ignores it.

**The composition API** (UI SDK's names) is for a window written by hand, flat lists only:

```tsx
const { items, size, virtualizer } = useVirtualizer({
  count: () => all.length,
  estimate: () => 33,
});
const handleHighlight = (_value: string | null, details: ListHighlightDetails) =>
  virtualizer.scrollToIndex(details.index);
const renderWindow = ({ items: visible }: { items: SelectDataItem[] }) => (
  <div className='relative shrink-0' style={{ height: size }}>
    {items.map(row => {
      const item = visible[row.index];
      return item && (
        <SelectOption
          key={row.key}
          item={item}
          index={row.index}
          style={{ position: 'absolute', insetInline: 0, top: row.start }}
        >
          …
        </SelectOption>
      );
    })}
  </div>
);

<Select collection={collection} onHighlight={handleHighlight}>
  <SelectButton />
  <SelectPositioner>
    <SelectContent viewportRef={virtualizer.connect} contentClassName='h-auto min-h-full'>
      {renderWindow}
    </SelectContent>
  </SelectPositioner>
</Select>
```

- `onHighlight(value, { index, event? })` (`ListHighlightDetails`) runs after a highlight from
  the keyboard, typeahead, a filter or an open lands, and after a controlled `highlightedValue`
  changes. It does not run on a pointer move or on a move `onHighlightChange` canceled. `index`
  counts in the visible list (the flat list, the search results or the level); it is `-1` for
  `null` or a key that is not in it.
- `SelectOption index` sets `aria-posinset` / `aria-setsize` and switches the open list to data
  order: the arrows, Home / End, the page keys and typeahead walk the data, mounted or not.
- `SelectContent`'s children as a function get `{ items }`: the visible items in order, the
  filtered ones while a search runs.
- `SelectContent viewportRef` is the scroller. `contentClassName` merges after the options'
  `flex flex-col gap-1`; `h-auto min-h-full` lets the scroll area's thumb see the tall sizer (R94).
- Nested levels are windowed by the `virtual` prop only: each panel is `SelectLevels`' own
  scroller, and there is no per-panel ref (R92).

Unlike a non-virtual Select:

- `aria-activedescendant` names the highlighted row only once it is mounted (R84).
- A highlighted row that only scrolled out keeps the highlight; a search that hides it moves the
  highlight to the first match, reason `'item-removed'` (R88).
- Groups and separators are not windowed: the rows are flat (R91).
- Rows sit at `position: absolute` with `style={{ top }}` in a sizer with `style={{ height }}`,
  the lab's one inline style (R93).
- The window never reaches past the browser window (a popup's scroller has no height until it is
  positioned), and rows are measured by their layout box, not their rect (the open's zoom-in
  scales it).

## Infinite scroll

Paged loading as UI SDK's (`onLoadMore` and `status`; lab-only, no DS oracle). The kernel's
`createLoadMore` gate pages the top list, or the search list while a search runs. Story:
`InfiniteScroll` (10 000 items, 50 a page, `virtual`).

```tsx
const pages = useAsyncOptions(fetchPage, { immediate: true }); // @wallarm-org/behaviors/react
const collection = createListCollection({ items: pages.items });

<Select collection={collection} virtual status={pages.status} onLoadMore={pages.loadMore}>
  <SelectButton />
  <SelectPositioner>
    <SelectContent />
  </SelectPositioner>
</Select>
```

- `onLoadMore` runs once per page: when the highlight lands on the last enabled row (the keys, the
  pointer, a controlled highlight), when End or ArrowDown presses against it, or when the list's
  scroller comes within 40 px of its end. It never runs while `status` is `loading`, and runs
  again at the same row count and last row only after an `error`. A count that drops, or a list
  that lands on the asked count with another last row (a new query's page 0), re-arms it.
- The scroller that pages is marked `data-load-more`: the flat `SelectContent` viewport, or the
  top `SelectLevels` panel (its search list too). Scrolling a deeper panel never pages (R103).
- `status: 'loading'` sets `aria-busy` on the listbox (and the top level's group), shows three
  outline rows after the last row (after the window's sizer with `virtual`), `{select}--loading-more`,
  and hides `SelectEmptyState` / `SelectLevelEmpty`. `status: 'error'` shows `Couldn’t load` and
  a ghost Retry, `{select}--load-error` and `{select}--load-more-retry` (its own id, so it never
  collides with a lazy level's `{select}--retry`); Retry asks for the page again.
  Both rows are FilterCascadeLevel's lazy-level rows, and neither is an option.
- The kernel announces `Loading` and `Couldn’t load more.` politely while the list is open (R108).
- `aria-setsize` is the number of loaded rows, as in UI SDK (R113).

## Server search

The server filters, as UI SDK's `filter={false}` with `useAsyncOptions` (lab-only, no DS oracle).
Story: `AsyncSearch` (10 000 items, a fake server with latency, 50 a page, `virtual`).

```tsx
const results = useAsyncOptions(searchServer, { immediate: true }); // @wallarm-org/behaviors/react
const collection = createListCollection({ items: results.items });
const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection, {
  filter: false,
});
const handleSearchChange = (query: string) => {
  onSearchChange(query);
  results.setQuery(query);
};

<Select collection={filteredCollection} virtual status={results.status} onLoadMore={results.loadMore}>
  <SelectButton />
  <SelectPositioner>
    <SelectHeader>
      <SelectSearchInput value={searchValue} onValueChange={handleSearchChange} />
    </SelectHeader>
    <SelectContent />
  </SelectPositioner>
</Select>
```

- `filter: false` returns the collection unfiltered (the same `items`), so the rows are the
  server's answer as it sent it. `filterFn` is not called.
- The search runs on the top list even with nested items (`searchIn` is ignored, R106): the kernel's
  path search never filters the server's results again, and branches keep opening their levels.
- The field always renders: `searchThreshold` is ignored, as a server search is always searchable.
- `useAsyncOptions` waits 200 ms after the last key, drops every answer but the latest, and keeps
  the old results while the next ones load; its `status` drives `aria-busy` and the status rows,
  and `loadMore` pages the results (see Infinite scroll).

## Behavior that differs from Ark (oracle bugs, not copied)

- **A parent row's `data-value` is the lab's own per-branch parent key** (R27), not FilterCascade's
  (`production-us,__filter-cascade-parent__`). `data-type` matches (`leaf` on the parent row).

- **The highlight scrolls into view**, on open and on every keyboard move (not under the pointer),
  as Zag intends. DS never scrolls: Zag scrolls the content, and in the DS only the ScrollArea
  viewport inside it scrolls.
- **R85: PageUp / PageDown go to the first / last row of the open list**, virtual or not (UI SDK
  `select-keyboard.ts`). DS Select ignores them (L5). In the search field Home and End stay the
  caret's, while PageUp / PageDown still move the highlight.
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
- **R44: a loading or failed level keeps its parent row.** FilterCascade replaces the whole level
  body with the skeleton or error row, parent row included, while Zag has already highlighted that
  row, so `aria-activedescendant` names a node that is not in the page (ArrowRight on a loading
  branch, or on a failed one). The lab draws the parent row above the skeleton and error rows.
- **A click on a fresh branch loads once** (L1c). FilterCascade's dedupe reads a stale `loaded`
  closure, so the hover and the click call `loadChildren` twice.
- **Retry is `type="button"` and keeps the focus in the list** (E1, E2). FilterCascade's is a
  submit button, and its focus drops to the body once the row unmounts, so the arrows go dead (E3).
- **E4: after ArrowRight on a failed branch, Enter picks it from a row on screen.** Enter on the
  failed branch itself picks nothing, in both. ArrowRight then highlights the parent row, which the
  lab keeps above the error row (R44), so Enter picks the branch from it. FilterCascade's ArrowRight
  highlights its unmounted parent row, and Enter picks the branch unseen (an oracle bug).
- **R45: `aria-busy` is on the level** (`role=group`); FilterCascade's is on an inner `div`.
- **A next panel stays inside the window, and follows its opener as panels scroll** (54a53457).
  FilterCascade lines each next panel up with its opener without a clamp, so an opener near the
  window's bottom pushes the panel off screen and gives the page a scrollbar; and it aligns only
  after a render, so a wheel over the previous panel leaves the next one where it was. The lab
  clamps the offset to the window (8 px padding) and re-aligns on any panel scroll.
- **R53: no pill trigger.** The lab stories use `SelectButton`: the value text names the picked
  item (`Delta checkout`), not FilterCascade's path pill, and `FilterCascadeClear` (Backspace clear)
  has no lab part. A disabled trigger is `SelectButton`'s (opacity, `aria-disabled`).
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

Kept as measured: a tag's close button removes its value and the click still bubbles to the
`SelectInput`, which opens; the clear icon clears without opening. Tab stops as Ark's: a list
that scrolls with no stop inside is a Tab stop after the list, as Chromium makes Ark's ScrollArea
viewport keyboard-focusable (measured in Chromium only; Firefox and Safari not checked); a stop
that refuses focus is skipped, so Tab never traps.

## Look

- The scroll area is the lab `ScrollArea` (`ScrollArea/API.md`, root slot `select-list`,
  `tabStop={false}`); Ark's `[data-part=thumb]` selectors on the List read as the lab ScrollArea's.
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

## Migration (`MIGRATION.md` → `select-api`)

| Today | Lab |
| --- | --- |
| `import { createListCollection } from '@ark-ui/react/collection'` (or `components/Select`) | `createListCollection` from the lab Select (same `items`, `itemToString`, `groupBy`, `isItemDisabled`; `items`, `size`, `firstValue`, `group()`, `filter()`) |
| `value={['react']}`, `defaultValue={['react']}` (single) | `value='react'`, `defaultValue='react'`; `null` for none |
| `multiple value={['a', 'b']}` | unchanged (`string[]`) |
| `onValueChange={({ value, items }) => …}` | `onValueChange={(value, details) => …}`; `details.cancel()` keeps the old value; there is no `items`: use `collection.find(value)` (any depth) |
| `onOpenChange={({ open }) => …}` | `onOpenChange={(open, details) => …}`; `details.cancel()` vetoes |
| `onHighlightChange={({ highlightedValue }) => …}` | `onHighlightChange={(value, details) => …}` |
| `defaultHighlightedValue` | kept (R206) |
| `highlightedValue={null}`: uncontrolled | `null` is controlled with nothing highlighted; `undefined` is uncontrolled |
| `SelectButton as` (DS Button's polymorphism) | removed (§8, R223) |
| `SelectSearchInput onChange={fn}`, `onClear` | `onValueChange={fn}` (`(value, details)`); `onClear` removed: `details.reason === 'clear-press'` (`select-api` #4, R205) |
| `FilterCascadeCheckboxItem onCheckedChange={(checked) => …}` | `SelectCheckboxItem onCheckedChange={(checked, details) => …}`, reason `press` |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`; same names for what DS passes: `placement`, `sameWidth`, `offset`, `gutter`) |
| `FilterCascade` (nested) | `Select` with `children` in the items and `SelectLevels`; `valueMode: 'path'` for FilterCascade's `string[]` value |
| `createFilterCascadeCollection({ hasChildren })` + `loadChildren={(item, path) => …}` | `createListCollection({ hasChildren })` + `loadChildren={(item, path, { signal }) => …}` on `Select` (`valueMode: 'path'` for deep values, R47) |
| `parentLabel` | unchanged, on `Select` |
| a custom value next to the options (FilterCascade has none) | `isContent` on the collection, `SelectLevels renderContent` and `SelectContentLevel toValue` (Content levels) |
| `searchIn`, `searchThreshold` on `FilterCascade` | `useSelectSearch(collection, { searchIn, searchThreshold })` (threshold default 8 nested, as FilterCascade's) |
| `FilterCascadeLevels` (render function of a level) | `SelectLevels children={level => …}` |
| `FilterCascadeItems`, `FilterCascadeItem item={…}`, `FilterCascadeParentItem` | `SelectLevelItems` (its `filter` / `children` get the row's `PathNode`, not FilterCascade's entry), `SelectLevelItem node={…}`, `SelectLevelParentItem` |
| `FilterCascadeGroupLabel`, `FilterCascadeEmpty` | `SelectLevelGroupLabel`, `SelectLevelEmpty` (or `SelectLevels empty`) |
| `FilterCascadeSection`, `FilterCascadeCheckboxItem` | `SelectSection`, `SelectCheckboxItem`, through `SelectLevels footer` |
| `FilterCascadeTrigger`, `FilterCascadeClear` | none yet (R53): `SelectButton` and `SelectClearTrigger` |
| `invalid` / `disabled` / `required` / `readOnly` from `<Field>` | the same from the lab `Field` (`Lab/Field`); a Field's `disabled` now applies |
| `ids`, `onSelect`, `loopFocus`, `onInteractOutside`… | gone (see Dropped) |
| `SelectPositioner contentProps={{ id }}` | gone: the kernel sets it; locate by `data-testid` |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`select-trigger`, `select-item`, `select-list`…) and state attributes |
| nests with Ark overlays (one Zag layer stack) | does not, until every DS overlay moves (spec step 3 §4) |
