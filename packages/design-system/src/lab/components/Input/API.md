# Lab Input — API sketch

DS `Input` on the behaviors `input` primitive (`InputRoot`) and the lab Field: a native `<input>`,
styled with the DS `inputVariants` (`components/Input/classes.ts`, imported), with the Field's
control attrs under its own props. The value stays native (`value`, `defaultValue`, `onChange`);
the primitive adds a form reset back to `defaultValue`, the agent's `setValue` / `clear` and
`data-filled` / `data-disabled` / `data-readonly` / `data-required`, which no DS class reads.
`readOnly` and `required` (own, else the Field's) go to the primitive, which writes them. No
Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Input` | `input` | `textbox` (native) | `input` | the consumer's `data-testid` |

`inputVariants` is re-exported from DS.

## Props

```ts
type InputSize = 'default' | 'medium' | 'small' | 'inline-edit';   // DS inputVariants

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, TestableProps {
  size?: InputSize;                      // default 'default'
  invalid?: boolean;                     // default: the Field's invalid
  ref?: Ref<HTMLInputElement>;
}
```

The lab owns the type (R215): DS `error` is `invalid`, and `size` is the plain union, not the cva
`VariantProps` (no `null`). The cva key `error` stays internal (`inputVariants({ error: invalid })`).

## In a lab Field

- **Control part (R54).** The input registers with the Field and takes its control attrs: the
  control id (the `FieldLabel`'s `for`, so a label click focuses it), `aria-describedby` (the
  mounted `FieldDescription`), `aria-errormessage` (the mounted `FieldError`, while invalid),
  native `required` / `readOnly`, `data-invalid` / `data-required` / `data-readonly`. Ids and
  references are Ark's (R55, see Field/API.md).
- **Precedence (R56).** `invalid ?? field.invalid`, `disabled ?? field.disabled`, and every other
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

## Migration (`MIGRATION.md` → `input-api`)

| Today | Lab |
| --- | --- |
| `import { Input } from '@wallarm-org/design-system'` | `Input` from the lab; `error` → `invalid` (#1) |
| reads the DS (Ark) `Field` through `useFieldContext()` | reads the lab `Field`; inside a DS Field it takes nothing (#2) |
| `<Input id='mine'>` in a Field: the label names nothing | the label names `mine` (#2) |
| `data-scope="field" data-part="input"` | gone; style on `data-slot="input"` |
