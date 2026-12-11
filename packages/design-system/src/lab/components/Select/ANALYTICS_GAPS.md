# Lab Select — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md). Every interactive target
below is an exported part whose attributes, `ref` and handlers land on the real DOM node:

| Target | Part | Node |
|---|---|---|
| Trigger (open / close) | `SelectButton`; `SelectInput` | `button`; `div[role=combobox]` |
| ✕ on the trigger | `SelectClearTrigger` | `button` |
| Option (flat) | `SelectOption` | `div[role=option]` |
| Row in a level | `SelectLevelItem`, through the `SelectLevels` render function (`SelectLevelItems` takes one too); `SelectLevelParentItem` its props | `div[role=treeitem]` |
| Search field | `SelectSearchInput` | `input` |
| Toggle row under the levels | `SelectCheckboxItem` | `button[role=menuitemcheckbox]` |
| Apply / Cancel | `SelectApply`, `SelectCancel` | `button` |

## Known gaps (closed targets)

- **Retry on a failed level.** `SelectLevels` draws it in the level's error row, as
  `FilterCascadeLevel` does (the same gap there). **Workaround:** `loadChildren` runs again on
  retry; count calls per item there. **Owner:** Design System team. **Next decision point:**
  export a level error part when a consumer needs the click.

- **Rows of the search list** (`searchIn: 'all'` with a query). `SelectLevels` draws the matches as
  its own rows and ignores the render function, so the row `div` takes no consumer attributes;
  content from `renderItem` can still carry them. **Workaround:** read the pick from
  `onValueChange` (the full path). **Owner:** Design System team. **Next decision point:** a search
  row render function, when a consumer needs per-row attributes.

- **A chip's close button and "+N" in `SelectInput`.** `SelectInput` draws them from the selected
  items. **Workaround:** a close press calls `onValueChange` without that value; "+N" opens a
  popover and picks nothing. **Owner:** Design System team. **Next decision point:** export the
  chip parts when a consumer needs the click.

- **The search field's built-in clear button**: the same `SearchInput` gap as DS FilterCascade's;
  the button is drawn by `SearchInput` and takes no consumer attributes. **Workaround:** count the
  press in `SelectSearchInput`'s `onValueChange(value, details)` when
  `details.reason === 'clear-press'` (the value is then `''`; typing reports `input-change`).
  **Owner:** Design System team; fixed together with `SearchInput`.
