# Lab FormatDateTime — API

DS `FormatDateTime` redrawn on the lab Tooltip and the date-fns-free lab formatter
(`lab/lib/formatDateTime.ts`, R178), R176's smoke test of that formatter. No Ark, Zag or date library
is reachable (`lab/tests/noArk.test.ts`). `format-date-time-api` is report-only: **0 API change**.

## Parts and markup

```
time[data-slot=format-date-time][dateTime=<ISO instant>]   ref, rest props, data-testid
  p (DS Text)                                               relative: span.border-dashed with the relative text
                                                            date: the absolute date; datetime: date + p (time, secondary)
```

Relative and null wrap the `<time>` in the lab `Tooltip` (`TooltipTrigger asChild`): the trigger
props land on the `<time>` itself (`aria-describedby` while open), it keeps its own `data-slot`, and a
consumer `data-testid` stays on it. DS's Ark trigger left `data-part` / `data-scope` /
`data-ownedby` (Zag markup, not copied).

## Props

The DS's, unchanged (pinned by `Equals<FormatDateTimeProps, DsFormatDateTimeProps>`):

```ts
type FormatDateTimeProps = Omit<HTMLAttributes<HTMLTimeElement>, 'className'> & TestableProps & {
  value: string | Date | number | null | undefined;   // an instant, not an API_CONVENTIONS §6 calendar value
  format?: 'relative' | 'date' | 'datetime';            // 'relative'
  layout?: 'stacked' | 'inline';                        // 'stacked'; datetime only
  showSeconds?: boolean;                                // true; the relative tooltip
  ref?: Ref<HTMLTimeElement>;
};
```

Reads `useDateFormat()` (the shared `components/DateFormatProvider`, not twinned) for `order` and
`hourCycle`. A value is read with `toInstant`: a `Date` as is, a date-only `YYYY-MM-DD` as local
midnight, anything else `new Date(value)`.

## Named items

| Id | What | Lab |
| --- | --- | --- |
| OB-D4 | DS read a date-only string as UTC midnight: `2026-01-05` showed `4 Jan` west of UTC | **fixed** (`format-date-time-api` F1): local midnight, `5 Jan` in every zone |
| OB-D5 | 28–30 days inside one calendar month read `0 months ago` | **fixed** (F2): `1 month ago` |
| OB-D10 | an impossible date-only string (`2026-02-30`) rolled over through `new Date` (`2 Mar`, `1 Mar` west of UTC) | **fixed** (F3): `—` without a tooltip, as an invalid value (the chart formatters' `parseISO`; R166) |
| OB-D6 | the default hour cycle is 24 here and in charts, the user's locale in the inputs | copied |
| OB-D8 | null → `—` with a "No data" tooltip; invalid → `—` without one | copied |
| OB-D9 | the relative ladder drops the year for anything under a year old, even across a new year | copied |

Ruling: the relative text reads `new Date()` in render, as DS (`formatRelativeTime(date, undefined,
…)`). It is a display of an instant, not a calendar value; the "today on connect" rule (R174) is the
calendar's. Cost if wrong: a `now` read on mount, with an SSR first paint that differs.

## Tests

`FormatDateTime.test.tsx`: DS `FormatDateTime.test.tsx:8-85` (the tooltip opened by hover instead of
Ark's `data-part`), the five `FormatDateTime.e2e.ts` visual fixtures as text and classes, the DOM
equal to DS per format, OB-D4 / OB-D5 / OB-D10 under `TZ=America/Los_Angeles`, `Equals` against DS, the
exports, and `lookParity` of every lab story against its DS story.
