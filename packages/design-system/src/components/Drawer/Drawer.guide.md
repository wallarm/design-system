---
examples: [WithFooter, WithDescription, Sizes, Resizable, Scrollable, NonModal, WithNested, WithNestedDialog, WithTabs]
---

## About

Drawer is a panel that slides in from the right for work the user does beside the page: the details of a table row, a quick edit, a form with several sections. For a short decision that has to be settled first, `Dialog` is the sibling: the same parts, centered.

It is built from the same parts: a header, a body that scrolls, a footer. By default it dims and blocks the page. With `modal={false}` and `overlay={false}` the page behind stays usable, which a dialog cannot do.

| Option | What it gives |
| --- | --- |
| `width` | The width in pixels or percent. The house widths are 640, 960 and 1130 |
| `minWidth`, `maxWidth` | The limits for the width and for resizing, 400 to 1130 by default |
| `modal`, `overlay` | Set both to `false` for a panel the user works beside |
| `closeOnEscape`, `closeOnOutsideClick` | Set to `false` while the panel holds unsaved work, or to keep a non-modal drawer open when the page is clicked |

## Anatomy

| Element | Description |
| --- | --- |
| `DrawerTrigger` | Optional. Wraps your own `Button`, which opens the drawer. |
| `DrawerContent` | Required. The panel, with its backdrop. |
| `DrawerHeader` | Required. Holds the title and adds the close button on its own. |
| `DrawerTitle` | Required. The name of the panel, read out when it opens. |
| `DrawerDescription` | Optional. A line under the title. |
| `DrawerBody` | Optional. The content. It scrolls between the header and the footer. |
| `DrawerFooter` + `DrawerFooterControls` | Optional. The committing pair on the right, a secondary control on the left. |
| `DrawerResizeHandle` | Optional. A handle on the left edge to drag the width. |

## Best practices

- Do: Use for the details of one object, a preview or an edit that keeps the page in view.
- Do: Run it non-modal when the user moves between the page and the panel, for example from row to row in a `Table`. Add `closeOnOutsideClick={false}`, or the first click on the page closes it.
- Do: Keep one primary action in the footer. It stays in place while the body scrolls.
- Don't: Use for a confirmation or a one-field task. Use `Dialog` instead.
- Don't: Use for a few controls tied to one element. Use `Popover` instead.
- Don't: Open a drawer from a drawer as a routine. One on top is the limit: a longer flow belongs on a page.

## Content

- The title names the object or the task: "Rule details", "Edit trigger".
- Footer buttons name the action: "Save changes", not "OK".

## Accessibility

Drawer is a dialog for the keyboard and for screen readers. A modal drawer holds focus inside; a non-modal one lets it move to the page.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the drawer |
| [[Tab]] or [[Shift]] [[Tab]] | Moves between controls. In a modal drawer focus stays inside the panel |
| [[Esc]] | Closes the drawer |

### Focus

- Opening moves focus to the first control in the panel. With no control in the header, that is the close button.
- A modal drawer keeps focus inside and stops the page from scrolling.
- Closing returns focus to the element that opened it, unless a non-modal drawer was closed by a click on the page.

### Screen readers

- The panel is announced as a dialog, named by `DrawerTitle` and described by `DrawerDescription`.
- The trigger says that it opens a dialog and whether it is open.

### Your part

- Do: Always include a `DrawerTitle`. Without it the panel has no name.
- Do: Choose a `width` that fits the content without resizing. The resize handle works with a mouse only.
- Do: Turn off `closeOnOutsideClick` while a form in the panel has unsaved changes.
- Don't: Open a modal drawer on page load. It takes focus away from what the user was doing.

## Related

- `Dialog`: the same parts, centered, for a decision that blocks.
- `Popover`: a small panel on one element.
- [Detail drawer](/patterns/detail-drawer): the details of an object beside its list.
- [Complex drawer](/patterns/complex-drawer): a wide drawer with a summary, tabs and charts.
