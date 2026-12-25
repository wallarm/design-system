# Lab Listbox — API sketch

A new widget (no DS listbox; `Select` draws its options inside an Ark popup) on the behaviors
`listbox` primitive: a named `role="listbox"` of `role="option"`s that stays on the page. One tab
stop through `createRovingFocus` with typeahead (no `aria-activedescendant`), the selection through
`createSelection` (single, or multiple with Shift ranges). Options, groups, group labels,
separators, hints and indicators look 1:1 like `components/Select`'s `SelectOption*`,
`SelectGroup*` and `SelectSeparator` (the shared `dropdownMenuItemVariants` /
`dropdownMenuLabelVariants` recipes, the rest copied). No Ark/Zag type or import; flat named
exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Listbox` | `div` `role="listbox"` | `listbox` | `{id}` |
| `ListboxItem` | `div` `role="option"` (the interactive node: `ref` and every prop) | `listbox-item` | `{id}` or `{list}--option` |
| `ListboxLabel` | `span`, the option's text | `listbox-item-text` | `{list}--option-text` |
| `ListboxDescription` | `span`, a second line | `listbox-item-description` | `{list}--option-description` |
| `ListboxHint` | `span`, right-side text (a count) | `listbox-item-hint` | `{id}` or `{list}--option-hint` |
| `ListboxIndicator` | a placing `div` (test id) around the mark `div` (`aria-hidden`; `ref` and props): a check (single, always mounted, faded and scaled out with `data-state="unchecked"`) or a `Checkmark` (multiple, always shown) | `listbox-item-indicator` (the mark) | `{list}--option-indicator` (on the wrapper, as today) |
| `ListboxGroup` | `div` `role="group"`, labelled by its label | `listbox-group` | `{id}` or `{list}--group` |
| `ListboxGroupLabel` | `div` | `listbox-group-label` | `{id}` or `{list}--group-label` |
| `ListboxSeparator` | `hr` `role="none"` (decorative; a listbox owns only options and groups) | `listbox-separator` | `{list}--separator` |

State attributes: the listbox has `aria-orientation`, `aria-multiselectable`, `aria-disabled`,
`data-orientation`, `data-disabled`; each option `aria-selected`, `data-state="checked" |
"unchecked"` (as Ark), `data-disabled` + `aria-disabled`; label and description repeat their
option's `data-state` / `data-disabled`, the indicator its `data-state` (as Ark's item parts).

## Props

```ts
type ListboxValueChangeReason = 'item-press' | 'list-navigation' | 'imperative'; // a press; Ctrl/Cmd+A; an agent's setValue
type ListboxValueChangeDetails = ChangeDetails<ListboxValueChangeReason>; // reason, event, cancel()
type ListboxHighlightDetails = ListHighlightDetails;                   // { index, event? }

type ListboxValueProps =
  | {
      multiple?: false;
      value?: string | null;            // the selected option; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: ListboxValueChangeDetails) => void;
      deselectable?: boolean;           // default false: pressing the selected option clears it
    }
  | {
      multiple: true;                   // any set; Shift extends a range, Ctrl/Cmd+A selects all
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ListboxValueChangeDetails) => void;
      deselectable?: never;             // multiple always toggles
    };

type ListboxProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  ListboxValueProps & {
    disabled?: boolean;                       // disables every option
    orientation?: 'horizontal' | 'vertical';  // default vertical: which arrows move
    loop?: boolean;                           // default false: arrows stop at the ends
    asChild?: boolean;
    items?: ListboxItemData[];          // every option as data (see Virtualization)
    onHighlight?: (value: string, details: ListboxHighlightDetails) => void;
    virtual?: boolean | VirtualOptions; // the turnkey window (vertical only)
    onLoadMore?: () => void;            // the next page (see Infinite scroll)
    status?: 'idle' | 'loading' | 'error'; // the paged list's; default 'idle'
    children?: ReactNode | ((state: { items: ListboxItemData[] }) => ReactNode);
  };

type ListboxItemData = { value: string; label?: string; disabled?: boolean; description?: string }; // label defaults to value

interface ListboxItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string;                                  // its key in the value
  disabled?: boolean;
  variant?: 'default' | 'brand' | 'destructive';  // SelectOption's
  asChild?: boolean;
  index?: number;                                 // its place in `items`: aria-posinset / setsize
}

// Each of these: ComponentPropsWithRef<host> & TestableProps & { asChild?: boolean }
type ListboxLabelProps;        // span
type ListboxDescriptionProps;  // span
type ListboxHintProps;         // span
type ListboxIndicatorProps;    // div
type ListboxGroupProps;        // div
type ListboxGroupLabelProps;   // div
type ListboxSeparatorProps;    // hr
```

Rules (spec §5.6): `value` / `defaultValue` / `onValueChange` (1); `(value, details)` with
`cancel()` (2); `multiple` absent → `string | null`, `multiple` → `string[]`, a discriminated union
(3); only DS/behaviors and DOM types (4); `Listbox` + `ListboxItem` / `Label` / `Description` /
`Indicator` / `Group` / `Separator`, flat, plus `ListboxHint` and `ListboxGroupLabel` for today's
`SelectOptionHint` / `SelectGroupLabel`; `disabled` on `Listbox` and `ListboxItem` (5); `ref` and
consumer props on the `role="option"` (6); `asChild`, `className`, `style` on every part (7);
styling keys on `data-slot`, `data-state`, `data-disabled`, `aria-selected` (8); `multiple`,
`deselectable`, `orientation`, `loop`, `variant` are props (9); test ids cascade as today's Select
(`--option`, `--option-text`, …) so locators keep working (10).

A `reason` on `onHighlight` and `onLoadMore(details)` are deferred, additive (R214).

## Virtualization

No DS listbox, so no oracle: this follows UI SDK's listbox engine and virtual list. Stories:
`Virtualized` (multiple, controlled, a `{n} selected` count) and `VirtualizedMeasured` (rows of one
to four lines), both lab-only over 10 000 items.

**Data mode.** `items` lists every option in order; the keys, typeahead, Shift ranges and
Ctrl/Cmd+A run over it, mounted or not. Focus on an unmounted option waits until it mounts
(`onHighlight` scrolls it in first). An option that only scrolled out stays in the list: focus
recovery and the tab stop move only when its key leaves `items` (R88). Without children each item renders as a default
row (label, description, indicator).

**The `virtual` prop**, with `items` and no children, renders only the rows in view:

```tsx
<Listbox aria-label='Items' multiple items={items} value={value} onValueChange={setValue}
  virtual className='max-h-320' />
```

- The Listbox becomes the scroller (`relative overflow-y-auto`): give it a max height.
- `estimate` defaults to 33 px (a row and the list's `gap-1`, row L1), `overscan` to 4. Every
  rendered row is measured, so rows with descriptions take their height (`VirtualizedMeasured`).
- The tab stop's row stays rendered wherever the list scrolls, so Tab always enters on it (R89).
- Without `items`, with children, or with `orientation='horizontal'` (the window stacks rows
  vertically), `virtual` gives a dev warning and renders every row.
- **`findable: true`** (UI SDK's `findable`, story `FindInPage`): the browser's find (Ctrl/Cmd+F)
  also matches the rows out of view, through `hidden="until-found"` stand-ins in a wrapper around
  the window's sizer (`data-slot='virtual-find'`, R109). Each default row's label renders empty
  and the window fills it, so a match highlights the row's own text (R111). A match scrolls its
  row to the middle and gives its row box `data-found` until the next press or key in the list;
  there is no found style (R112). Chromium only (`onbeforematch`); elsewhere the labels just hold
  their text. The module loads lazily on the first findable connect.

**The composition API** (UI SDK's): children as a function get `{ items }`; render the ones in
your window (`useVirtualizer` from `@wallarm-org/behaviors/react`, `ref={virtualizer.connect}` on
the Listbox, which you make the scroller with `relative overflow-y-auto` and a max height) as
`ListboxItem`s with their `index`, and scroll from `onHighlight`:

```tsx
const handleHighlight = (_value: string, details: ListboxHighlightDetails) =>
  virtualizer.scrollToIndex(details.index);
const renderWindow = ({ items }: { items: ListboxItemData[] }) => (
  <div className='relative shrink-0' style={{ height: size }}>
    {rows.map(row => {
      const item = items[row.index];
      return item && (
        <ListboxItem key={row.key} value={item.value} index={row.index}
          style={{ position: 'absolute', insetInline: 0, top: row.start }}>…</ListboxItem>
      );
    })}
  </div>
);
```

- `onHighlight(value, { index, event? })` runs on every non-pointer focus move, pending ones
  included, virtual or not; `index` is the option's place in `items` (in DOM order without them).
- In data mode the keys read `disabled` from the data (`items[].disabled`), while the row's
  `tabIndex` and `aria-disabled` come from `ListboxItem disabled`: keep the two the same. An
  `index` without `items` sets `aria-posinset` but no `aria-setsize`.

Unlike a non-virtual Listbox: groups and separators are not windowed, the rows are flat (R91);
rows sit at `position: absolute` with `style={{ top }}` in a sizer with `style={{ height }}` (R93).
Virtual or not, PageUp / PageDown move focus ±10 options (UI SDK's `PAGE`, R85).

## Infinite scroll

Paged loading as on the lab Select (UI SDK's `onLoadMore` and `status`; UI SDK's Listbox has
neither, no DS oracle). One kernel `createLoadMore` gate per Listbox. Story: `InfiniteScroll`
(10 000 options, 50 a page, `virtual`).

```tsx
const pages = useAsyncOptions(fetchPage, { immediate: true }); // @wallarm-org/behaviors/react

<Listbox aria-label='Items' items={pages.items} virtual className='max-h-320'
  status={pages.status} onLoadMore={pages.loadMore} />
```

- `onLoadMore` runs once per page: when focus moves onto the last enabled option by a key or
  `focus()`, when End or ArrowDown presses against it, or when the Listbox root (or a scroller inside
  it) comes within 40 px of its end. It never runs while `status` is `loading`, and runs again at
  the same count and last row only after an `error`. A click on the last option does not page.
- **Scroll paging needs `virtual` or a scrolling root** (`overflow-y-auto` and a max height): the
  listener sits on the root, so a page that scrolls an ancestor only pages by the keys.
- `status: 'loading'` sets `aria-busy` on the listbox and shows three outline rows after the last
  option (after the window's sizer with `virtual`), `{id}--loading-more`. `status: 'error'` shows
  `Couldn’t load` and a ghost Retry, `{id}--load-error` and `{id}--load-more-retry`; Retry calls `onLoadMore`
  and moves focus to the tab stop. Both rows are FilterCascadeLevel's lazy-level rows (the lab
  Select's), and neither is an option nor counts in `aria-setsize`.
- The kernel announces `Loading` and `Couldn’t load more.` politely (R108).
- With `asChild` the child is the listbox, so the status rows have no place: draw your own.

## Usage

```tsx
const [framework, setFramework] = useState<string | null>('react');
const [skills, setSkills] = useState<string[]>([]);

<Listbox aria-label='Framework' value={framework} onValueChange={setFramework}>
  <ListboxItem value='react' data-analytics-id='PICK_REACT'>
    <ListboxLabel>React</ListboxLabel>
    <ListboxIndicator />
  </ListboxItem>
  <ListboxItem value='vue' disabled>
    <ListboxLabel>Vue</ListboxLabel>
    <ListboxIndicator />
  </ListboxItem>
</Listbox>

<Listbox aria-label='Skills' multiple value={skills} onValueChange={setSkills}>
  <ListboxGroup>
    <ListboxGroupLabel>Frontend</ListboxGroupLabel>
    <ListboxItem value='react'>
      <LayoutGrid />
      <ListboxLabel>React</ListboxLabel>
      <ListboxDescription>A UI library</ListboxDescription>
      <ListboxHint>12</ListboxHint>
      <ListboxIndicator />
    </ListboxItem>
  </ListboxGroup>
  <ListboxSeparator />
  …
</Listbox>
```

## Migration (today → lab)

New widget: there is no DS `Listbox`. The options of a `Select` move like this when the list is
shown on the page instead of in a popup:

| Today (`Select` options) | Lab |
| --- | --- |
| `createListCollection({ items, isItemDisabled, groupBy })` + `collection` | gone: the options are the children; `disabled` per `ListboxItem`, groups are `ListboxGroup`s |
| `value` / `defaultValue` (`string[]`, also for single) | `value` / `defaultValue`: `string \| null`, or `string[]` with `multiple` |
| `onValueChange({ value, items })` (Ark details) | `onValueChange(value, details)` — `details.event`, `details.cancel()` vetoes |
| `multiple`, `disabled`, `deselectable`, `loopFocus` | `multiple`, `disabled`, `deselectable`, `loop` |
| `SelectOption item={item}` | `ListboxItem value='…'` |
| `SelectOption variant` | `ListboxItem variant` |
| `SelectOption` props (Ark `ItemProps`) → the option `div` | `ListboxItem` props → the `role="option"` (`ref`, `className`, `style`, `asChild` new) |
| `SelectOptionText` | `ListboxLabel` (`className`, `asChild` new) |
| `SelectOptionDescription` | `ListboxDescription` |
| `SelectOptionHint` | `ListboxHint` |
| `SelectOptionIndicator` | `ListboxIndicator` (check when single, `Checkmark` when multiple, as today) |
| `SelectGroup`, `SelectGroupLabel` | `ListboxGroup`, `ListboxGroupLabel`; the group is labelled by its label |
| `SelectSeparator` (`hr`) | `ListboxSeparator` (`hr role="none"`) |
| `SelectContent` / `SelectPositioner` / `SelectButton` / `SelectInput` / search / footer / clear trigger / `SelectValueIcon` | out of scope: the popup and trigger come with the lab Select (spec step 4) |
| highlight follows the pointer and the keyboard (`data-highlighted`), focus stays on the trigger | focus moves to the option (roving); the hover/focus look is the recipe's `hover:` / `focus:` |
| test ids `{id}--option`, `--option-text`, `--option-description`, `--option-hint`, `--option-indicator`, `--group`, `--group-label`, `--separator` (`{id}--content--option…` inside `SelectContent`) | same suffixes on the listbox's id: `{id}--option`, … (no content part in between) |
| `SelectGroup data-slot` override | gone: `data-slot` is the kernel's (`listbox-group`) |
| `data-scope` / `data-part` / Zag ids | gone; style on `data-slot` and state attributes |

## Not covered (kept for later)

- No form participation (Select's hidden `<select>`): add a `name` and a hidden input when a form
  needs a page listbox.
- No `aria-activedescendant` mode: roving focus moves focus into the options, so a window keeps
  the tab stop's row rendered (R89) and focus waits for an unmounted option to mount.
- The Tab stop on entry is the first key of `value` (as ToggleGroup), not the first selected
  option in document order (APG multi-select).
