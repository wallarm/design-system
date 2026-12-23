# Lab Slider — API sketch

Slider on the behaviors `slider` primitive (APG `slider`), styled 1:1 like `components/Slider` with
its recipes (`components/Slider/classes.ts`). No Ark/Zag type or import; flat named exports only.
Wired to the lab `Field` as the DS Slider to its Field (`components/Slider/Slider.tsx:86-89`,
`SliderThumb.tsx:39-72`), not to the DS `Field` (Ark):

- `invalid = own invalid || field.invalid` (the DS's `error || field.invalid`, its own split from
  Input's `??`, R56), `disabled` and `readOnly` are `own ?? field`. No `required` (R210):
  `aria-required` is not allowed on role `slider`, and a range input is never missing.
- A single thumb is named by the `FieldLabel` (`aria-labelledby`, only while it is mounted: the DS
  names the label id even with no label, so it can dangle) and described by `FieldDescription`
  (`aria-describedby`, an own one wins). A range's thumbs keep `Minimum` / `Maximum`. As the DS
  (W5), the thumb takes no `aria-invalid` or `aria-errormessage`.
- `SliderInput` keeps its own `useId` id (R64) and takes the rest of the Field's control attrs:
  `aria-describedby`, `aria-errormessage`, `aria-invalid`, `data-invalid`, `required` (W5). Its
  own props win key by key, an `undefined` one never erasing the Field's (R56); `readonly` and
  `data-readonly` follow the Slider's own `readOnly`.
- The `Slider` root is the Field's control part and takes the Field's id, so the Field writes
  nothing onto a thumb and `FieldLabel`'s `for` names an element (the DS's names none). A click on
  the label does nothing, as the DS.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Slider` | `div` (the row) | — | `slider` | `{id}` |
| `SliderControl` | `div` (the pressable track region; holds the track and range, then a contain box for the thumbs and marks) | — | `slider-control` | `{id}--control` |
| `SliderThumb` | `div`, the interactive node | `slider` | `slider-thumb` | `{id}--thumb`, range `{id}--thumb-{index}` |
| `SliderMarks` | `div` (`aria-hidden`), one `span` per mark | `presentation` | `slider-marker-group`, `slider-marker` | `{id}--marker-group` |
| `SliderValue` | `span` | — | `slider-value` | `{id}--value` |
| `SliderInput` | the lab `Input`'s `input` | `textbox` | — | `{id}--input`, range `{id}--input-{index}` |

## Props

```ts
type SliderValueChangeReason = SliderReason;   // the kernel's: 'drag' | 'track-press' | 'step-key' | 'input-commit' | 'reset' | 'imperative'
type SliderValueChangeDetails = ChangeDetails<SliderValueChangeReason>; // reason, event, cancel()
type SliderValueCommitReason = SliderReason;
interface SliderValueCommitDetails { reason: SliderValueCommitReason; event?: Event } // no cancel()

interface SliderProps extends TestableProps {
  value?: number[];
  defaultValue?: number[];            // default [50], as the DS
  onValueChange?: (value: number[], details: SliderValueChangeDetails) => void;
  onValueCommit?: (value: number[], details: SliderValueCommitDetails) => void; // on release, after every handled key
  min?: number; max?: number; step?: number;   // 0, 100, 1
  minStepsBetweenThumbs?: number;
  disabled?: boolean; readOnly?: boolean;
  invalid?: boolean;                  // repaints the thumb
  getAriaValueText?: (value: number, index: number) => string; // default: the mark label, else the number
  name?: string; form?: string;       // one hidden input per thumb, `name[]` for a range
  className?: string; children?: ReactNode;
  ref?: Ref<HTMLDivElement>;          // the row
}
interface SliderThumbProps extends Omit<ComponentPropsWithRef<'div'>, 'children'>, TestableProps {
  index?: number;                     // 0 = single/low, 1 = high
  tooltip?: boolean;                  // value bubble while dragging (lab Tooltip)
}
interface SliderControlProps { children?: ReactNode; className?: string; ref?: Ref<HTMLDivElement> }
interface SliderMarksProps { marks: SliderMark[]; className?: string; ref?: Ref<HTMLDivElement> }
interface SliderValueProps { index?: number; className?: string; ref?: Ref<HTMLSpanElement> }
interface SliderInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'size'> {
  index?: number; ref?: Ref<HTMLInputElement>;
}
```

## Usage

```tsx
<Field>
  <FieldLabel>Risk range</FieldLabel>
  <Slider defaultValue={[20, 80]} onValueCommit={save}>
    <SliderInput index={0} />
    <SliderControl>
      <SliderThumb index={0} />
      <SliderThumb index={1} />
    </SliderControl>
    <SliderInput index={1} />
  </Slider>
</Field>
```

## Migration (`MIGRATION.md` → `slider-api`)

| Today | Lab |
| --- | --- |
| `onValueChange(value)` | `onValueChange(value, details)` — `details.cancel()` keeps the value (#3) |
| `onValueChangeEnd(value)` | `onValueCommit(value, details)` (#1) |
| `error` | `invalid` (#2) |
| `getAriaValueText({ value, index })` | `getAriaValueText(value, index)` (#3) |
| `thumbCollisionBehavior` (`none` / `push` / `swap`) | gone: thumbs stop at each other (the DS default `none`) (#3) |
| `ref` on `Slider` is the Ark root | the same row `div`; the interactive node's `ref` is on `SliderThumb`, as today |
| `SliderThumb` takes Ark `Thumb` props | DOM `div` props |
| a single thumb with no label gets `aria-labelledby=""` (to hide Zag's dangling id) | no `aria-labelledby` unless there is a label |
| in a DS `Field` (Ark): `error \|\| field.invalid`, `disabled`, `readOnly`, the thumb's label and description | the same (`invalid \|\| field.invalid`) from the lab `Field` (`Lab/Field`); inside a DS Field it takes nothing |
| `FieldLabel`'s `for` names no element | it names the `Slider` root (a click does nothing, as today) |
| `SliderInput` is the DS `Input` (reads the Field: describedby, errormessage, invalid, required; own `useId` id) | the lab `Input`, the same attrs from the lab Field (R64) |
| `data-scope` / `data-part`, Zag ids, Ark's inline position styles | gone; positions are the primitive's CSS variables, placed with classes |
| on a quick click, the `tooltip` bubble fades out at the page's top-left corner (Ark bug) | not copied: it fades out above the thumb |

## Behavior notes

- **S1 (fixed).** A controlled or default `value` is snapped to `step` between its neighbours, as
  Ark (zag `normalize`; `normalizeSliderValues` from `@wallarm-org/behaviors`): a cropper zoom of
  `1 + 0.1 + 0.1` reads `aria-valuenow="1.2"`, not `1.2000000000000002`; out-of-range values clamp.
- **Forms.** As DS (Zag `trackFormControl`): a reset of the form around the slider calls
  `onValueChange` with the first value, inside the `reset` event, and a disabled `<fieldset>`
  disables it. `details.reason` is `reset` then. An agent's `setValue` reports `imperative`.
- **OB-SL1 (S2, open).** With a lab Slider on the page, neighbouring content composites 1 colour
  level differently from the Ark Slider: the step 12 Landscape cropper frame differs on 517 px
  (Δ1, its grid lines only), 0 with both Sliders hidden. Not visible; the at-the-swap follow-up is in
  `MIGRATION.md` § At the swap.
