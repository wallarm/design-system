# Lab FormatDuration — API

DS `FormatDuration` redrawn on the lab Tooltip. The formatter is the DS `utils/formatDuration`
(pure, no date library), re-exported as `formatDuration`. No Ark or Zag is reachable
(`lab/tests/noArk.test.ts`). **0 API change** (pinned by `Equals<FormatDurationProps, DsFormatDurationProps>`).

## Markup

```
time[data-slot=format-duration][dateTime=<ISO duration>]   ref, rest props, data-testid
  p (DS Text, size sm)  or  span (typography='inherit')
    span.whitespace-nowrap.tabular-nums                    + dashed underline when truncated
```

Truncated and null wrap the `<time>` in the lab `Tooltip` (`TooltipTrigger asChild`,
`positioning={{ placement: 'top' }}`, which replaces the default offset as in DS): the trigger props
land on the `<time>` (`aria-describedby` while open). DS's Ark trigger left `data-part` / `data-scope`
/ `data-ownedby` (Zag markup, not copied).

## Props

```ts
type FormatDurationProps = Omit<HTMLAttributes<HTMLTimeElement>, 'className'> & TestableProps & {
  value: number | string | null | undefined;   // ms or ISO 8601 duration
  tooltip?: boolean;                            // true; exact duration when units were dropped
  typography?: 'default' | 'inherit';           // 'default'
  ref?: Ref<HTMLTimeElement>;
};
```
