# Lab NumberInput — API sketch

DS `NumberInput` on the behaviors `numberInput` primitive (UI SDK mechanics, Zag results: R68),
styled with the DS classes (`components/NumberInput/classes.ts`, imported; Ark-free). The markup
is DS's: a root `div`, the `input`, a control `div` and two stepper `button`s with `ChevronUp` /
`ChevronDown`. No Ark/Zag type or import.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| root | `div` (`ref`, rest props) | — | `number-input` | the consumer's `data-testid` |
| input | `input type=text` | `spinbutton` | `number-input-input` | none (R71) |
| control | `div` | `group` | `number-input-control` | none |
| increment | `button tabindex=-1` | — | `number-input-increment-trigger` | none |
| decrement | `button tabindex=-1` | — | `number-input-decrement-trigger` | none |

The steppers are named `increment value` / `decrease value` (Zag's), or `translations`.

## Props (R67)

```ts
interface NumberInputProps extends Omit<HTMLAttributes<HTMLDivElement>, ...>, TestableProps {
  value?: string;                    // controlled text, formatted after a step or commit
  defaultValue?: string;             // default '0', as DS
  onValueChange?(value: string, details: { valueAsNumber: number; reason; event?; cancel() }): void;
  onValueCommit?(value: string, details: { valueAsNumber: number; reason }): void;
  onValueInvalid?(details: { reason: 'rangeOverflow' | 'rangeUnderflow'; value: string; valueAsNumber: number }): void;
  onFocusChange?(focused: boolean): void;
  min?, max?, step?, largeStep?, smallStep?: number;
  allowMouseWheel?, allowOverflow?, clampValueOnBlur?, focusInputOnChange?, spinOnPress?: boolean;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;                   // default 'en-US'
  translations?: { increment?: string; decrement?: string };
  inputMode?: 'decimal' | 'numeric' | 'text';
  pattern?, name?, form?: string;
  disabled?, readOnly?, required?: boolean;   // default: the Field's
  error?: boolean;                   // default: the Field's invalid
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  ref?: Ref<HTMLDivElement>;
}
```

`reason` is one of `input-change` (typing), `input-commit` (Enter, blur), `step-key` (arrows,
Home/End), `increment-press`, `decrement-press`, `wheel`, `reset` (form reset), `imperative`.

Dropped Ark props: `ids`, `asChild`, `dir`, `className` (DS omits it too), and the Ark callback
shapes (`onValueChange({ value, valueAsNumber })` and the rest take the lab shapes above).
`translations` has no `valueText` (DS sets none, and the oracle renders no `aria-valuetext`).

## ARIA (the kernel's, Zag's)

- The input is `role="spinbutton"` with `aria-roledescription="numberfield"`, `aria-valuemin` /
  `aria-valuemax` from `min` / `max` and `aria-valuenow` while the text reads as a number (none
  when empty, N13). `aria-invalid="true"` while invalid; `autocomplete`, `autocorrect` and
  `spellcheck` off; `inputmode="decimal"` unless `inputMode` is given.
- The control `div` is `role="group"`, with `aria-disabled` and `aria-invalid="true"` while the
  input is invalid (Zag's `getControlProps`).
- The steppers are `tabindex=-1` buttons named by `translations` (`increment value` /
  `decrease value`), with `aria-controls` = the input; a stepper at its bound is `disabled`.
- `checkPattern spinbutton` (R72, `testing/patternControls.ts`) passes with 0 problems: the role and
  the value attributes agree, ArrowUp/Down change `aria-valuenow`, Home/End reach the bounds and
  the steppers are not Tab stops.

## Analytics and test ids (R71)

As DS: the root `div` takes the rest props, `data-testid` and `ref`; the input and the steppers take
none, and there are no `--input` / `--increment-trigger` test ids. See
[ANALYTICS_GAPS.md](./ANALYTICS_GAPS.md).

## Behavior (R68, measured in step 6c rows N1–N14)

- ArrowUp/Down step by `step`, Shift by `largeStep`, Alt by `smallStep`; Ctrl/Meta step by `step`.
  Home/End go to `min`/`max` (skipped with Ctrl, Meta or Alt). Page keys do nothing. Enter formats
  without clamping; blur formats and clamps (unless `allowOverflow` / `clampValueOnBlur={false}`).
- A stepper press steps once, then repeats after 300 ms every 50 ms while held; it stops at a
  bound, where the stepper goes `disabled`.
- Typing keeps the raw text; a character that can't make a number (`a`, `e`, `+`, a second `.`)
  is refused. An empty field has no `aria-valuenow` and `valueAsNumber` NaN.
- The caret keeps its place across a reformat (Zag `getNextCursorPosition`); on mount it sits at
  the end of the text, so a `FieldLabel` click focuses there (N14).
- The wheel steps only with `allowMouseWheel`, while the input has focus.
- Formats (R69): `formatOptions` and `locale` go through the kernel `text/number.ts` (UI SDK's
  parser, Zag's results; no `@internationalized/number`). A commit shows the format's decimals
  (`12.345` in a USD field → `$12.35`); percent text parses to a fraction (`12.5%` → `0.13`, Zag's
  rounding).
- Not built: a scrub area and its cursor (DS renders no `Scrubber`).

## In a lab Field (R70)

- The input is the Field's control part: it takes the control id (the `FieldLabel`'s `for`, so a
  label click focuses it; the steppers' `aria-controls` follow it), `aria-describedby` (the
  mounted `FieldDescription`) and `aria-errormessage` (the mounted `FieldError`, while the
  NumberInput itself is invalid).
- `invalid = error ?? field.invalid`, `disabled ?? field.disabled`, `readOnly ?? field.readOnly`,
  `required ?? field.required`. In a valid Field `invalid` is `false`, so out of range shows no
  invalid look (as Ark); outside a Field out of range is invalid (Zag).

## DS / Ark / Zag bugs not copied

| DS / Ark / Zag | Lab |
| --- | --- |
| In an invalid Field with a mounted `FieldError`, the input has no `aria-errormessage` (N14) | It names the error text |
| After a clamping blur, `onValueCommit` and `onFocusChange(false)` report the pre-clamp value (42 while the field shows 10) (N11) | They report the clamped value |
| `onValueInvalid` fires on every out-of-range flip, so also on the way back into range, with a wrong reason (57 + ArrowUp → `rangeUnderflow` at 10; `allowOverflow` 12 + Home → `rangeUnderflow` at 0) (N11) | Fires only on leaving the range. A step that stays out of range reports nothing in both |
| `focusInputOnChange={false}`: a stepper click leaves `data-focus` on the root with no DOM focus (N9) | `data-focus` follows DOM focus |
| `onFocusChange(false)` on Enter, and `onFocusChange(true)` on a stepper press without focus | Follows DOM focus only |
| `button.click()` on a stepper (a key or a screen reader) does nothing (N9) | Steps once |

## Deliberate differences

- Unparsable text (`-`, `.`) on Enter or blur goes back to the last value that parsed; Zag empties
  the field.
- A pasted or multi-character insert is checked as a whole: `12abc` is refused (Zag's
  `execCommand` path lets it in, N5).
- The wheel does nothing while read-only.
- A lone `.` in an empty percent field is refused (DS shows `0%`, N8).

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `import { NumberInput } from '@wallarm-org/design-system'` | `NumberInput` from the lab; the same props, minus the dropped ones |
| `onValueChange={({ value, valueAsNumber }) => …}` | `onValueChange={(value, details) => …}`; `details.valueAsNumber`, `details.reason`, `details.cancel()` keeps the old text |
| `onValueCommit={({ value, valueAsNumber }) => …}` | `onValueCommit={(value, { valueAsNumber, reason }) => …}`; after a clamping blur it gets the clamped value |
| `onValueInvalid={({ reason, value, valueAsNumber }) => …}` | the same object; fires only on leaving the range |
| `onFocusChange={({ focused }) => …}` | `onFocusChange={focused => …}`; follows DOM focus |
| `ids`, `asChild`, `dir`, `className` | gone (the kernel owns the ids; style through the root props) |
| `translations.valueText` | gone (DS sets none) |
| DS `Field` around it (Ark's) | the lab `Field`: the input takes the control id, the description and, while invalid, the error (R70) |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`number-input`, `number-input-input`…) and state attributes |
