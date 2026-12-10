---
examples: [WithFooter, WithDescription, WithFooterLeftActions, Sizes, Scrollable, Controlled, NoClosableOnEsc, WithNested, WithTabs]
---

## About

Dialog is a centered panel that stops the page until the user answers it: confirm a delete, rename an item, fill a short form. For work the user does beside the page, `Drawer` is the sibling: the same parts, anchored to the side.

It is built from parts: a header with the title and a close button, a body that scrolls, a footer with the decision. The page behind is dimmed and cannot be used until the dialog closes.

| Option | What it gives |
| --- | --- |
| `width` | 400 for a confirmation, 560 by default, 960 for wider content |
| `open`, `onOpenChange` | Opening and closing from your own state |
| `closeOnEscape`, `closeOnOutsideClick` | Set to `false` for a decision that must not be dismissed by reflex |

## Anatomy

| Element | Description |
| --- | --- |
| `DialogTrigger` | Optional. Wraps your own `Button`, which opens the dialog. |
| `DialogContent` | Required. The panel, with its backdrop. |
| `DialogHeader` | Required. Holds the title and adds the close button on its own. |
| `DialogTitle` | Required. The name of the dialog, read out when it opens. |
| `DialogDescription` | Optional. A line under the title that states the consequence. |
| `DialogBody` | Optional. The content. It scrolls when it is too tall. |
| `DialogFooter` + `DialogFooterControls` | Optional. The deciding pair on the right, a secondary control on the left. |

## Best practices

- Do: Use for a short task or decision that has to be settled before the user goes on.
- Do: Keep one primary action in the footer, last on the right, with Cancel as a ghost button beside it.
- Do: Pick the smallest width that fits the content. If the widest still scrolls, the task belongs on a page.
- Do: Use the destructive color on the confirm button when the action cannot be undone.
- Don't: Use for details or editing the user does while looking at the page. Use `Drawer` instead.
- Don't: Use for a few controls or a detail tied to one element. Use `Popover` instead.
- Don't: Use to say that something worked. Use `Toast` instead.
- Don't: Open a dialog from a dialog, except to confirm a risky step. Never go past two deep: a longer flow is a `Drawer` or a page.

## Content

- The title names the action or asks the question: "Delete rule?", "Rename API key".
- The description says what will happen, not "Are you sure?".

### The buttons answer the title

The confirm button repeats the verb of the title, so the footer makes sense on its own.

```dodont
do: NamedActions | The button says what it does, and the color warns that it deletes.
dont: YesNoActions | Yes and No mean nothing without rereading the question.
```

## Accessibility

Dialog is modal for the keyboard and for screen readers: focus stays inside it and the page behind is hidden from both.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the dialog |
| [[Tab]] | Moves to the next control inside the dialog |
| [[Shift]] [[Tab]] | Moves to the previous control inside the dialog |
| [[Esc]] | Closes the dialog and returns focus to the trigger |

### Focus

- Opening moves focus to the first control in the panel. With no control in the header, that is the close button.
- Focus cannot leave the dialog while it is open, and the page behind does not scroll.
- Closing returns focus to the element that opened it.

### Screen readers

- The panel is announced as a dialog, named by `DialogTitle` and described by `DialogDescription`.
- The trigger says that it opens a dialog and whether it is open.

### Your part

- Do: Always include a `DialogTitle`. Without it the dialog has no name.
- Do: Leave [[Esc]] and the close button working. For a dialog with a form, set `closeOnOutsideClick` to `false`, so a stray click does not lose the input.
- Don't: Open a dialog on page load or on a timer. It takes focus away from what the user was doing.

## Related

- `Drawer`: the same parts on the side, for work beside the page.
- `Popover`: a small panel on one element, with no blocking.
- `Toast`: a short confirmation after the action.
- [Confirmation dialogs](/patterns/confirmation-dialogs): how to word and build a confirmation.
