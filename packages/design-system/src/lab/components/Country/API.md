# Lab Country — API sketch

DS `Country` with the same API and look. `Country`, `CountryFlag` and `CountryCode` are the DS
files, re-exported (Ark-free: Slot, an `<img>`). `CountryName` sits on the lab `OverflowTooltip`
(the DS one on the Ark Tooltip). No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Country` | `div` (or the `asChild` child) | — | `country` | the consumer's |
| `CountryFlag` | `img` | `img` | `country-flag` | `--flag` |
| `CountryName` | `p` (the DS `Text`), the lab `OverflowTooltipTrigger` child | — | `country-name` | `--name` |

## Props

The DS's, unchanged: `Country` takes `code`, `size` (`small` / `medium`), `asChild`;
`CountryName` takes `span` attributes.

## Differences from DS

| DS | Lab |
| --- | --- |
| `CountryName` drops every prop (`className`, `id`, `data-*`, `aria-*`, handlers, `ref`) | they land on the `<p>`: the analytics contract |

The row is `country-api` in `../MIGRATION.md`.
