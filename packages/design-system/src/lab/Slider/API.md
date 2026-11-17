# Lab Slider — API sketch

Slider on the behaviors `slider` primitive (APG `slider`), styled 1:1 like `components/Slider` with
its recipes (`components/Slider/classes.ts`). No Ark/Zag type or import; flat named exports only.
Not wired to the DS `Field` (Ark): a wrapping `Field` does not label, describe, disable or
invalidate it; pass `error`, `disabled` and the thumb's `aria-label` directly.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Slider` | `div` (the row) | — | `slider` | `{id}` |
| `SliderControl` | `div` (the pressable track region; holds the track and range, then a contain box for the thumbs and marks) | — | `slider-control` | `{id}--control` |
| `SliderThumb` | `div`, the interactive node | `slider` | `slider-thumb` | `{id}--thumb`, range `{id}--thumb-{index}` |
| `SliderMarks` | `div` (`aria-hidden`), one `span` per mark | `presentation` | `slider-marker-group`, `slider-marker` | `{id}--marker-group` |
| `SliderValue` | `span` | — | `slider-value` | `{id}--value` |
| `SliderInput` | the DS `Input`'s `input` | `textbox` | — | `{id}--input`, range `{id}--input-{index}` |

## Props

```ts
type SliderChangeDetails = ChangeDetails<'drag' | 'track-press' | 'key' | 'imperative'>; // reason, event, cancel()
interface SliderEndDetails { reason: SliderReason; event?: Event }                         // no cancel()

interface SliderProps extends TestableProps {
  value?: number[];
  defaultValue?: number[];            // default [50], as the DS
  onValueChange?: (value: number[], details: SliderChangeDetails) => void;
  onValueChangeEnd?: (value: number[], details: SliderEndDetails) => void;
  min?: number; max?: number; step?: number;   // 0, 100, 1
  minStepsBetweenThumbs?: number;
  disabled?: boolean; readOnly?: boolean;
  error?: boolean;                    // invalid: repaints the thumb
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
  <Slider defaultValue={[20, 80]} onValueChangeEnd={save}>
    <SliderInput index={0} />
    <SliderControl>
      <SliderThumb index={0} />
      <SliderThumb index={1} />
    </SliderControl>
    <SliderInput index={1} />
  </Slider>
</Field>
```

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `onValueChange(value)` | `onValueChange(value, details)` — `details.cancel()` keeps the value |
| `onValueChangeEnd(value)` | `onValueChangeEnd(value, details)` |
| `getAriaValueText({ value, index })` | `getAriaValueText(value, index)` |
| `thumbCollisionBehavior` (`none` / `push` / `swap`) | gone: thumbs stop at each other (the DS default `none`) |
| `ref` on `Slider` is the Ark root | the same row `div`; the interactive node's `ref` is on `SliderThumb`, as today |
| `SliderThumb` takes Ark `Thumb` props | DOM `div` props |
| a single thumb with no label gets `aria-labelledby=""` (to hide Zag's dangling id) | no `aria-labelledby` unless there is a label |
| `data-scope` / `data-part`, Zag ids, Ark's inline position styles | gone; positions are the primitive's CSS variables, placed with classes |
| on a quick click, the `tooltip` bubble fades out at the page's top-left corner (Ark bug) | not copied: it fades out above the thumb |
