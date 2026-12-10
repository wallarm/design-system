---
examples: [LabelledButton, InInlineCodeSnippet, InCodeSnippet, ValueText, DropdownMenuItemWithToast]
---

## About

Copyable makes any element copy a value on click and confirm it. It is a behavior, not a visible component: it draws nothing of its own and adds the click to the one element you wrap, such as a `Button`, a line of text or a menu item.

The confirmation depends on what the element can do. A button changes itself: the icon turns into a check, the label into "Copied". Plain text shows a tooltip. A menu item, which is gone after the click, hands over to a `Toast`. The state resets after two seconds.

| Option | What it gives |
| --- | --- |
| `text` | What goes to the clipboard: a string, or a function read at the moment of the click |
| `tooltip` | "Click to copy" on hover, "Copied" after the click. Pass your own words as a string or a pair |
| `onCopied` | A callback on copy, for a toast |
| `resetDelay` | How long the copied state lasts, 2000 ms by default |

## Anatomy

| Element | Description |
| --- | --- |
| `Copyable` | Required. Wraps exactly one element and makes it copy on click. |
| `CopyableIcon` | Optional. A copy icon that turns into a check after the click. |
| `CopyableLabel` | Optional. A label that switches to "Copied" and keeps the width of the longer text. |

## Best practices

- Do: Use to copy a value the reader will paste somewhere else: an ID, a token, a command, a link.
- Do: Confirm in the element when it can change: `CopyableIcon` and `CopyableLabel` in a button, with `tooltip` on an icon-only one.
- Do: Use the tooltip alone for clickable text with no icon, such as a value in an `Attribute`.
- Do: Use `onCopied` with a neutral `Toast` only when the element disappears after the click, as a menu item does.
- Do: Pass `text` as a function when the value changes between renders, such as the content of an editor.
- Don't: Confirm twice. A button that shows a check does not also need a toast.
- Don't: Wrap a snippet of code yourself. Use `CodeSnippet` instead: its copy button and the inline snippet already copy.
- Don't: Wrap a whole card or a table row. Copy belongs to one value; put a copy button beside it.
- Don't: Use to copy a path from `ParameterPath`. It has its own copy format.

### Confirm the copy in place

Click both buttons. The reader has to see that the click worked.

```dodont
do: ConfirmsInPlace | The icon turns into a check and the tooltip says "Copied".
dont: SilentCopy | Nothing changes after the click, so the reader clicks again or stops trusting it.
```

## Content

- The idle label says what is copied: "Copy link", "Copy code". The copied label is "Copied".
- Keep the tooltip to the default "Click to copy" unless the value needs naming: "Copy request ID".
- The toast says "Copied" and nothing more.

## Accessibility

Copyable adds a click handler and nothing else. The keyboard and the role are those of the element you wrap.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] | Copies, when the wrapped element is a button |
| [[Space]] | Copies, when the wrapped element is a button |

### Focus

- Copyable does not make its child focusable. A wrapped `Button` is in the tab order; wrapped plain text is not.
- Focus stays on the element after the copy.

### Screen readers

- `CopyableLabel` keeps both labels in the page and hides the one that is not showing, so the name of the button changes to "Copied".
- `CopyableIcon` only swaps the picture. An icon-only button is named by its `aria-label`.

### Your part

- Do: Wrap a `Button` wherever copying has to work from the keyboard.
- Do: Give an icon-only copy button an `aria-label` that names the value: "Copy token".
- Do: Keep the value itself visible as text next to the button, so it can also be selected by hand.
- Don't: Make plain text the only way to copy something important. It cannot be reached with [[Tab]].

## Related

- `CodeSnippet`: code with a copy button built in.
- `Button`: the usual element to wrap.
- `Toast`: the confirmation for a copy from a menu.
- `Tooltip`: the hint and the "Copied" confirmation.
