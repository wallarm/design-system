# Lab Input — API sketch

DS `Input` on the lab Field: a native `<input>`, styled with the DS `inputVariants`
(`components/Input/classes.ts`, imported), with the Field's control attrs under its own props. No
behavior primitive (R62): the DS Input has none beyond the native element. No Ark/Zag type or
import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Input` | `input` | `textbox` (native) | `input` | the consumer's `data-testid` |

`inputVariants` is re-exported from DS.

## Props

```ts
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & TestableProps & {
  error?: boolean;                       // default: the Field's invalid
  size?: 'default' | 'medium' | 'small' | 'inline-edit';   // DS inputVariants, default 'default'
  ref?: Ref<HTMLInputElement>;
};
```

The DS `InputProps` type, unchanged (`components/Input/Input.tsx`).

## In a lab Field

- **Control part (R54).** The input registers with the Field and takes its control attrs: the
  control id (the `FieldLabel`'s `for`, so a label click focuses it), `aria-describedby` (the
  mounted `FieldDescription`), `aria-errormessage` (the mounted `FieldError`, while invalid),
  native `required` / `readOnly`, `data-invalid` / `data-required` / `data-readonly`. Ids and
  references are Ark's (R55, see Field/API.md).
- **Precedence (R56).** `error ?? field.invalid`, `disabled ?? field.disabled`, and every other
  own prop over the Field's attr, key by key; an own `undefined` never erases the Field's value
  (DS spreads `{...field.getInputProps(), ...props}`, so `id={undefined}` erases the control id).
- **Own `id` (R57).** The input keeps it and the `FieldLabel`'s `for` follows it. With Ark the
  label still names the Field's id, which no element has, so a label click does nothing.
- **Inheritance (R58).** Through the Field: a Field in a disabled fieldset-mode Field is disabled,
  and so is its input.
- A fieldset-mode Field (R59) gives an input nothing: wrap it in its own Field.
- Under `FieldControlScope value={null}` (the Select search input, R64) it takes the Field's
  `invalid` and `disabled` but not its id or references.
- `ref` is composed with the Field's control ref through behaviors `useMergedRef`: the Field's ref
  is the kernel's stable `adopt`, and a new merged callback each render would re-adopt and loop.

## DS / Ark bugs not copied

| DS / Ark | Lab |
| --- | --- |
| `id={undefined}` (or any own `undefined`) erases the Field's attr (R56) | the Field's value stays |
| an own `id` leaves `FieldLabel htmlFor` dangling (R57) | the label follows the id |

Kept (R61): `aria-invalid` and `aria-disabled` always render, as `"true"` / `"false"`.

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `import { Input } from '@wallarm-org/design-system'` | `Input` from the lab; props unchanged |
| reads the DS (Ark) `Field` through `useFieldContext()` | reads the lab `Field`; inside a DS Field it takes nothing |
| `<Input id='mine'>` in a Field: the label names nothing | the label names `mine` |
| `data-scope="field" data-part="input"` | gone; style on `data-slot="input"` |
