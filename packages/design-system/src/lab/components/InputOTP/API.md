# Lab OTPInput — API

DS `OTPInput` on the behaviors `otpInput` primitive (the Zag pin-input model, R128), styled with
the DS classes (`components/InputOTP/classes.ts`, imported; Ark-free). The markup is DS's: a root
`div`, a control `div` holding the cells in groups with `aria-hidden` separators, then a hidden
input. No Ark/Zag type or import, and no hand memoization (the DS `useMemo` is not copied).

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| root | `div` (`ref`, rest props, `id`) | — | `pin-input` | the consumer's `data-testid` |
| control | `div` (`otpInputControlVariants({ size })`) | — | `pin-input-control` | none |
| group | `div` (`otpInputGroupVariants({ size })`) | — | none | none |
| cell | `input` × `count` | `textbox` | `pin-input-input` | none (R71) |
| separator | `span aria-hidden` (`separator`) | — | none | none |
| hidden input | `input aria-hidden tabindex=-1 .sr-only` | — | `pin-input-hidden-input` | none |

The cells are named `pin code {i} of {n}`, or `translations.inputLabel(index, count)`.

## Props (`otp-input-api`, spec §3.6, R142)

```ts
type OTPInputValueChangeReason = 'input-change' | 'paste' | 'imperative';
type OTPInputValueChangeDetails = ChangeDetails<OTPInputValueChangeReason>; // reason, event?, cancel(), canceled
type OTPInputValueCommitReason = 'input-change' | 'paste' | 'imperative';
interface OTPInputValueCommitDetails { reason: OTPInputValueCommitReason; event?: Event } // no cancel
interface OTPInputValueInvalidDetails { index: number; event?: Event }
interface OTPInputTranslations { inputLabel?: (index: number, count: number) => string }

interface OTPInputProps extends Omit<ComponentProps<'div'>, OwnKeys | 'dir' | 'ref'>, TestableProps {
  value?: string;                 // the joined code, '' empty; cells = value.split(''), padded / cut to count
  defaultValue?: string;          // default ''
  onValueChange?: (value: string, details: OTPInputValueChangeDetails) => void;
  onValueCommit?: (value: string, details: OTPInputValueCommitDetails) => void;
  onValueInvalid?: (value: string, details: OTPInputValueInvalidDetails) => void;
  count?: number;                 // default 6
  groupSize?: number;             // default 2; 0 = one group, no separator
  separator?: ReactNode;          // default '—'
  placeholder?: string;           // default ''
  size?: 'default' | 'display';   // default 'default'; display: the large cells, as DS
  type?: 'numeric' | 'alphanumeric' | 'alphabetic';   // default 'numeric' (Zag)
  pattern?: string;               // unanchored, over the cell's whole string (Zag)
  sanitizeValue?: (value: string) => string;          // paste only
  mask?, otp?, selectOnFocus?, blurOnComplete?, autoSubmit?, autoFocus?: boolean;
  disabled?, readOnly?, required?, invalid?: boolean; // default: the Field's
  name?, form?: string;
  id?: string;                    // verbatim on the root
  translations?: OTPInputTranslations;
  ref?: Ref<HTMLDivElement>;
}
```

- `onValueChange` runs before the change, never on mount. `details` is the kernel's object as is:
  `details.cancel()` keeps the current code (uncontrolled), and `canceled` reads it. Typing,
  Backspace and Delete are all `'input-change'`; `details.event` (a `KeyboardEvent` key or an
  `InputEvent` `inputType`) tells them apart.
- `onValueCommit` is a notification (no `cancel`): only on the change into complete, never on
  mount, never while the code stays full. `'imperative'` (no `event`) when the parent's controlled
  `value` filled it.
- `onValueInvalid(value, { index, event })`: `value` is the typed or pasted string that failed
  `type` / `pattern`; `index` is the focused cell.
- The root keeps the native `div` handlers: `onChange` hears the hidden input's bubbling `input`
  (as DS); `onInvalid` is the native event, unrelated to `onValueInvalid`.
- No hooks: clear the code by setting the controlled `value` to `''` (a controller is deferred).

Exports: `OTPInput`; types `OTPInputProps`, `OTPInputValueChangeReason`,
`OTPInputValueChangeDetails`, `OTPInputValueCommitReason`, `OTPInputValueCommitDetails`,
`OTPInputValueInvalidDetails`, `OTPInputTranslations`.

## Behavior (R128, the Zag model)

Focus moves a microtask later and is clamped to the first empty cell; the Tab stop is the first
empty cell (the focused one while focused). Backspace and Delete splice the value; End goes to the
last filled cell; ArrowRight stops at the first empty cell. A paste is validated whole (after
`sanitizeValue`) and applied a frame later; focus then goes to `min(filled, count-1)`.
`onValueCommit` fires only on the change into complete, never on mount. The hidden input holds
the joined value and fires a bubbling `input` event per change, so a root `onChange` hears it.

## In a lab Field (R129)

- The hidden input is the Field's control part: it takes the control id (the `FieldLabel`'s `for`)
  and `aria-describedby` (the mounted `FieldDescription`).
- `invalid ?? field.invalid`, `disabled ?? field.disabled`, `readOnly ?? field.readOnly`,
  `required ?? field.required` (R56). `required` lands on the hidden input.

## Named items

| # | DS / Ark / Zag | Lab |
| --- | --- | --- |
| O1 (not copied) | The DS always passes `invalid={error}`, so an invalid Field never reaches the cells | `invalid ?? field.invalid`: an invalid Field marks the cells `aria-invalid` / `data-invalid`; an own `invalid={false}` still wins |
| O2 (not copied) | A `FieldLabel` click focuses the `aria-hidden` hidden input; typing fills it and no cell | The `for` is unchanged; the hidden input's focus handler moves focus a microtask later to the tab-stop cell (`min(filled, count-1)`), so typing fills the cells |
| O3 (copied) | The Field description sits on the `aria-hidden` hidden input, so no one hears it; the cells have only `aria-label` | The same: `aria-describedby` on the hidden input. Known a11y gap; moving it to the cells would be a deviation |
| O4 (not copied) | `readOnly` sets `readonly` but Backspace, Delete and paste still edit (Zag's machine never reads it) | `readOnly` blocks typing, Backspace, Delete and paste; arrows, Home, End and Enter still work |
| R5 | Ark writes `dir="ltr"` on the root, control and cells; `dir` is a div prop | No `dir` attribute; `dir` is not a prop (a type error), and the arrows are ltr |
| ids | Ark's root id is `pin-input:${id}` and the cells `pin-input:${id}:${i}` | `id` lands verbatim on the root; the cells and hidden input get kernel ids (the Field's control id on the hidden input) |

## Analytics and test ids (R71)

As DS: the root `div` takes the rest props, `data-testid` and `ref`; the cells take none, and there
are no derived test ids. See [ANALYTICS_GAPS.md](./ANALYTICS_GAPS.md).

## Migration from `components/InputOTP` (`otp-input-api`)

| # | DS (before) | Lab (after) | Codemod |
| --- | --- | --- | --- |
| B1 | `value` / `defaultValue: string[]` | `string` | partial: array literals of string literals → joined; report variables / state |
| B2 | `onValueChange({ value, valueAsString })` | `onValueChange(value, details)` | partial: an inline arrow reading only `p.valueAsString` / `{ valueAsString }` → `(value) => …`; report `.value` reads and named handlers |
| B3 | `onValueComplete({ value, valueAsString })` | `onValueCommit(value, { reason, event })` | yes: rename + the B2 rule |
| B4 | `onValueInvalid({ value, index })` | `onValueInvalid(value, { index, event })` | yes for inline arrows; report otherwise |
| B5 | `error?: boolean` | `invalid?: boolean` | yes: a literal `error={false}` is deleted (a no-op in DS; `invalid={false}` would block the Field, O1); bare / `{true}` → `invalid`; `{expr}` → `invalid={expr}` |
| B6 | Ark `asChild`, `ids`, `dir` | removed | report |
| B7 | `id` as `pin-input:${id}`, cell ids `pin-input:${id}:${i}`, `data-scope` / `data-part` | `id` verbatim, kernel ids, `data-slot` + state attributes | report `pin-input:` strings and selectors |
| B8 | `vi.mock` of the subpath with the old shape | — | report every mock |

Behavior fixes (notes only, no codemod): O1 an invalid Field reaches the cells, O2 a label click
focuses a cell, O4 `readOnly` blocks edits. The lab `Field` replaces the DS (Ark) `Field` around it.
See `../MIGRATION.md` for the consumer counts and the swap-time edits.
