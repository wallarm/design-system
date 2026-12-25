# Lab FormatNumber — API

DS `FormatNumber` copied with one import changed: the tooltip is the lab `Tooltip` (behaviors
`tooltip`), not the Ark one. Formatting stays `utils/abbreviateNumber` and `Text` stays
`components/Text` (no Ark). **0 API change.**

## Markup

```
span[data-slot=format-number]   tabular-nums; ref, rest props, data-testid, aria-label (abbreviated values)
  p (DS Text, text-sm) | span   typography='inherit' renders the span
    span.whitespace-nowrap      abbreviated values; dashed underline while the tooltip is on
```

Abbreviated decimal / byte values with `tooltip` on, and `null` / `undefined` (`No data`), wrap the
root span in the lab `Tooltip` (`TooltipTrigger asChild`, `placement: 'top'`): the trigger props land
on the span (`aria-describedby` while open), it keeps its own `data-slot` and the consumer's
`data-testid`. DS's Ark trigger left `data-part` / `data-scope` / `data-ownedby` (Zag markup, not
copied).

## Props

The DS's, unchanged (pinned by `Equals<FormatNumberProps, DsFormatNumberProps>`).

## Differences from DS

None in look, text or attributes beyond the Zag markup above. The stories key each grid row's
fragment (the DS `Compact` / `Standard` stories key only the children, so React warns).
