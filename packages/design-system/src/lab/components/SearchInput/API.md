# Lab SearchInput — API sketch

DS `SearchInput` on the lab InputGroup and Input and the behaviors `InputClear` part. Same props,
markup and classes as DS. No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `SearchInput` | the lab InputGroup `div` | `group` | `search-input` | the consumer's `data-testid` |
| the input | the lab `Input` (`ref`) | `textbox` (native) | `input` | — |
| the clear button | `InputClear`: `button type="button"`, `aria-label="Clear"` | `button` | `input-clear` | — |

## Props

The DS `SearchInputProps`: `value`, `defaultValue`, `onChange(value)`, `onClear()`, `size`
(`default`, `medium`, `small`), `disabled`, `ref`, and the native input attributes.

## Behavior

- The clear button stays mounted (`keepMounted="inert"`): while there's nothing to clear it is
  `opacity-0`, `pointer-events-none`, `disabled`, `aria-hidden` and `inert`, so the field never jumps, as DS.
- A press calls `onClear()`, then `onChange('')` through the field's own `input` event (reason
  `clear-press`), and puts focus back in the field (UI SDK's; DS left it on the button).
- Escape in a filled field clears it too, like a native search field.

## Migration (`MIGRATION.md` → `search-input-api`)

| Today | Lab |
| --- | --- |
| focus stays on the clear button | focus goes back to the field (#1) |
| Escape does nothing | Escape clears a filled field (#2) |
