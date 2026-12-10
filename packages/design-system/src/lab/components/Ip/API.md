# Lab Ip — API sketch

DS `Ip` with the same API and look. `Ip`, `IpPort`, `IpProvider` and the constants
(`datacenters`, `proxyTypes`, `sourceLabels` and their key types) are the DS files, re-exported
(Ark-free: Slot, Code, Badge). `IpAddress` sits on the lab `OverflowTooltip`, `IpCountry` on the DS
`Country` and `CountryFlag` files (the Country index reaches the Ark Tooltip through `CountryName`),
and `IpList`'s "+N" popovers on the lab `Popover`. No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Ip` | `div` (or the `asChild` child) | — | `ip` | the consumer's |
| `IpAddress` | `code` (the DS `Code`), the lab `OverflowTooltipTrigger` child | — | `ip-address` | `--address` |
| `IpCountry` | the DS `Country` with its flag | — | `country` | `--country` |
| `IpPort`, `IpProvider` | the DS `Code`, `Badge` | — | `ip-port`, `ip-provider` | `--port`, `--provider` |
| `IpList` vertical | `div`; the "+N addresses" link is the lab `PopoverTrigger asChild` on a `<button>` with the DS Link classes | `button`, `aria-haspopup="dialog"` | `ip-list` (`data-type='vertical'`); link `popover-trigger` | the consumer's, else `--list` |
| `IpList` horizontal | `div`; the "+N" `Badge` is the lab `PopoverTrigger asChild` | `dialog` popup | `ip-list` (`data-type='horizontal'`) | `--list`, `{id}-overflow-trigger`, `{id}-overflow-content` |

## Props

The DS's, unchanged: `Ip` and vertical `IpList` take `asChild`; `IpList` takes
`type?: 'vertical' | 'horizontal'`; `IpCountry` takes `code`; `IpAddress` `className`.

## Differences from DS

None in the props.

| DS | Lab |
| --- | --- |
| "+N addresses" is the DS `Link` (an `<a>` without `href`): no tab stop, no keyboard | a `<button>` with the DS `linkVariants` classes: a tab stop, Enter / Space open the popover. The DS `Link` can't be the child: the trigger's merged `type="button"` would replace its look variant `type` |
| `IpAddress` drops `className` | merged onto the `code` |
| The horizontal "+N" `Badge` (a `div`) has no tab stop | the same: kept for parity, keyboard users reach the hidden addresses nowhere (DS gap, not fixed here) |

The rows are `ip-api` in `../MIGRATION.md`.
