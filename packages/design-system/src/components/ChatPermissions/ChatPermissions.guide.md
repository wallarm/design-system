---
examples: [AllOn, SomeOff]
---

## About

ChatPermissions is the settings button in the chat composer. It opens a small list of the tools Wally may run without asking first in this conversation. Each tool is a row with a switch.

A switch takes effect the moment it is flipped. There is no Save, and the list stays open, so several tools can be changed in one go. The app owns the list, its order and what each switch does.

| Option | What it gives |
| --- | --- |
| `open`, `onOpenChange` | Control of the list from outside. It opens on click by default |
| `label` on the content | The heading of the list, "Always allowed in this conversation" by default. `null` hides it |
| `title`, `description` on a row | The tool's name and one line about what it does |
| `checked`, `onCheckedChange` on a row | The state of the switch. The handler also gets the row's `name` |
| children of the trigger | Your own icon in place of the default one |

## Anatomy

| Element | Description |
| --- | --- |
| `ChatPermissions` | Required. The root. It draws nothing itself. |
| `ChatPermissionsTrigger` | Required. A small ghost icon button with a tooltip. |
| `ChatPermissionsContent` | Required. The list that opens above the button, 320px wide, with a heading. |
| `ChatPermissionsItem` | Required. One tool: its name, a description and a switch. |
| `Separator` | Optional. Divides the allowed tools from the others. |

## Best practices

- Do: Use inside `ChatInput`, between the text box and the send button.
- Do: Apply every flip at once. The user expects a switch to work without a Save.
- Do: List the allowed tools first, then a `Separator`, then the rest.
- Do: Give every row a `description`. A tool name alone rarely says what will run.
- Do: Use one handler for the whole list: it receives the `name` of the row that changed.
- Don't: Use to ask about one action that is waiting right now. Use `ApprovalCard` instead.
- Don't: Use for settings that are not tool permissions. Use `Popover` with a `Switch` instead.
- Don't: Use for a list of actions. Use `DropdownMenu` instead.

## Content

- The title is the tool's name as the product shows it elsewhere.
- The description says what the tool does in a few words: "Search detected attacks and incidents". It is cut to one line.
- The heading says what switching on means, including the reach: "Always allowed in this conversation".

## Accessibility

ChatPermissions is a button that opens a dialog of switches. All of it works from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the button | Opens the list |
| [[Tab]] | Moves to the next switch |
| [[Shift]] [[Tab]] | Moves back |
| [[Space]] | Flips the switch in focus |
| [[Esc]] | Closes the list and returns focus to the button |

### Focus

- Opening the list moves focus to the first switch. Closing it returns focus to the button.
- A click outside the list closes it.
- The tooltip on the button is turned off while the list is open.

### Screen readers

- The button is named "Permission settings", and the tooltip shows the same words.
- The list is a dialog named by its heading.
- Each row is read as a checkbox named by the tool's title, checked or not checked.

### Your part

- Do: Pass `aria-label` to the trigger when the product is translated. The tooltip follows it.
- Do: Pass `aria-label` to the content when you hide the heading.
- Do: Keep titles unique, so two switches never sound the same.
- Don't: Rely on the order alone to show what is allowed. The switch carries the state.

## Related

- `ChatInput`: the composer the button sits in.
- `ApprovalCard`: the question asked when a tool is not allowed yet.
- `Switch`: the control in each row.
- `Popover`: the layer the list is built on.
