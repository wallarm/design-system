# Lab TreeView — API sketch

TreeView on the behaviors `tree` primitive (roles of APG `tree`, keys of today's TreeView: each
branch, or each selectable row, is a tab stop; Enter/Space press it, Right/Left open and close a
branch, and a key a row doesn't take goes on to its ancestors), open branches through
`createDisclosure`, the selection through `createSelection`, optional tri-state
checks through `toggleTreeChecked` / `treeCheckedStates`. Styled 1:1 like the hand-written
`components/TreeView` (rows, rails, toggle, collapse). Composed like today: nested `TreeViewItem`s
are the subtree. No Ark/Zag type or import; flat named exports only.

## Parts

The `data-slot` values stay `tree-view-*`: look parity pairs them with today's TreeView slots.

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `TreeView` | `div` `role="tree"` | `tree-view` | `{id}` |
| `TreeViewItem` | `div` `role="treeitem"` (the interactive node: `ref` and every prop but `className`) | `tree-view-item` | `{id}` or `{tree}--item` |
| ↳ row (internal) | `div`, the drawn row; `className` lands here, as today | `tree-view-row` | `{tree}--row` (new) |
| ↳ toggle (internal) | `button` `tabIndex=-1`, `aria-label` Expand / Collapse | `tree-view-toggle` | `{tree}--toggle` |
| ↳ group (internal) | `div` `role="group"`, the collapsing subtree (`inert` while closed) | `tree-view-group` | `{tree}--group` |
| ↳ spacer (internal) | `span` `aria-hidden`, a leaf's place for the toggle | `tree-view-toggle-spacer` | `{tree}--toggle-spacer` (new) |
| `TreeViewCheckbox` | `div` `role="checkbox"` (a tab stop, `aria-checked`), drawn like the Checkbox root around a `Checkmark` (`tree-view-checkbox-indicator`) | `tree-view-checkbox` | `{id}` or `{tree}--checkbox` |

Rails (`tree-view-rail`), the indented content (`tree-view-left`) and the empty state
(`tree-view-empty`, "No results") are drawn as today.

State attributes: the tree has `aria-multiselectable`, `aria-disabled`; each item `aria-expanded`
(branches), `aria-selected` (selectable tree, enabled row not opted out), `aria-disabled`; the row `data-state="open" |
"closed"` (branches), `data-selected="true"`, `data-disabled="true"` (as today's row); the group
`data-state` and `inert` while closed; the checkbox `aria-checked` (`true` / `false` / `mixed`), `data-state="checked" | "unchecked" |
"indeterminate"` and `data-disabled`.

## Props

```ts
type TreeViewValueChangeReason = 'item-press';
type TreeViewValueChangeDetails = ChangeDetails<TreeViewValueChangeReason>;     // reason, event, cancel()
type TreeViewCheckedChangeReason = 'item-press';
type TreeViewCheckedChangeDetails = ChangeDetails<TreeViewCheckedChangeReason>;
type TreeViewExpandedChangeReason = TreeExpandReason; // 'trigger-press' | 'list-navigation' | 'find-in-page' | 'imperative' (DisclosureReason) | 'item-press'
type TreeViewExpandedChangeDetails = ChangeDetails<TreeViewExpandedChangeReason>;
type TreeViewHighlightDetails = ListHighlightDetails;                        // { index, event? }

type TreeViewValueProps =
  | {
      multiple?: false;
      value?: string | null;          // the selected item; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: TreeViewValueChangeDetails) => void;
    }
  | {
      multiple: true;                 // any set; each press toggles its row
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeViewValueChangeDetails) => void;
    };

type TreeViewProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  TreeViewValueProps & {
    selectable?: boolean;               // rows select on press (else a branch row toggles)
    expanded?: string[];                // the open branches, by item value
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[], details: TreeViewExpandedChangeDetails) => void;
    checked?: string[];                 // the checked items (see checkStrategy)
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeViewCheckedChangeDetails) => void;
    checkStrategy?: TreeCheckStrategy;  // 'leaf' (default) | 'trunk' | 'branch' | 'independent'
    disabled?: boolean;                 // disables every item
    items?: TreeItemData[];             // flat mode (see Virtualization)
    onHighlight?: (value: string, details: TreeViewHighlightDetails) => void;
    virtual?: boolean | VirtualOptions; // flat mode's turnkey window
    onLoadMore?: () => void;            // flat mode: the next page of root rows (see Infinite scroll)
    status?: 'idle' | 'loading' | 'error'; // the paged list's; default 'idle'
  };

interface TreeViewItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string;          // its key in value / expanded / checked
  disabled?: boolean;
  expandable?: boolean;   // a branch even before its children are known (they load on open)
  selectable?: boolean;   // false: a selectable tree can't select this row (a folder of files)
  children?: ReactNode;   // row content, then nested TreeViewItems (the subtree)
}

interface TreeViewCheckboxProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}
```

Rules (spec §5.6): three triads — `value` (selection), `expanded` (open branches), `checked` (1);
`(value, details)` with `cancel()` (2); `multiple` absent → `string | null`, `multiple` →
`string[]`, a discriminated union (3); only DS/behaviors (`ChangeDetails`, `TreeCheckStrategy`)
and DOM types (4); `TreeView` + `TreeViewItem`, flat; `disabled` on `TreeView` and
`TreeViewItem` (5); `ref` and consumer props on the `role="treeitem"` (6); `className` and `style`
pass through, `asChild` on `TreeViewCheckbox` — not on `TreeView` (it adds the empty state) or
`TreeViewItem` (its children are the row content and the subtree, which it lays out) (7);
styling keys on `data-slot`, `data-state`, `data-selected`, `data-disabled`, `aria-*` (8);
`selectable`, `multiple`, `checkStrategy`, `expandable` are props (9); test ids cascade as today
(`--item`, `--toggle`, `--group`), plus `--row`, `--toggle-spacer` and `--checkbox` (10).

`TreeViewExpandedChangeReason` holds `imperative` (an agent's `setExpanded` / `current`) and `find-in-page` (the browser opened a folded branch); the other unions do not.
A `reason` on `onHighlight` and `onLoadMore(details)` are deferred, additive (R214).

## Virtualization

Today's TreeView has no flat mode and no window, so there is no oracle: the flat mode and its window
follow UI SDK's tree (`tree-api.ts`) and virtual list. Story: `Virtualized` (lab-only, 100 folders
of 100 files).

**Flat mode.** `items` (`TreeItemData[]`, UI SDK's: `value`, `label`, `disabled`, `children`)
holds the whole tree, and the rows are siblings, never nested `TreeViewItem`s (a nested one gives a dev
warning). It keys UI SDK's way, not today's (R87): one tab stop, Up / Down / Home / End, Right /
Left, `*` and typeahead over `visibleTreeRows(items, expanded)`, mounted or not; Enter and Space
activate. No page keys (UI SDK's tree has none). Collapsed children unmount, there is no `group`
slot, and the check cascade runs over the data. A disabled row still takes focus, as in UI SDK.
With `TreeViewCheckbox` rows it's an APG checkbox tree: Space checks the row, the treeitem carries
`aria-checked`, and the checkbox and toggle are `aria-hidden` with no tab stop.

**The `virtual` prop**, in flat mode with no children, renders only the rows in view, each its
item's label:

```tsx
<TreeView aria-label='Files' items={folders} defaultExpanded={['folder-1']} virtual className='max-h-320' />
```

- The TreeView becomes the scroller (`relative overflow-y-auto`): give it a max height.
- `estimate` defaults to 28 px (a row; the tree has no gap, row L1), `overscan` to 4.
- The tab stop's row stays rendered wherever the tree scrolls, so Tab always enters on it (R89).
- Without `items`, or with children, `virtual` gives a dev warning and renders every row.
- **`findable: true`** (UI SDK's `findable`, story `FindInPage`): the browser's find (Ctrl/Cmd+F)
  also matches the rows out of view (the visible rows: collapsed children
  are not rows), through `hidden="until-found"` stand-ins in a wrapper around
  the window's sizer (`data-slot='virtual-find'`, R109). Each default row's label renders empty
  and the window fills it, so a match highlights the row's own text (R111). A match scrolls its
  row to the middle and gives its row box `data-found` until the next press or key in the list;
  there is no found style (R112). Chromium only (`onbeforematch`); elsewhere the labels just hold
  their text. The module loads lazily on the first findable connect.

**The composition API** (UI SDK's): render the rows of `visibleTreeRows(items, expanded)` yourself
as sibling `TreeViewItem`s inside your own window (`useVirtualizer` from `@wallarm-org/behaviors/react`
with `ref={virtualizer.connect}` on the scroller), and scroll it from `onHighlight`:

```tsx
const handleHighlight = (_value: string, details: TreeViewHighlightDetails) =>
  virtualizer.scrollToIndex(details.index);

<TreeView aria-label='Files' items={items} expanded={expanded} onExpandedChange={setExpanded}
  onHighlight={handleHighlight}>
  {/* visibleTreeRows(items, expanded) in view, each <TreeViewItem value={row.item.value}> */}
</TreeView>
```

`onHighlight(value, { index })` runs on every non-pointer focus move, pending ones included;
`index` counts in the visible rows. A row's level and branch come from the data.

Unlike the nested TreeView: no groups, rows are flat (R91); rows sit at `position: absolute` with
`style={{ top }}` in a sizer with `style={{ height }}` (R93).

## Infinite scroll

Paged root rows as on the lab Select (UI SDK's `onLoadMore` and `status`; UI SDK's Tree has
neither, no DS oracle). Flat mode only (`items`): pages append root rows, and the gate counts
them, so opening or closing a branch never re-arms it. In nested mode `onLoadMore` is ignored with
a dev warning (once per mount); `status` still draws the rows, the error row without a Retry. Story: `InfiniteScroll` (1 000
folders of 10 files, 50 a page, `virtual`).

```tsx
const pages = useAsyncOptions(fetchPage, { immediate: true }); // @wallarm-org/behaviors/react

<TreeView aria-label='Folders' items={pages.items} virtual className='max-h-320'
  status={pages.status} onLoadMore={pages.loadMore} />
```

- `onLoadMore` runs once per page: when focus moves onto the last visible row by a key or
  `focus()`, when End or ArrowDown presses against it, or when the TreeView root (or a scroller inside
  it) comes within 40 px of its end. It never runs while `status` is `loading`, and runs again at
  the same count and last row only after an `error`. A click on the last row does not page.
- **Scroll paging needs `virtual` or a scrolling root** (`overflow-y-auto` and a max height): the
  listener sits on the root, so a page that scrolls an ancestor only pages by the keys.
- `status: 'loading'` sets `aria-busy` on the tree, hides `No results` and shows three outline rows
  after the last row (after the window's sizer with `virtual`), `{id}--loading-more`. `status: 'error'` shows
  `Couldn’t load` and a ghost Retry, `{id}--load-error` and `{id}--load-more-retry`; Retry calls `onLoadMore`
  and moves focus to the tab stop. Both rows are FilterCascadeLevel's lazy-level rows (the lab
  Select's), and neither is a treeitem.
- The kernel announces `Loading` and `Couldn’t load more.` politely (R108).

## Usage

```tsx
const [selected, setSelected] = useState<string | null>('button');
const [open, setOpen] = useState(['components']);
const [checked, setChecked] = useState<string[]>([]);

<TreeView
  aria-label='Files'
  selectable
  value={selected}
  onValueChange={setSelected}
  expanded={open}
  onExpandedChange={setOpen}
  checked={checked}
  onCheckedChange={setChecked}
  data-testid='files'
>
  <TreeViewItem value='components'>
    <TreeViewCheckbox />
    <Folder />
    Components
    <TreeViewItem value='button' data-analytics-id='OPEN_BUTTON'>
      <TreeViewCheckbox />
      <FileText />
      Button.tsx
    </TreeViewItem>
  </TreeViewItem>
  <TreeViewItem value='index' disabled>
    <FileText />
    index.ts
  </TreeViewItem>
</TreeView>
```

## Migration (`MIGRATION.md` → `tree-api`)

| Today | Lab |
| --- | --- |
| `TreeView`, `TreeView.Item`, `TreeViewItem` | `TreeView`, `TreeViewItem` (flat exports only; `TreeView.Item` is gone). The lab keeps the DS names: DS `Tree` is a different component (R227) |
| `TreeView selectable` | same |
| `multiSelect` | `multiple` |
| `selectedIds` / `defaultSelectedIds` (`string[]`, also for single) | `value` / `defaultValue`: `string \| null`, or `string[]` with `multiple` |
| `onSelectionChange(ids)` | `onValueChange(value, details: TreeViewValueChangeDetails)` — `details.cancel()` vetoes |
| `TreeViewItem id` (needed only to select) | `value` (required on every item: it keys selection, expansion and checks) |
| an item without `id` in a `selectable` tree (not selectable, its row doesn't press) | `TreeViewItem selectable={false}` |
| `TreeViewItem open` / `defaultOpen` / `onOpenChange(open)` per item | `TreeView expanded` / `defaultExpanded` / `onExpandedChange(expanded, details: TreeViewExpandedChangeDetails)` with item values |
| `TreeViewItem selected` (look override) | gone: the look follows `value` |
| `TreeViewItem expandable`, `disabled`, `className` (the row), `ref` and `div` props (the treeitem) | same |
| `TreeViewItem onClick` on the row | `onClick` on the treeitem (clicks in its subtree bubble to it, as in the DOM) |
| a `Checkbox` child with your own checked set and `stopPropagation` | `TreeViewCheckbox` + `TreeView checked` / `onCheckedChange` (cascading tri-state by `checkStrategy`; `'independent'` keeps today's per-row checks) |
| selectable rows and branches are each a tab stop | same |
| keys: Enter/Space activate, Right/Left open/close, others bubble to the parent row | same; Space on a `TreeViewCheckbox` checks it (today the row takes it) |
| `TREE_VIEW_INDENT_STEP` | same value, drawn the same; not exported from the lab |
| test ids `{id}`, `--item`, `--toggle`, `--group` | same; `--row`, `--toggle-spacer`, `--checkbox` new |
| the toggle `button` has `aria-label` Expand / Collapse | same |
