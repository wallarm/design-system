# Lab TreeView — API sketch

TreeView on the behaviors `treeView` primitive (APG `tree`): one tab stop through
`createRovingFocus` with typeahead, arrows / Home / End / `*` through `createTreeNavigation`, open
branches through `createDisclosure`, the selection through `createSelection`, optional tri-state
checks through `toggleTreeChecked` / `treeCheckedStates`. Styled 1:1 like the hand-written
`components/TreeView` (rows, rails, toggle, collapse). Composed like today: nested `TreeViewItem`s
are the subtree. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `TreeView` | `div` `role="tree"` | `tree-view` | `{id}` |
| `TreeViewItem` | `div` `role="treeitem"` (the interactive node: `ref` and every prop but `className`) | `tree-view-item` | `{id}` or `{tree}--item` |
| ↳ row (internal) | `div`, the drawn row; `className` lands here, as today | `tree-view-row` | `{tree}--row` (new) |
| ↳ toggle (internal) | `button` `tabIndex=-1`, `aria-label` Expand / Collapse | `tree-view-toggle` | `{tree}--toggle` |
| ↳ group (internal) | `div` `role="group"`, the collapsing subtree (`inert` while closed) | `tree-view-group` | `{tree}--group` |
| ↳ spacer (internal) | `span` `aria-hidden`, a leaf's place for the toggle | `tree-view-toggle-spacer` | `{tree}--toggle-spacer` (new) |
| `TreeViewCheckbox` | `div` `aria-hidden`, drawn like the Checkbox root around a `Checkmark` (`tree-view-checkbox-indicator`); the treeitem carries `aria-checked` | `tree-view-checkbox` | `{id}` or `{tree}--checkbox` |

Rails (`tree-view-rail`), the indented content (`tree-view-left`) and the empty state
(`tree-view-empty`, "No results") are drawn as today.

State attributes: the tree has `aria-multiselectable`, `aria-disabled`; each item `aria-expanded`
(branches), `aria-selected` (selectable tree, enabled row not opted out), `aria-checked` (with a
`TreeViewCheckbox`: `true` / `false` / `mixed`), `aria-disabled`; the row `data-state="open" |
"closed"` (branches), `data-selected="true"`, `data-disabled="true"` (as today's row); the group
`data-state` and `inert` while closed; the checkbox `data-state="checked" | "unchecked" |
"indeterminate"` and `data-disabled`.

## Props

```ts
type TreeViewSelectDetails = ChangeDetails<'item-press'>;       // reason, event, cancel()
type TreeViewExpandDetails = ChangeDetails<'trigger-press' | 'imperative'>;
type TreeViewCheckDetails = ChangeDetails<'item-press'>;

type TreeViewValueProps =
  | {
      multiple?: false;
      value?: string | null;          // the selected item; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: TreeViewSelectDetails) => void;
    }
  | {
      multiple: true;                 // any set; Shift+click extends a range
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeViewSelectDetails) => void;
    };

type TreeViewProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  TreeViewValueProps & {
    selectable?: boolean;               // rows select on press (else a branch row toggles)
    expanded?: string[];                // the open branches, by item value
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[], details: TreeViewExpandDetails) => void;
    checked?: string[];                 // the checked items (see checkStrategy)
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeViewCheckDetails) => void;
    checkStrategy?: TreeCheckStrategy;  // 'leaf' (default) | 'trunk' | 'branch' | 'independent'
    disabled?: boolean;                 // disables every item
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

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `TreeView`, `TreeView.Item` | `TreeView`, `TreeViewItem` (flat only) |
| `TreeView selectable` | same |
| `multiSelect` | `multiple` |
| `selectedIds` / `defaultSelectedIds` (`string[]`, also for single) | `value` / `defaultValue`: `string \| null`, or `string[]` with `multiple` |
| `onSelectionChange(ids)` | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `TreeViewItem id` (needed only to select) | `value` (required on every item: it keys selection, expansion and checks) |
| an item without `id` in a `selectable` tree (not selectable, its row doesn't press) | `TreeViewItem selectable={false}` |
| `TreeViewItem open` / `defaultOpen` / `onOpenChange(open)` per item | `TreeView expanded` / `defaultExpanded` / `onExpandedChange(expanded, details)` with item values |
| `TreeViewItem selected` (look override) | gone: the look follows `value` |
| `TreeViewItem expandable`, `disabled`, `className` (the row), `ref` and `div` props (the treeitem) | same |
| `TreeViewItem onClick` on the row | `onClick` on the treeitem (clicks in its subtree bubble to it, as in the DOM) |
| a `Checkbox` child with your own checked set and `stopPropagation` | `TreeViewCheckbox` + `TreeView checked` / `onCheckedChange` (cascading tri-state by `checkStrategy`; `'independent'` keeps today's per-row checks) |
| only selectable rows and branches are focusable, each a tab stop | one tab stop; every enabled shown row is reachable by arrows (APG tree) |
| keys: Enter/Space activate, Right/Left open/close | + Up/Down/Home/End, Right to the first child, Left to the parent, `*` opens siblings, typeahead; Space toggles the check of a row with a `TreeViewCheckbox` |
| `TREE_VIEW_INDENT_STEP` | same value, drawn the same; not exported from the lab |
| test ids `{id}`, `--item`, `--toggle`, `--group` | same; `--row`, `--toggle-spacer`, `--checkbox` new |
| the toggle `button` has `aria-label` Expand / Collapse | same, and `aria-hidden` (a tree owns only treeitems; the keyboard and `aria-expanded` cover it) |
