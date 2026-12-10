# Lab Attribute — API sketch

DS `Attribute` with the same API and look. `Attribute`, `AttributeLabel`, `AttributeLabelDescription`,
`AttributeValue`, `AttributeEmptyDescription` and `useAttributeEmpty` are the DS files, re-exported
(Ark-free: Text and Skeleton only). The interactive parts are this folder's: `AttributeActions*` on
the lab `DropdownMenu`, `AttributeLabelInfo` on the lab `Tooltip`. `AttributeValue` hosts the lab
`InlineEdit` and all its editors (text, number, textarea, select, date, date-time, time) through the
same `data-slot` seam as DS. The DS tests run unchanged on it (`*.ds.test.tsx`). No Ark/Zag type or
import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Attribute` | `div` | — | `attribute` | the consumer's |
| `AttributeLabel` | `div` | — | `attribute-label` | `--label` |
| `AttributeLabelDescription`, `AttributeEmptyDescription` | `p` | — | `attribute-label-description` | `--label-description` |
| `AttributeLabelInfo` | `span` (the lab `TooltipTrigger asChild`) | — | `attribute-label-info` | `--label-info` |
| `AttributeValue` | `div` | — | `attribute-value` | `--value` |
| `AttributeActions` | none (the lab `DropdownMenu`) | — | — | base only |
| `AttributeActionsTarget` | `div` (the lab `DropdownMenuTrigger asChild`) | `aria-haspopup="menu"` | `attribute-actions-target` | `--target` |
| `AttributeActionsContent`, `AttributeActionsItem` | the lab `DropdownMenuContent`, `DropdownMenuItem` | `menu`, `menuitem` | theirs | theirs |

## Props

The DS's: `loading`, `isEmpty`, `orientation` on `Attribute`; `width` on `AttributeLabel`;
`disableNestedInteractive` on `AttributeActionsTarget`; `AttributeActions*` take the lab
DropdownMenu's props (`DropdownMenu/API.md`: `onOpenChange(open, details)`, `onSelect(details)`).

## Differences from DS

| DS | Lab |
| --- | --- |
| `AttributeActions*` props are the Ark DropdownMenu's | the lab DropdownMenu's — its own breaks are `MIGRATION.md` → `dropdown-menu-api` |
| Hosted editors are the DS InlineEdit's (`DateValue` / `TimeValue` values) | the lab InlineEdit's (ISO strings) — `MIGRATION.md` → `inline-edit-api` |
| The target keeps `data-slot='attribute-actions-target'` under Ark's `asChild` | the same, through the lab Tooltip's `OwnSlot` (the lab trigger would set `menu-trigger`, losing the `-ml-7` seam) |

The stories' lab halves use the lab `Ip` / `IpList` and `InlineCodeSnippet` (`../Ip`,
`../CodeSnippet`), so Composition, WithActions and the horizontal actions stories have look parity.
`EditableAttributes` is lab only.
