# Lab PasswordComplexity — API sketch

DS `PasswordComplexity` with the same API and look: the component and `passwordValidators` are
the DS files, re-exported (a DS `List` of `ListItem`s with a `Check` / `Dot` `ListIcon`; no Ark,
no behavior). No Ark/Zag type or import.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `PasswordComplexity` | `ul` | `list` | `list` | the consumer's |
| item | `li` | `listitem` | `list-item` | `--item` |
| item icon | `span` | — | `list-icon` | `--item--icon` |

## Props

The DS's, unchanged: `items: { id, label, met }[]`, `spacing` (default 4) and the rest of the
DS `List` props but `variant` and `marker`. `passwordValidators`: `minLength(n)`, `hasUppercase`,
`hasLowercase`, `hasNumber`, `hasSymbol`, `passwordsMatch`.

## Differences from DS

None. The `Interactive` story types into the lab `Input` instead of the DS one.

## Migration

None: import from the lab path instead of `components/PasswordComplexity`.
