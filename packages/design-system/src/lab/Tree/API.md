# Lab Tree — API sketch

Tree on the behaviors `tree` primitive (roles of APG `tree`, keys of today's TreeView: each
branch, or each selectable row, is a tab stop; Enter/Space press it, Right/Left open and close a
branch, and a key a row doesn't take goes on to its ancestors), open branches through
`createDisclosure`, the selection through `createSelection`, optional tri-state
checks through `toggleTreeChecked` / `treeCheckedStates`. Styled 1:1 like the hand-written
`components/TreeView` (rows, rails, toggle, collapse). Composed like today: nested `TreeItem`s
are the subtree. No Ark/Zag type or import; flat named exports only.

## Parts

The `data-slot` values stay `tree-view-*`: look parity pairs them with today's TreeView slots.

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Tree` | `div` `role="tree"` | `tree-view` | `{id}` |
| `TreeItem` | `div` `role="treeitem"` (the interactive node: `ref` and every prop but `className`) | `tree-view-item` | `{id}` or `{tree}--item` |
| ↳ row (internal) | `div`, the drawn row; `className` lands here, as today | `tree-view-row` | `{tree}--row` (new) |
| ↳ toggle (internal) | `button` `tabIndex=-1`, `aria-label` Expand / Collapse | `tree-view-toggle` | `{tree}--toggle` |
| ↳ group (internal) | `div` `role="group"`, the collapsing subtree (`inert` while closed) | `tree-view-group` | `{tree}--group` |
| ↳ spacer (internal) | `span` `aria-hidden`, a leaf's place for the toggle | `tree-view-toggle-spacer` | `{tree}--toggle-spacer` (new) |
| `TreeCheckbox` | `div` `role="checkbox"` (a tab stop, `aria-checked`), drawn like the Checkbox root around a `Checkmark` (`tree-view-checkbox-indicator`) | `tree-view-checkbox` | `{id}` or `{tree}--checkbox` |

Rails (`tree-view-rail`), the indented content (`tree-view-left`) and the empty state
(`tree-view-empty`, "No results") are drawn as today.

State attributes: the tree has `aria-multiselectable`, `aria-disabled`; each item `aria-expanded`
(branches), `aria-selected` (selectable tree, enabled row not opted out), `aria-disabled`; the row `data-state="open" |
"closed"` (branches), `data-selected="true"`, `data-disabled="true"` (as today's row); the group
`data-state` and `inert` while closed; the checkbox `aria-checked` (`true` / `false` / `mixed`), `data-state="checked" | "unchecked" |
"indeterminate"` and `data-disabled`.

## Props

```ts
type TreeSelectDetails = ChangeDetails<'item-press'>;       // reason, event, cancel()
type TreeExpandDetails = ChangeDetails<'trigger-press' | 'imperative'>;
type TreeCheckDetails = ChangeDetails<'item-press'>;

type TreeValueProps =
  | {
      multiple?: false;
      value?: string | null;          // the selected item; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: TreeSelectDetails) => void;
    }
  | {
      multiple: true;                 // any set; each press toggles its row
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeSelectDetails) => void;
    };

type TreeProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  TreeValueProps & {
    selectable?: boolean;               // rows select on press (else a branch row toggles)
    expanded?: string[];                // the open branches, by item value
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[], details: TreeExpandDetails) => void;
    checked?: string[];                 // the checked items (see checkStrategy)
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeCheckDetails) => void;
    checkStrategy?: TreeCheckStrategy;  // 'leaf' (default) | 'trunk' | 'branch' | 'independent'
    disabled?: boolean;                 // disables every item
  };

interface TreeItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string;          // its key in value / expanded / checked
  disabled?: boolean;
  expandable?: boolean;   // a branch even before its children are known (they load on open)
  selectable?: boolean;   // false: a selectable tree can't select this row (a folder of files)
  children?: ReactNode;   // row content, then nested TreeItems (the subtree)
}

interface TreeCheckboxProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}
```

Rules (spec §5.6): three triads — `value` (selection), `expanded` (open branches), `checked` (1);
`(value, details)` with `cancel()` (2); `multiple` absent → `string | null`, `multiple` →
`string[]`, a discriminated union (3); only DS/behaviors (`ChangeDetails`, `TreeCheckStrategy`)
and DOM types (4); `Tree` + `TreeItem`, flat; `disabled` on `Tree` and
`TreeItem` (5); `ref` and consumer props on the `role="treeitem"` (6); `className` and `style`
pass through, `asChild` on `TreeCheckbox` — not on `Tree` (it adds the empty state) or
`TreeItem` (its children are the row content and the subtree, which it lays out) (7);
styling keys on `data-slot`, `data-state`, `data-selected`, `data-disabled`, `aria-*` (8);
`selectable`, `multiple`, `checkStrategy`, `expandable` are props (9); test ids cascade as today
(`--item`, `--toggle`, `--group`), plus `--row`, `--toggle-spacer` and `--checkbox` (10).

## Usage

```tsx
const [selected, setSelected] = useState<string | null>('button');
const [open, setOpen] = useState(['components']);
const [checked, setChecked] = useState<string[]>([]);

<Tree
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
  <TreeItem value='components'>
    <TreeCheckbox />
    <Folder />
    Components
    <TreeItem value='button' data-analytics-id='OPEN_BUTTON'>
      <TreeCheckbox />
      <FileText />
      Button.tsx
    </TreeItem>
  </TreeItem>
  <TreeItem value='index' disabled>
    <FileText />
    index.ts
  </TreeItem>
</Tree>
```

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `TreeView`, `TreeView.Item` | `Tree`, `TreeItem` (flat only; renamed) |
| `TreeView selectable` | same |
| `multiSelect` | `multiple` |
| `selectedIds` / `defaultSelectedIds` (`string[]`, also for single) | `value` / `defaultValue`: `string \| null`, or `string[]` with `multiple` |
| `onSelectionChange(ids)` | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `TreeViewItem id` (needed only to select) | `value` (required on every item: it keys selection, expansion and checks) |
| an item without `id` in a `selectable` tree (not selectable, its row doesn't press) | `TreeItem selectable={false}` |
| `TreeViewItem open` / `defaultOpen` / `onOpenChange(open)` per item | `Tree expanded` / `defaultExpanded` / `onExpandedChange(expanded, details)` with item values |
| `TreeViewItem selected` (look override) | gone: the look follows `value` |
| `TreeViewItem expandable`, `disabled`, `className` (the row), `ref` and `div` props (the treeitem) | same |
| `TreeViewItem onClick` on the row | `onClick` on the treeitem (clicks in its subtree bubble to it, as in the DOM) |
| a `Checkbox` child with your own checked set and `stopPropagation` | `TreeCheckbox` + `Tree checked` / `onCheckedChange` (cascading tri-state by `checkStrategy`; `'independent'` keeps today's per-row checks) |
| selectable rows and branches are each a tab stop | same |
| keys: Enter/Space activate, Right/Left open/close, others bubble to the parent row | same; Space on a `TreeCheckbox` checks it (today the row takes it) |
| `TREE_VIEW_INDENT_STEP` | same value, drawn the same; not exported from the lab |
| test ids `{id}`, `--item`, `--toggle`, `--group` | same; `--row`, `--toggle-spacer`, `--checkbox` new |
| the toggle `button` has `aria-label` Expand / Collapse | same |
