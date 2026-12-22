# Lab Kbd — API sketch

DS `Kbd` and `KbdGroup`, re-exported unchanged (`index.ts`). A `<kbd>` cap is display-only: no
role, no keys, no state, so there is no behaviors primitive to sit on and nothing to redesign. The
DS files carry no Ark or Zag import.

## Parts

| Part | Element | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Kbd` | `kbd` | `kbd` | the consumer's |
| `KbdGroup` | `kbd` | `kbd-group` | the consumer's |

## Props

The DS props, unchanged: `Kbd` takes `size` (`'xsmall' | 'small' | 'medium'`, default `'small'`)
and every `kbd` attribute; its `className` is dropped, as in the DS (the look is fixed). Inside a
Tooltip the cap restyles itself through the Tooltip content's `[&>[data-slot=kbd]]` classes, the
lab Tooltip's as well as the DS one's.

## Migration

None: the same component.
