# Lab AppShell — API sketch

The DS `AppShell` (`components/AppShell`), re-exported: a grid frame with the header, rail, remote
and an optional aside region, the ambient layer, and the boot animation (`reveal`, `expandFrom`,
`onRevealed`). No Ark, no behavior and no behaviors primitive to sit on, so the twin is the same
code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `AppShell` | `div` | `app-shell` | the consumer's | none |
| (ambient) | `div` `aria-hidden` | `app-shell-ambient` | `{id}--ambient` | none |
| `AppShellHeader` | `header` | `app-shell-header` | `{id}--header` | none |
| `AppShellRail` | `div` | `app-shell-rail` | `{id}--rail` | none |
| `AppShellRemote` | `div` | `app-shell-remote` | `{id}--remote` | none |
| `AppShellAside` | `aside` (`hidden` + `inert` while closed) | `app-shell-aside` | `{id}--aside` | none |

## Stories

`stories/` is the DS `components/AppShell/story-content` on the lab twins: the same files with
their imports moved to `lab/components/<Name>` (DropdownMenu, Command, NotificationCenter, Tabs, Tooltip,
Avatar, NavRail, RemoteShell, Page, Button), and the radio groups' `onValueChange` in the lab
`(value, details)` shape. The nav configs, home page and logo are the DS files. `noArk.test.ts`
checks the folder.

## Migration from `components/AppShell`

None: the same component.
