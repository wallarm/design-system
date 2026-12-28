# Lab Textarea — API sketch

DS `Textarea` on the lab Field: the DS markup (a `relative` wrapper, the native `<textarea>`, the
resize glyph), the DS recipes (`inputVariants`, `textareaHeightVariants`,
`textareaPaddingVariants`) and DS `useAutoResize`, all imported (they are Ark-free), plus the
Field's control attrs, on the behaviors `textarea` primitive (`TextareaRoot`): the value stays
native; the primitive adds a form reset back to `defaultValue`, the agent's `setValue` / `clear` and
its `data-*` states. Its `autoResize` stays off: DS `useAutoResize` keeps the row-based heights. The
`<textarea>` is `data-slot="textarea-control"`, since DS's `textarea` slot is the wrapper. No
Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Textarea` | a `div` wrapper holding the `textarea` (`ref`) and, without auto-resize, the 12 × 12 resize glyph (`aria-hidden`) | `textbox` (native) | `textarea` (wrapper) | the consumer's `data-testid`, on the `textarea` |

## Props

```ts
interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'children'>, TestableProps {
  size?: TextareaSize;          // 'default' | 'medium' | 'small' | 'inline-edit'
  invalid?: boolean;            // default: the Field's invalid
  minRows?: number;             // auto-resize floor (default 1 with maxRows)
  maxRows?: number;             // turns auto-resize on; overflow scrolls past it
  ref?: Ref<HTMLTextAreaElement>;
}
```

The lab owns the type (R215): DS `error` is `invalid`, `size` is the plain `TextareaSize` union (no
cva `null`); `className` and `children` stay omitted, as in DS. The cva key `error` stays internal.

## In a lab Field

As the lab Input (see Input/API.md): the control part (R54), Ark's ids and references (R55),
`invalid ?? field.invalid` and `disabled ?? field.disabled` with an own `undefined` never erasing
(R56), an own `id` the label follows (R57), disabled inherited through the Field (R58), nothing
from a fieldset-mode Field (R59). `ref` is composed with `useAutoResize`'s ref and the Field's
control ref through two nested behaviors `useMergedRef` calls, so the Field's stable `adopt` never
re-adopts.

## DS / Ark bugs not copied

| DS / Ark | Lab |
| --- | --- |
| an own `undefined` erases the Field's attr (R56) | the Field's value stays |
| an own `id` leaves `FieldLabel htmlFor` dangling (R57) | the label follows the id |

Kept from DS:

- `aria-invalid` and `aria-disabled` always render, as `"true"` / `"false"` (R61).
- **The rows rule.** `rows={effectiveMinRows}` comes after the consumer props, so without
  auto-resize a consumer `rows` is dropped (`rows` is `undefined` and the height is the size's
  `min-h`). Copied for look parity (the default size is about 76 px tall, not the 98 px a
  consumer `rows` would give); the fix
  would be `rows={effectiveMinRows ?? props.rows}`.
- Auto-resize heights match the DS: 38 / 38 / 78 / 118 px for 0 / 1 / 3 / 7 lines with
  `minRows=1 maxRows=5`, `overflow-y: auto` at the cap.

## Migration (`MIGRATION.md` → `textarea-api`)

| Today | Lab |
| --- | --- |
| `import { Textarea } from '@wallarm-org/design-system'` | `Textarea` from the lab; `error` → `invalid` (#1) |
| reads the DS (Ark) `Field` | reads the lab `Field`; inside a DS Field it takes nothing (#2) |
| `data-scope="field" data-part="textarea"` | gone; style on `data-slot` |
