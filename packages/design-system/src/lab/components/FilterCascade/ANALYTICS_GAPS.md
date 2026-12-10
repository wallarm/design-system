# Lab FilterCascade — Analytics Gaps

Per [`docs/metrics/contract.md`](../../../../../../docs/metrics/contract.md). Every interactive target
is an exported part whose `{...rest}` lands on the real DOM node:

| Target | Part | Node |
|---|---|---|
| Trigger (open / close, Backspace / Delete clears) | `FilterCascadeTrigger` | `button` |
| ✕ on the trigger | `FilterCascadeClear` (pass as the trigger's child to replace the default) | `button` |
| Option (any level) | `FilterCascadeItem` — `FilterCascadeItems` takes a render function, `FilterCascadeParentItem` its props | `div[role=treeitem]` |
| Retry on a level that failed to load | rendered by `FilterCascadeLevel` | `button[type=button]` |
| Search field | `FilterCascadeSearch` | `input` |
| Toggle row under the levels | `FilterCascadeCheckboxItem` | `button[role=menuitemcheckbox]` |

The root, `FilterCascadeContent`, `FilterCascadeLevel`, `FilterCascadeSection`,
`FilterCascadeGroupLabel` and `FilterCascadeEmpty` are containers, not click targets. With no
children, `FilterCascadeContent` renders default `FilterCascadeItem`s — compose the levels to put
attributes on them.

## Known gaps (closed targets)

- **Retry on a failed level.** Rendered by `FilterCascadeLevel` in place of the options.
  **Workaround:** `loadChildren` runs again on retry — count calls per item there.
  **Next decision point:** export a `FilterCascadeLevelError` part when a consumer needs the click.

- **The search field's built-in clear button** — the lab `SelectSearchInput`'s, as the lab
  `FilterDropdown`'s. **Workaround:** `onChange('')` on `FilterCascadeSearch`.
