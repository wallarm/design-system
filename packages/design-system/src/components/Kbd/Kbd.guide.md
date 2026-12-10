---
examples: [Group, Sizes, WithTooltip]
---

## About

Kbd shows a keyboard key as a small cap: ⌘, Esc, K. It only displays the shortcut. It does not listen for keys, so the handler that runs the shortcut is yours. For a value such as a token or a path, use `Code`.

One cap holds one key. A combination is several caps in a `KbdGroup`.

| Option | Values |
| --- | --- |
| Size | `xsmall` (16px), `small` (default, 20px), `medium` (24px) |
| Content | one key: a symbol, a letter or a short word such as Esc |
| On a tooltip | the cap restyles itself for the dark surface |

## Anatomy

| Element | Description |
| --- | --- |
| `Kbd` | Required. One key cap. |
| `KbdGroup` | Optional. Sets several caps in a row for a combination. |

## Best practices

- Do: Use to show a shortcut next to the action it runs: in a `Tooltip`, a menu item, a search field.
- Do: Put each key in its own cap and group them with `KbdGroup`.
- Do: Match the size to the text around it.
- Do: Show only shortcuts that work. Kbd binds nothing.
- Don't: Use for a code value, an ID or a path. Use `Code` instead.
- Don't: Use for a status or a count. Use `Badge` or `NumericBadge` instead.
- Don't: Restyle the cap. `className` is ignored; `size` is the only option.

### One cap for one key

A combination reads as separate keys when each has its own cap.

```dodont
do: OneKeyPerCap | Two caps: press ⌘, then K.
dont: KeysInOneCap | One wide cap reads as a single key that does not exist.
```

## Content

- Write Mac modifiers as symbols: ⌘, ⇧, ⌥, ⌃.
- Show the keys of the reader's platform: ⌘ on a Mac, Ctrl on Windows and Linux. Kbd does not swap them for you.
- Letters are uppercase: K, not k.
- Short key names keep their usual form: Esc, Tab, Ctrl.

## Accessibility

Kbd is static text in a `<kbd>` element; it takes no focus and ignores the pointer.

### Screen readers

- The content of the cap is read as text. A symbol such as ⌘ may be read unclearly or skipped, depending on the screen reader.
- `KbdGroup` is a `<kbd>` around the caps, the standard markup for a combination.

### Your part

- Do: Keep the shortcut next to a visible label of the action, so the cap is never the only hint.
- Do: Make sure the action can also be reached without the shortcut.
- Don't: Put a cap where it must be clicked. It ignores the pointer.

## Related

- `Code`: a value shown in monospace.
- `Tooltip`: the usual place for a shortcut hint.
- `DropdownMenu`: a shortcut beside a menu item.
