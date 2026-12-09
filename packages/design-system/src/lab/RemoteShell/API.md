# Lab RemoteShell — API sketch

DS `RemoteShell` with the same API and look. `RemoteShell`, `RemoteShellContent` and the model
(`matchNav`, the context, `useLocationPathname`, `pushPathname`, `findFirstLinkPath`, the `NavConfig`
types) are the DS files, re-exported: a grid, a Loader and `useSyncExternalStore`, no Ark. The panel's
`NavPanel` and `NavItemsList` are the DS files too (`useArrowNav`, no Ark). `RemoteShellBreadcrumb`
is the DS file on the lab `Breadcrumbs` (its scope switcher on the lab `DropdownMenu`);
`RemoteShellPanel` is the DS file whose header actions are the lab `Button` under the lab `Tooltip`.
No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `RemoteShell` | `div` (grid) | `remote-shell` | the consumer's |
| `RemoteShellPanel` | `div` > `NavPanel` | `remote-shell-panel` | `--panel` |
| `RemoteShellBreadcrumb` | `div` > `Breadcrumbs` | `remote-shell-breadcrumb` | `--breadcrumb` |
| `RemoteShellContent` | `div` | `remote-shell-content` | `--content` |

## Props

The DS's, unchanged.

## Differences from DS

| DS | Lab |
| --- | --- |
| Header action buttons named by Ark's trigger (`data-slot="tooltip-trigger"`, `data-scope` / `data-part`) | the lab Button's `data-slot="button"`; same classes |
| Header action tooltip on Ark | the lab Tooltip (`tooltip-api` in `../MIGRATION.md`) |
| Scope switcher on Ark's menu | the lab Breadcrumbs (`breadcrumbs-api`) |

No row of its own in `../MIGRATION.md`: the shell's API is unchanged; its parts' rows are
`tooltip-api`, `button-api` and `breadcrumbs-api`.
