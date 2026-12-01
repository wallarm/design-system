# Lab Progress — API sketch

DS `Progress` as plain elements with Zag's value rules, styled with the DS classes
(`components/Progress/{classes,constants,types}.ts`, imported; Ark-free). No behavior primitive
(R123, the R62 precedent): a progress bar has no state transitions, events, keys or focus. No
Ark/Zag type or import.

## Sketch

```tsx
<Progress value={uploaded} max={total} showLabel data-analytics-id='upload-progress' />
<Progress value={null} />   {/* indeterminate */}
```

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Attributes |
| --- | --- | --- | --- | --- |
| root | `div` (`ref`, `data-testid`, `className`, rest props) | — | `progress` | `data-state`, `data-orientation="horizontal"`, `data-value` (determinate) |
| track | `div` | `progressbar` | `progress-track` | `aria-label` (value text), `aria-valuemin`, `aria-valuemax`, `aria-valuenow` (determinate), `data-state`, `data-orientation` |
| range | `div` | — | `progress-range` | `data-state`, `data-orientation`; width from `--progress-value` |
| label | `span` (with `showLabel`) | — | `progress-label` | `aria-live="polite"`; the value text, empty while indeterminate |

Exports: `Progress`, `ProgressProps`, `ProgressColorEnum`, `ProgressColor`,
`progressTrackVariants`, `progressRangeVariants` (the DS files, re-exported).

## Props

```ts
interface ProgressProps extends Omit<ComponentProps<'div'>, 'children'>, TestableProps {
  value?: number | null;   // null = indeterminate; none = the midpoint
  min?: number;            // 0
  max?: number;            // 100
  size?: 'xs' | 'sm' | 'md' | 'lg';   // 'xs'
  color?: ProgressColor;   // 'brand'
  showLabel?: boolean;     // false
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
```

The DS props, unchanged. **New (additive, R120):** the rest of the `div` props (`id`, `aria-*`,
`data-*`, handlers, `style`) land on the root; DS drops them.

## Value model (Zag, R123)

- No `value` → `min + (max - min) / 2` (`<Progress />` shows 50%).
- `percent = (value - min) / (max - min) * 100`, unclamped and unrounded; `NaN` reads `-1`.
- `data-state`: `indeterminate` for `null`, `complete` only when `value === max`, else `loading`.
- Text: `Intl.NumberFormat('en-US', { style: 'percent' })` of the percent ("33%", 99.995 → "100%"),
  `"loading..."` as the name while indeterminate.
- The range width is `--progress-value: <percent>%`, set with `style.setProperty` in a layout
  effect (no `style` prop), plus the classes
  `w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]`:
  the theme rule keys on Ark's `data-scope`/`data-part`, which the lab drops, so the lab reuses
  its global keyframes. `theme/components/progress.css` is untouched.

## Migration from `components/Progress`

| DS | Lab |
| --- | --- |
| `import { … } from '…/components/Progress'` | the same names from the lab `Progress` |

Imports only.

## Oracle bugs (OB) and differences

- **OB-1 (not copied).** Ark throws at mount when `value` is outside `[min, max]` (Zag
  `validateContext`; later updates are not checked). The lab renders the same DOM and never throws.
- **OB-2 (copied).** The progressbar's accessible name is its value text ("70%", English
  "loading..."); there is no other way to name it (no `aria-label` override, spec §4).
- **OB-3 (copied).** `min == max` reads "NaN%" (`aria-label`, label) and `complete` at that value;
  the range width is invalid, so it fills the track.
- **OB-4 (copied).** Nothing is clamped: 150 reads "150%", `aria-valuenow=150`, `loading` (complete
  is `=== max`), width 150% clipped by the track; -5 reads "-5%" and its invalid width fills the
  whole track.
- **OB-5 (copied).** No `value` shows the midpoint (50%), not indeterminate.
- **OB-6 (copied).** The indeterminate sweep ignores `prefers-reduced-motion`.
- **OB-7 (partly copied).** `NaN` is not indeterminate: "-1%", `aria-valuenow="NaN"`. Not copied:
  `data-value="NaN"` (React's NaN attribute warning); the lab leaves `data-value` off. On an update
  to `NaN` (or -5) Ark keeps the old inline width, as the browser rejects the new one; the lab's
  invalid `--progress-value` makes the width `auto`, the full track, as on Ark's mount.
- **Dropped Zag markup:** `id`, `dir`, `data-max` (root and track), the root's `--percent`, and
  `data-scope`/`data-part`. No DS CSS reads them. Kept: `data-orientation="horizontal"` on the
  root, track and range.
