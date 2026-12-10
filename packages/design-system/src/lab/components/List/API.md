# Lab List — API sketch

DS `List` with the same API and look: `List`, `ListItem` and `ListIcon` are the DS files,
re-exported (no Ark, no behavior). No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `List` | `ul`, or `ol` with `variant='ordered'` | `list` | `list` | the consumer's |
| `ListItem` | `li` | `listitem` | `list-item` | `--item` |
| `ListIcon` | `span` | — | `list-icon` | `--icon`, under its item (`{root}--item--icon`) |

## Props

The DS's, unchanged: `variant?: 'ordered' | 'unordered'`, `spacing?: 0 | 2 | 4 | 8 | 12 | 16 | 24`,
`marker?: 'none' | 'disc' | 'decimal'`.

## Differences from DS

None.

## Migration

None: import from the lab path instead of `components/List`.
