# Lab Progress — API sketch

DS `Progress` on the behaviors `progress` primitive (ported from UI SDK), styled with the DS
classes (`components/Progress/{classes,constants,types}.ts`, imported; Ark-free). One
`usePrimitive` handle renders three parts with `usePart`: the root slot on the track (the
progressbar), the indicator on the range, the value on the text span, so the text stays a sibling
of the bar, as in DS. No Ark/Zag type or import.

Opt-outs from the primitive's UI SDK defaults, to keep the DS markup:

- `valueText` is on only when the author names the bar or passes `aria-valuetext` (DS names the
  bar with the value text instead; UI SDK always sets `aria-valuetext`).
- The value part is `live` (`aria-live="polite"`) instead of `aria-hidden`.
- `locale: 'en-US'` (UI SDK formats in the page's language).
- `data-state` (`loading`/`complete`/`indeterminate`), `data-orientation` and `data-value` are
  the twin's own; the primitive's `data-progressing`/`data-complete`/`data-indeterminate` are
  added on the track, range and value (additive).

## Sketch

```tsx
<Progress value={uploaded} max={total} showValue data-analytics-id='upload-progress' />
<Text id='disk-label'>Data disk</Text>
<Progress value={used} aria-labelledby='disk-label' />
<Progress value={3} max={10} aria-label='Upload' aria-valuetext='3 of 10 files' />
<Progress value={null} />   {/* indeterminate */}
```

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Attributes |
| --- | --- | --- | --- | --- |
| root | `div` (`ref`, `data-testid`, `className`, `style`) | — | `progress` | `data-state`, `data-orientation="horizontal"`, `data-value` (determinate) |
| track | `div` (every other prop: `id`, `aria-*`, `data-*`, handlers) | `progressbar` | `progress-track` | `aria-label`, `aria-valuetext` (see below), `aria-valuemin`, `aria-valuemax`, `aria-valuenow` (determinate, clamped), `data-state`, `data-orientation`, `--progress-value` |
| range | `div` | — | `progress-range` | `data-state`, `data-orientation`; inline `width` (determinate) |
| value | `span` (with `showValue`) | — | `progress-value` | `aria-live="polite"`; the value text, empty while indeterminate |

**Wrapper-level decision:** `ref`, `className`, `style` and `data-testid` stay on the root, the
layout box (as in DS; SplashScreen styles it). Progress is a leaf (no test-id cascade) and not
interactive, so no `ANALYTICS_GAPS.md`: `data-analytics-*` lands on the progressbar with the rest.

On the track the rest props spread first, then `role` and `aria-value{min,max,now}` (omitted from
the type), then the computed name and valuetext, each falling back to the author's value:

| Author passes | `aria-label` | `aria-valuetext` |
| --- | --- | --- |
| nothing (DS default) | the value text (`"70%"`), `"loading..."` while indeterminate | none |
| `aria-label` | the author's | the value text; none while indeterminate |
| `aria-labelledby` | none | the value text; none while indeterminate |
| `aria-valuetext` | as above | the author's |

Exports: `Progress`, `ProgressProps`, `ProgressColor`, `ProgressSize`, `progressTrackVariants`,
`progressRangeVariants` (the DS files, re-exported). `ProgressColorEnum` is not exported (API
conventions §13: variant vocabularies are `<Component>Color` unions).

## Props

```ts
interface ProgressProps
  extends Omit<
      ComponentProps<'div'>,
      'children' | 'role' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow'
    >,
    TestableProps {
  value: number | null;    // required; null = indeterminate; runtime undefined = the midpoint
  min?: number;            // 0
  max?: number;            // 100
  size?: ProgressSize;     // 'xs'   ('xs' | 'sm' | 'md' | 'lg')
  color?: ProgressColor;   // 'brand'
  showValue?: boolean;     // false; the value text next to the bar
  className?: string;      // root
  style?: CSSProperties;   // root
  ref?: Ref<HTMLDivElement>; // root
}
```

Display-only: no callbacks, hooks or controlled state (conventions §1 and §2 do not apply).

## Value model (Zag, R123)

- No `value` → `min + (max - min) / 2` (`<Progress />` shows 50%).
- The primitive's rules: the percent is clamped to `[0, 100]` (rounded to four decimals for the
  width), `aria-valuenow` to `[min, max]`, `NaN` reads `0`, and `min == max` is 100%.
- `data-state`: `indeterminate` for `null`, `complete` when `value >= max`, else `loading`.
- Text: `Intl.NumberFormat('en-US', { style: 'percent' })` of the percent ("33%", 99.995 → "100%"),
  `"loading..."` as the name while indeterminate.
- The range width is inline from the primitive's indicator; the track carries
  `--progress-value: <percent>%`, which the range inherits, plus the classes
  `w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]`:
  the theme rule keys on Ark's `data-scope`/`data-part`, which the lab drops, so the lab reuses
  its global keyframes. `theme/components/progress.css` is untouched.

## Migration from `components/Progress` (`progress-api`)

| # | Change | Before → after | Codemod |
| --- | --- | --- | --- |
| 1 | `showLabel` → `showValue` | `<Progress value={v} showLabel />` → `<Progress value={v} showValue />` | yes: rename the attribute |
| 2 | `value` required (type only) | `<Progress />` → `value={null}` or a number | report (`tsc` flags each site) |
| 3 | `ProgressColorEnum` no longer exported | `ProgressColorEnum.WOrange` → `'w-orange'` | yes: static map from `constants.ts`, drop the specifier; report dynamic uses |
| 4 | `data-slot` `progress-label` → `progress-value` | `[data-slot=progress-label]` → `[data-slot=progress-value]` | report |
| 5 | Ark/Zag markup dropped (root auto `id`, `dir`, `data-max`, `data-scope` / `data-part`, `--percent`) | `[data-scope=progress][data-part=range]` → `[data-slot=progress-range]` | report |
| 6 | Clamped values (OB-3/4/7 fixed by the primitive) | 150 → "100%" and `complete`; -5 → "0%"; `NaN` → "0%" | report |

Additive (no migration): rest props on the progressbar and `style` on the root (DS drops them),
an author name and `aria-valuetext`, `ProgressSize`, no throw on an out-of-range value (OB-1), no
`data-value="NaN"` (OB-7). See `../MIGRATION.md` for the swap-time edits.

## Oracle bugs (OB) and differences

- **OB-1 (not copied).** Ark throws at mount when `value` is outside `[min, max]` (Zag
  `validateContext`; later updates are not checked). The lab renders the same DOM and never throws.
- **OB-2 (fixed, additive).** DS names the progressbar only by its value text ("70%", English
  "loading..."). The lab keeps that default, and an author `aria-label` / `aria-labelledby` now
  wins, with the value text moved to `aria-valuetext` (step 9b, R140).
- **OB-3 (fixed by the primitive).** DS: `min == max` reads "NaN%". The twin reads "100%" and
  `complete`, and fills the track as before.
- **OB-4 (fixed by the primitive).** DS clamps nothing: 150 reads "150%", `aria-valuenow=150` (invalid
  ARIA), `loading`; -5 reads "-5%" and its invalid width fills the whole track. The twin reads the
  nearest bound: 150 is "100%", `aria-valuenow=100`, `complete`; -5 is "0%", `aria-valuenow=0`, an
  empty track.
- **OB-5 (copied).** No `value` shows the midpoint (50%), not indeterminate.
- **OB-6 (copied).** The indeterminate sweep ignores `prefers-reduced-motion`.
- **OB-7 (fixed by the primitive).** DS: `NaN` reads "-1%", `aria-valuenow="NaN"`,
  `data-value="NaN"`. The twin reads `0` ("0%", `aria-valuenow=0`) and leaves `data-value` off.
- **Dropped Zag markup:** `id`, `dir`, `data-max` (root and track), the root's `--percent`, and
  `data-scope`/`data-part`. No DS CSS reads them. Kept: `data-orientation="horizontal"` on the
  root, track and range.
