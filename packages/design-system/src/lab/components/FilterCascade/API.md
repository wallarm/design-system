# Lab FilterCascade — API sketch

DS `FilterCascade` on the lab Select (behaviors `select`, `valueMode: 'path'`, nested levels). Same
exports, props, parts, `data-slot`s, test ids and classes as DS; no Ark/Zag type or import. The
pill is the `filterPillRecipe` / `filterPillTriggerRecipe` recipes, the panels and rows DS's
`FilterCascade/classes.ts`.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `FilterCascade` | the lab Select root `div` (HTML attributes land on it) | — | `filter-cascade` | the consumer's |
| `FilterCascadeTrigger` | the pill `div` around the kernel trigger `button`; the tooltip's trigger once set | `combobox` | `filter-cascade-control`, `filter-dropdown-trigger`, `filter-cascade-segment` | `--control`, `--trigger` |
| `FilterCascadeClear` | `button` (while set) | `button` | `filter-cascade-clear` | `--clear` |
| `FilterCascadeContent` | the kernel content in its positioner, the popup around the tree: the kernel's List in the top panel (`select-listbox`, `--listbox`), the deeper levels joining it through `aria-owns` (select-api #9) | `presentation` | `filter-cascade-content` | `--content` |
| `FilterCascadeSearch` | the lab SelectSearchInput in DS's box | `textbox` | `filter-cascade-search` | `--search` |
| `FilterCascadeLevels` / `FilterCascadeLevel` | a 320px panel `div` around the kernel level | `group` (inner) | `filter-cascade-level` (`data-level`) | `--level` |
| loading / failed level | the outlines / `Couldn’t load` and Retry, under the parent option | — / `button` | `filter-cascade-level-loading` / `filter-cascade-level-error` | `--level-loading` / `--retry` |
| `FilterCascadeItem` (`Items`, `ParentItem`) | the kernel item | `treeitem` | `filter-cascade-item` (`data-parent`) | `--item` |
| `FilterCascadeItemText` / `ItemDescription` / `ItemIcon` | `span` | — | `filter-cascade-item-text` / `-item-description` / `-item-icon` | — |
| `FilterCascadeGroupLabel` | `div` | — | `filter-cascade-group-label` | `--group-label` |
| `FilterCascadeEmpty` | `div` | — | `filter-cascade-empty` | `--empty` |
| `FilterCascadeSection` / `CheckboxItem` | `div` / `button` | `group` / `menuitemcheckbox` | `filter-cascade-section` / `filter-cascade-checkbox-item` | `--section` / `--checkbox-item` |

`useFilterCascade()` returns DS's `levels` (`FilterCascadeLevelData`: `node`, `indexPath`, `value`,
`depth`, `items`, `parentItem`, `status`), `path`, `query`, `isSearchList`, `isEmpty` and `clear`.
`createFilterCascadeCollection` and the accessors are DS's.

## Props

DS's: `label`, `collection`, `value` / `defaultValue` (`string[]`, `[]` = unset),
`onValueChange(details)`, `open` / `defaultOpen`, `onOpenChange(open)`, `loadChildren(item, path)`,
`parentLabel`, `searchIn` (`'all'`), `searchThreshold` (8), `disabled`, and HTML attributes on the
root. Ours on top: `onValueChange` details add `reason`, `event` and `source`; `onOpenChange` gets
the Select's details as a second argument.

## Behavior

- Kernel keys are whole value paths (`a\u0000b`), mapped back to DS's `string[]` and `items`, so a
  value may repeat across the tree (DS's `api` under every deployment).
- The search (`searchIn: 'all'`) is one level of `treeitem`s, each a leaf with its trail as the
  description, as DS: the kernel opens nothing from a match (`inSearch`), picks its full path
  (R10) and checks it by its own pick, a branch match too.
- DS's look: the pill, the segments (only the earlier ones truncate, at 120px), the tooltip
  (`{label} — a › b`), each next panel lined up with its opener (and, unlike DS, kept inside the
  window and re-aligned as a panel scrolls), sections pinned under the top panel.
- Enter or Space opens on the top level with nothing highlighted and no level open, as DS (the
  Select's `highlightOnOpen={false}`); the first arrow highlights. A picked path is highlighted.
- A close (Escape, a pick) moves the focus from the content straight to the trigger, never to the
  page between, as DS (the behaviors `select` gives it back before the content leaves).
- The DS bugs not copied are `filter-cascade-api` in MIGRATION.md.

## Differences

- The control's `data-state` is the tooltip's once a path is set (DS's keeps the menu's): the
  pressed look while the menu is open reads `data-open` too (`data-open:overlay-states-primary-pressed`).
- The root has no `data-state` / `data-disabled` (Zag's root props; no style reads them); items
  have no `data-selected`, `data-depth` or `data-index-path` (Zag's).
- A failed level's Retry is the kernel's retry trigger (`type=button`), in a row with its own
  `data-slot` (`filter-cascade-level-error`).
