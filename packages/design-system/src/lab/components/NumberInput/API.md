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

## Props (R67, R216)

```ts
interface NumberInputProps extends Omit<HTMLAttributes<HTMLDivElement>, ...>, TestableProps {
  value?: number | null;             // the number; null while empty or partial (`-`)
  defaultValue?: number | null;      // default 0, as DS's '0'
  onValueChange?: (value: number | null, details: NumberInputValueChangeDetails) => void;
  onValueCommit?: (value: number | null, details: NumberInputValueCommitDetails) => void;
  onValueInvalid?: (value: number | null, details: NumberInputValueInvalidDetails) => void;
  onFocusChange?: (focused: boolean, details: NumberInputFocusChangeDetails) => void;
  min?, max?, step?, largeStep?, smallStep?: number;
  allowMouseWheel?, allowOverflow?, clampValueOnBlur?, focusInputOnChange?, spinOnPress?: boolean;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;                   // default 'en-US'
  translations?: { increment?: string; decrement?: string };
  inputMode?: 'decimal' | 'numeric' | 'text';
  pattern?, name?, form?: string;
  disabled?, readOnly?, required?: boolean;   // default: the Field's
  invalid?: boolean;                 // default: the Field's invalid
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  ref?: Ref<HTMLDivElement>;
}
```

```ts
type NumberInputValueChangeReason = NumberInputReason;
  // | 'input-change'     // typing
  // | 'input-commit'     // Enter, blur
  // | 'step-key'         // arrows, Home/End
  // | 'increment-press' | 'decrement-press' | 'wheel'
  // | 'reset'            // form reset
  // | 'imperative'       // an agent's `increment`, `decrement` or `setValue`
type NumberInputValueChangeDetails = ChangeDetails<NumberInputValueChangeReason> & { valueAsString: string };
type NumberInputValueCommitReason = 'input-commit';
interface NumberInputValueCommitDetails { reason: NumberInputValueCommitReason; event?: Event; valueAsString: string }
type NumberInputValueInvalidReason = 'range-overflow' | 'range-underflow';
interface NumberInputValueInvalidDetails { reason: NumberInputValueInvalidReason; event?: Event; valueAsString: string }
interface NumberInputFocusChangeDetails { event: FocusEvent }
```

`imperative` is an agent's `increment`, `decrement` or `setValue`. The commit, invalid and focus details are notifications (fresh objects, no
`cancel()`).

### The value model (R216)

The value is the number the text reads as: `null` while the field is empty or holds a partial
number (`-`, `.`). The kernel keeps the text itself, and `details.valueAsString` carries it.

- `onValueChange` fires before every accepted text change, also one that keeps the number: typing
  `1` then `.` calls `(1, { valueAsString: '1' })`, then `(1, { valueAsString: '1.' })`.
  `details.cancel()` keeps the current text.
- A controlled `value` equal to the typed text's number keeps that text, so `1.`, `-`, `0.0` and a
  pasted `12.` survive a parent that stores the number. Any other value reformats the text (a value
  set from outside shows formatted).
- A typed value the parent ignores (it keeps `5`) stays in the input until Enter or blur, which put
  `5` back, as the string value did.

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
  is refused. An empty field has no `aria-valuenow` and the value `null`.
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
- `invalid = invalid ?? field.invalid`, `disabled ?? field.disabled`, `readOnly ?? field.readOnly`,
  `required ?? field.required`. In a valid Field `invalid` is `false`, so out of range shows no
  invalid look (as Ark); outside a Field out of range is invalid (Zag).

## DS / Ark / Zag bugs not copied

| DS / Ark / Zag | Lab |
| --- | --- |
| In an invalid Field with a mounted `FieldError`, the input has no `aria-errormessage` (N14) | It names the error text |
| After a clamping blur, `onValueCommit` and `onFocusChange(false)` report the pre-clamp value (42 while the field shows 10) (N11) | They report the clamped value |
| `onValueInvalid` fires on every out-of-range flip, so also on the way back into range, with a wrong reason (57 + ArrowUp → Zag's `rangeUnderflow` at 10; `allowOverflow` 12 + Home → `rangeUnderflow` at 0) (N11) | Fires only on leaving the range. A step that stays out of range reports nothing in both |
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

## Migration (`MIGRATION.md` → `number-input-api`)

| Today | Lab |
| --- | --- |
| `import { NumberInput } from '@wallarm-org/design-system'` | `NumberInput` from the lab; the same props, minus the dropped ones |
| `value` / `defaultValue` text (`'999'`, default `'0'`) | a number or `null` (`999`, default `0`) (#1) |
| `onValueChange={({ value, valueAsNumber }) => …}` | `onValueChange={(value, details) => …}`: `value` is the number, `details.valueAsString` the text, `details.reason`; `details.cancel()` keeps the old text (#1) |
| `onValueCommit={({ value, valueAsNumber }) => …}` | `onValueCommit={(value, { reason, event, valueAsString }) => …}`; after a clamping blur it gets the clamped value (#4) |
| `onValueInvalid={({ reason, value, valueAsNumber }) => …}` | `onValueInvalid={(value, { reason, event, valueAsString }) => …}`, reason `range-overflow` / `range-underflow`; fires only on leaving the range (#3) |
| `onFocusChange={({ focused }) => …}` | `onFocusChange={(focused, { event }) => …}`; follows DOM focus (#4) |
| `error` | `invalid` (#2) |
| `ids`, `asChild`, `dir`, `className` | gone (the kernel owns the ids; style through the root props) |
| `translations.valueText` | gone (DS sets none) |
| DS `Field` around it (Ark's) | the lab `Field`: the input takes the control id, the description and, while invalid, the error (R70) |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`number-input`, `number-input-input`…) and state attributes |
