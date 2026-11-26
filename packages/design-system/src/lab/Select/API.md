# Lab Select — API sketch

Select on the behaviors `select` primitive, styled 1:1 like `components/Select`. No Ark/Zag type or
import; flat named exports only. Nested levels, `SelectApply`/`SelectCancel` and `valueMode` come in
Task 9.

## ARIA (the kernel's)

A select-only combobox, as Zag's `select`:

- The trigger is `role="combobox" aria-haspopup="listbox" aria-expanded`, with `aria-controls` while
  the content is mounted, and `aria-invalid` / `aria-required` from the root props.
- The content is `role="listbox"` with `aria-labelledby` (the trigger), `aria-activedescendant` (the
  highlighted option) and `aria-multiselectable` when `multiple`.
- Options are `role="option" aria-selected`, with `aria-disabled` when disabled. A group is
  `role="group"`, labelled by its `SelectGroupLabel` while one is mounted.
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
| `SelectContent` | the scroll area `div` | `presentation` | `select-list` | `{id}--content` (`--viewport`, `--content`, `--scrollbar`) |
| `SelectGroup` | `div` | `group` | `select-item-group` | `{id}--content--group` |
| `SelectGroupLabel` | `div` | `presentation` | `select-item-group-label` | `{id}--content--group-label` |
| `SelectOption` | `div` | `option` | `select-item` | `{id}--content--option` |
| `SelectOptionText`, `SelectOptionDescription` | `span` | — | `select-item-text` | `…--option-text`, `…--option-description` |
| `SelectOptionIndicator` | `div` > indicator `div` | — | `select-item-indicator` | `…--option-indicator` |
| `SelectSearchInput` | the `<input>` (in the `search-input` group) | — | `input` | `{id}--search-input` (on the group) |
| `SelectHeader`, `SelectFooter`, `SelectSeparator`, `SelectOptionHint`, `SelectEmptyState`, `selectFooterVariants` | the DS parts themselves (no Ark in them) | — | as the DS | as the DS |
| `createListCollection`, `useSelectSearch` | the lab collection (`collection.ts`) and the DS hook on it | — | — | — |

Drawn here, not reused, because the DS part reaches Ark:

- `SelectContent` uses the lab DropdownMenu scroll area (the DS `ScrollArea` is Ark's).
- `SelectSearchInput` is a plain `<input>` drawn with the `SearchInput` recipes (the DS `Input`
  reads Ark's Field).
- `SelectInput`'s chips are `components/OverflowList` redrawn on `useOverflowItems`, with its "+N"
  popover on the lab `Popover` (`OverflowListMore` is on Ark's).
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

type SelectProps<T extends SelectDataItem> = TestableProps & (
  | { multiple?: false; value?: string | null; defaultValue?: string | null;
      onValueChange?: (value: string | null, details: SelectChangeDetails) => void }
  | { multiple: true; value?: string[]; defaultValue?: string[];
      onValueChange?: (value: string[], details: SelectChangeDetails) => void }
) & {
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
  allowParentSelection?: boolean;     // nested levels (Task 9)
};
```

`details.cancel()` in `onValueChange` keeps the old value, and the popup stays open.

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
- **Enter and Space on a button inside the popup press that button** (a footer's See all, Cancel or
  Apply). Zag's content keymap takes them from every descendant and picks the highlighted option.

Also not the same, by the lab rules:

- `data-slot` belongs to the kernel: a consumer's `data-slot` on a part does not replace it (the DS
  test that sets one on `SelectGroup` is inverted). `SelectButtonTag` keeps the Tag's `tag`.
- A disabled `SelectInput` and its clear icon get `aria-disabled="true"` (the kernel adapter); Ark
  puts a bare `disabled` on a `div`, which does nothing.
- `onValueChange(value, details)`, `onOpenChange(open, details)`, `onHighlightChange(value,
  details)` replace Ark's object arguments.

Kept as measured: a tag's close button removes its value and the click still bubbles to the
`SelectInput`, which opens; the clear icon clears without opening; Tab stays in the popup.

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
| `onValueChange={({ value, items }) => …}` | `onValueChange={(value, details) => …}`; `details.cancel()` keeps the old value |
| `onOpenChange={({ open }) => …}` | `onOpenChange={(open, details) => …}`; `details.cancel()` vetoes |
| `onHighlightChange={({ highlightedValue }) => …}` | `onHighlightChange={(value, details) => …}` |
| `defaultHighlightedValue` | gone: `highlightedValue` + `onHighlightChange` |
| `positioning` (Ark `PositioningOptions`) | `positioning` (`PositionOptions`; same names for what DS passes: `placement`, `sameWidth`, `offset`, `gutter`) |
| `invalid` / `disabled` / `required` from `<Field>` | pass them to `Select`; `id` + `<label htmlFor>` for the name |
| `ids`, `readOnly`, `onSelect`, `loopFocus`, `onInteractOutside`… | gone (see Dropped) |
| `SelectPositioner contentProps={{ id }}` | gone: the kernel sets it; locate by `data-testid` |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`select-trigger`, `select-item`, `select-list`…) and state attributes |
| nests with Ark overlays (one Zag layer stack) | does not, until every DS overlay moves (spec step 3 §4) |
