# Lab OTPInput — API sketch

DS `OTPInput` on the behaviors `otpInput` primitive (the Zag pin-input model, R128), styled with
the DS classes (`components/InputOTP/classes.ts`, imported; Ark-free). The markup is DS's: a root
`div`, a control `div` holding the cells in groups with `aria-hidden` separators, then a hidden
input. No Ark/Zag type or import, and no hand memoization (the DS `useMemo` is not copied).

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| root | `div` (`ref`, rest props, `id`) | — | `pin-input` | the consumer's `data-testid` |
| control | `div.flex.items-center.gap-8` | — | `pin-input-control` | none |
| group | `div` (`otpInputGroupClassName`) | — | none | none |
| cell | `input` × `count` | `textbox` | `pin-input-input` | none (R71) |
| separator | `span aria-hidden` (`separator`) | — | none | none |
| hidden input | `input aria-hidden tabindex=-1 .sr-only` | — | `pin-input-hidden-input` | none |

The cells are named `pin code {i} of {n}`, or `translations.inputLabel(index, count)`.

## Props (R115)

```ts
interface OTPInputProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'dir' | …>, TestableProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?(details: { value: string[]; valueAsString: string; reason }): void;
  onValueComplete?(details: { value: string[]; valueAsString: string }): void;
  onValueInvalid?(details: { value: string; index: number }): void;
  count?: number;                 // default 6
  groupSize?: number;             // default 2; 0 = one group, no separator
  separator?: ReactNode;          // default '—'
  placeholder?: string;           // default ''
  type?: 'numeric' | 'alphanumeric' | 'alphabetic';   // default 'numeric' (Zag)
  pattern?: string;               // unanchored, over the cell's whole string (Zag)
  sanitizeValue?(value: string): string;              // paste only
  mask?, otp?, selectOnFocus?, blurOnComplete?, autoSubmit?, autoFocus?: boolean;
  disabled?, readOnly?, required?: boolean;           // default: the Field's
  error?: boolean;                // default: the Field's invalid
  name?, form?, id?: string;
  translations?: { inputLabel?(index: number, length: number): string };
  ref?: Ref<HTMLDivElement>;
}
```

`reason` is one of `input`, `paste`, `backspace`, `delete`, `imperative`; it is the only key the
details add. A handler typed with the DS details compiles unchanged.

## Behavior (R128, the Zag model)

Focus moves a microtask later and is clamped to the first empty cell; the Tab stop is the first
empty cell (the focused one while focused). Backspace and Delete splice the value; End goes to the
last filled cell; ArrowRight stops at the first empty cell. A paste is validated whole (after
`sanitizeValue`) and applied a frame later; focus then goes to `min(filled, count-1)`.
`onValueComplete` fires only on the change into complete, never on mount. The hidden input holds
the joined value and fires a bubbling `input` event per change, so a root `onChange` hears it.

## In a lab Field (R129)

- The hidden input is the Field's control part: it takes the control id (the `FieldLabel`'s `for`)
  and `aria-describedby` (the mounted `FieldDescription`).
- `invalid = error ?? field.invalid`, `disabled ?? field.disabled`, `readOnly ?? field.readOnly`,
  `required ?? field.required` (R56). `required` lands on the hidden input.

## Named items

| # | DS / Ark / Zag | Lab |
| --- | --- | --- |
| O1 (not copied) | The DS always passes `invalid={error}`, so an invalid Field never reaches the cells | `error ?? field.invalid`: an invalid Field marks the cells `aria-invalid` / `data-invalid`; an own `error={false}` still wins |
| O2 (not copied) | A `FieldLabel` click focuses the `aria-hidden` hidden input; typing fills it and no cell | The `for` is unchanged; the hidden input's focus handler moves focus a microtask later to the tab-stop cell (`min(filled, count-1)`), so typing fills the cells |
| O3 (copied) | The Field description sits on the `aria-hidden` hidden input, so no one hears it; the cells have only `aria-label` | The same: `aria-describedby` on the hidden input. Known a11y gap; moving it to the cells would be a deviation |
| O4 (not copied) | `readOnly` sets `readonly` but Backspace, Delete and paste still edit (Zag's machine never reads it) | `readOnly` blocks typing, Backspace, Delete and paste; arrows, Home, End and Enter still work |
| R5 | Ark writes `dir="ltr"` on the root, control and cells; `dir` is a div prop | No `dir` attribute; `dir` is not a prop (a type error), and the arrows are ltr |
| ids | Ark's root id is `pin-input:${id}` and the cells `pin-input:${id}:${i}` | `id` lands verbatim on the root; the cells and hidden input get kernel ids (the Field's control id on the hidden input) |

## Analytics and test ids (R71)

As DS: the root `div` takes the rest props, `data-testid` and `ref`; the cells take none, and there
are no derived test ids. See [ANALYTICS_GAPS.md](./ANALYTICS_GAPS.md).

## Migration (today → lab)

Imports only:

| Today | Lab |
| --- | --- |
| `import { OTPInput } from '@wallarm-org/design-system'` | `OTPInput` from the lab; the same props and callback shapes |
| `asChild`, `ids` (Ark) | gone (the kernel owns the ids) |
| `dir` | gone (R5) |
| `id` → `pin-input:${id}` on the root | `id` verbatim on the root |
| DS `Field` around it (Ark's) | the lab `Field`: the hidden input takes the control id and description; a label click focuses a cell (O2); an invalid Field reaches the cells (O1) |
| `data-scope` / `data-part`, Zag ids | gone; style on `data-slot` (`pin-input`, `pin-input-input`…) and the state attributes |
