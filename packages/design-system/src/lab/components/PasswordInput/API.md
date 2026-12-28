# Lab PasswordInput — API sketch

DS `PasswordInput` on the behaviors `passwordInput` primitive (`PasswordInputRoot`,
`PasswordInputControl` with `data-slot="input"`, `PasswordInputToggle`) and the lab `Tooltip`, with
the DS InputGroup and Input classes and the lab Field. No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `PasswordInput` | DS `InputGroup` `div` | `group` | `password-input` | the consumer's `data-testid` |
| the input | the lab `Input` (`ref`), `type="password"` / `"text"` | `textbox` (native) | `input` | — |
| the toggle | `button type="button"`, `tabindex="-1"`, `aria-label` `Show password` / `Hide password`, in a lab `TooltipTrigger asChild` | — | — | — |

## Props

```ts
interface PasswordInputProps extends Omit<InputProps, 'type'> {}
```

The lab Input's props (R215), so DS `error` is `invalid`. `className`, `size` and `data-testid`
go to the group; the rest to the input.

## In a lab Field

The input is the lab Input, so everything in Input/API.md holds: the control part (R54), Ark's ids
and references (R55), `own ?? field` (R56), the label following an own `id` (R57), inheritance
(R58). The toggle reads `disabled ?? field.disabled` from the Field, so it is disabled with the
input.

## Behavior

- Kept from DS (R63): `tabindex="-1"` on the toggle, so the reveal is pointer-only, and its label
  that changes with the state ("Show password" / "Hide password"), so the twin passes
  `pressedState={false}` and the toggle has no `aria-pressed`. The tooltip is the lab Tooltip with
  Ark's 400 ms open delay.
- From the primitive (`MIGRATION.md` → `password-input-api` #3, #4): a pointer press keeps focus and
  the caret in the field; the password hides again on submit, reset and `pagehide`; the control asks
  for `current-password` with spellcheck, autocorrect and autocapitalize off; `data-capslock` while
  Caps Lock is on; an agent never reads the value.
- The Field's id becomes the primitive's `controlId` (an own `id` wins, R57); its `readOnly` and
  `required`, and the resolved `disabled`, are primitive options.

## DS / Ark bugs not copied

As the lab Input (R56, R57). The DS toggle's tooltip is Ark's, and the lab's is the kernel's, so it
does not nest with Ark overlays (spec step 3 §4).

## Migration (`MIGRATION.md` → `password-input-api`)

| Today | Lab |
| --- | --- |
| `import { PasswordInput } from '@wallarm-org/design-system'` | `PasswordInput` from the lab; `error` → `invalid` (#1) |
| reads the DS (Ark) `Field` through the DS Input | reads the lab `Field` through the lab Input (#2) |
| the toggle's tooltip is Ark's (`TooltipTrigger` attrs, Zag ids) | the lab Tooltip's |
