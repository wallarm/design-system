# Lab PasswordInput — API sketch

DS `PasswordInput` on the lab `Input` and the lab `Tooltip` (R63): DS's `useState` reveal toggle in
a DS `InputGroup` (re-exported from DS, Ark-free). No behavior primitive and no UI SDK port. No
Ark/Zag type or import.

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

## Behavior (DS's, R63)

- A click on the toggle switches the type and the label; Chromium then focuses the toggle (a
  clicked `tabindex=-1` button takes focus), as the DS.
- `tabindex="-1"`: Tab from the input skips the toggle, so the reveal is pointer-only. The DS story
  text says the toggle is reachable by keyboard; it is not (the lab story overview names it).
- The tooltip is the lab Tooltip with Ark's 400 ms open delay.
- Not ported from UI SDK (not in the oracle): hide on submit, Caps Lock, `aria-pressed`, selection
  restore.

## DS / Ark bugs not copied

As the lab Input (R56, R57). The DS toggle's tooltip is Ark's, and the lab's is the kernel's, so it
does not nest with Ark overlays (spec step 3 §4).

## Migration (`MIGRATION.md` → `password-input-api`)

| Today | Lab |
| --- | --- |
| `import { PasswordInput } from '@wallarm-org/design-system'` | `PasswordInput` from the lab; `error` → `invalid` (#1) |
| reads the DS (Ark) `Field` through the DS Input | reads the lab `Field` through the lab Input (#2) |
| the toggle's tooltip is Ark's (`TooltipTrigger` attrs, Zag ids) | the lab Tooltip's |
