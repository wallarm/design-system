# Lab InputGroup — API sketch

DS `InputGroup`, `InputGroupAddon` and `InputGroupText` on the behaviors `inputGroup` primitive (the
`InputGroup` part). Same props and classes as DS. No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `InputGroup` | `div` | `group` | `input-group` (a composite passes its own, like `search-input`) | the consumer's `data-testid` |
| `InputGroupAddon` | `div` | `group` | `input-group-addon` | `<testid>--addon` |
| `InputGroupText` | DS `Text` (re-exported) | — | — | `<testid>--text` |

## Props

```ts
interface InputGroupProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  size?: 'default' | 'medium' | 'small' | 'inline-edit'; // default 'default'
  clearOnEscape?: boolean;                                // lab: default true
  'data-slot'?: string;
  ref?: Ref<HTMLDivElement>;
}
```

## Behavior

- A press on the group's own text, icons or padding focuses the field (`focusFromSurroundings`); a
  press on a button, link, input, label or `[tabindex]` keeps its own behavior. DS put this on the
  addon and skipped only buttons; the addon here has no handler of its own.
- The group writes the field's `data-filled`, `data-disabled` (a `<fieldset>` too) and
  `data-readonly`, following a field rendered late or swapped. No DS class reads them; the DS
  classes still key off the child's `[data-readonly=true]`.
- `clearOnEscape`: with an `InputClear` inside (SearchInput), Escape in a filled field empties it.

## Migration (`MIGRATION.md` → `input-group-api`)

| Today | Lab |
| --- | --- |
| a press on an addon focuses the field | a press on any non-interactive part of the group does (#1) |
