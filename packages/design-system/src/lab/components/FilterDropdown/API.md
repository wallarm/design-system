# Lab FilterDropdown — API sketch

DS `FilterDropdown` on the lab Select (behaviors `select`). Same parts, props, markup and classes
as DS; no Ark/Zag type or import. The pill is the `filterPillRecipe` / `filterPillTriggerRecipe`
recipes (pure aliases of DS `filterDropdownControlVariants` / `filterDropdownTriggerVariants`).

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `FilterDropdown` | the lab Select root `div` | — | `filter-dropdown` | the consumer's |
| `FilterDropdownTrigger` | the pill `div` around the kernel trigger `button` | `combobox` | `filter-dropdown-control`, `filter-dropdown-trigger` | `--control`, `--trigger` |
| `FilterDropdownClear` | `button` (multi, while set) | `button` | `filter-dropdown-clear` | `--clear` |
| `FilterDropdownContent` | the lab SelectPositioner's content, the popup around the kernel's List (`role="listbox"`, `select-listbox`, `--listbox`; select-api #9) | `presentation` | `select-content` (DS: `filter-dropdown-content`) | `--content`, `--list` |
| `FilterDropdownSearch` | the lab SelectSearchInput | `combobox` | `filter-dropdown-search` | `--search` |
| `FilterDropdownAllOption` | the kernel `clears` row | `option` | `select-item` | `--all-option` |
| `FilterDropdownSelected` | a SelectGroup of kernel `alias` rows, then a SelectSeparator | `group` | `select-item-group` | `--selected`, `--selected-option` |
| `FilterDropdownGroup` / `GroupLabel` | SelectGroup / SelectGroupLabel | `group` | `select-item-group` / `select-item-group-label` | DS's |
| `FilterDropdownOption` | SelectOption | `option` | `select-item` (DS: `filter-dropdown-option`) | `--option` |
| `FilterDropdownEmpty` | `div` with the SelectEmptyState | — | `filter-dropdown-empty` | `--empty` |
| `FilterDropdownFooter` / `FooterClear` | SelectFooter / Button | — / `button` | `filter-dropdown-footer` / `-footer-clear` | `--footer` / `--footer-clear` |

`useFilterDropdown()` returns DS's `filteredCollection`, `groups`, `query`, `isSearchActive`,
`multiple`, `value` and `clear`.

## Props

DS's: `label`, `allLabel`, `collection` (the lab `createListCollection`), `multiple`, `value` /
`defaultValue` (`string[]`, `[]` = unset), `onValueChange(details)`, `open` / `defaultOpen`,
`onOpenChange(details)`, `searchThreshold` (8), `filterFn`, `selectedOnTop`, `disabled`, and the
lab Select's other props. `onValueChange` details are DS's `{ value, items }` plus `reason`,
`event` and `source`; `onOpenChange`'s are `{ open, value }` plus the same three.

## Behavior

- «All» is a kernel `clears` row: picking it clears the value; it reads checked while unset. The
  "Selected" rows are kernel `alias` rows: each highlights as its own row and reads and toggles
  its item. Neither is ever a value, so the form, `onValueChange` and an agent see only real
  values (DS doubled them into Ark's value and mapped them back, `lib/values.ts`).
- As DS: "Selected" is a snapshot taken on open and when the query clears; a query hides «All»
  and "Selected", resets the highlight to the first row and locks the menu's width; Backspace or
  Delete on a set multi trigger clears it; the footer Clear keeps the menu open and moves focus to
  the search or the list first. An open list highlights the first picked row («All» while unset).

## Differences

- The content, options and groups keep the Select's `data-slot` (`filter-dropdown-api` #2):
  kernel parts write their own; the look tests alias them.
- `SelectSeparator` after "Selected" is `role="none"` (`select-api` #8).

## Migration (`MIGRATION.md` → `filter-dropdown-api`)

| Today | Lab |
| --- | --- |
| `createListCollection` from `@ark-ui/react/collection` | from the lab |
| `[data-slot=filter-dropdown-option]` | `[data-slot=select-item]` |
