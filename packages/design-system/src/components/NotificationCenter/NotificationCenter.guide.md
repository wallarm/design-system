---
examples: [ReadTab, Empty, Loading, ErrorState, ManyItems, InTopHeader, Controlled]
---

## About

NotificationCenter is the inbox behind the bell in the top header. The bell shows how many notifications are unread, and a click opens a panel with the list.

It only lays things out. Your app loads the notifications, decides when one counts as read, and chooses what the body shows: a list, a skeleton or an empty state.

| Option | What it gives |
| --- | --- |
| `count` on the trigger | The unread number on the bell. `0` hides it, above 99 it shows "99+" |
| `unread` on an item | A dot beside the time, and "Unread" read out before the title |
| Tabs | "New" and "Read" lists in one panel. Optional |
| `closeOnClick` on an item title | Whether a click on the item closes the panel. On by default |

## Anatomy

| Element | Description |
| --- | --- |
| `NotificationCenterTrigger` | Required. The bell button with the unread count and a tooltip. |
| `NotificationCenterContent` | Required. The panel: 400px wide, up to 640px tall. |
| `NotificationCenterHeader`, `NotificationCenterTitle` | Required. The top row and its heading, "Notifications" by default. |
| `NotificationCenterHeaderActions`, `NotificationCenterHeaderAction` | Optional. Header buttons: "Mark all as read", settings. |
| `NotificationCenterTabs`, `NotificationCenterTabsList` | Optional. Tabs under the header, filled with the parts of `Tabs`. |
| `NotificationCenterBody` | Required. The part that scrolls. |
| `NotificationCenterList`, `NotificationCenterItem` | Required. The list and one notification in it. |
| `NotificationCenterItemTitle` | Required. The title, and the click target of the whole card. |
| `NotificationCenterItemTime`, `NotificationCenterItemDescription` | Optional. The age of the notification and a line of detail. |
| `NotificationCenterItemActions` | Optional. Buttons on a notification: "Approve", "View attacks". |
| `NotificationCenterSkeleton`, `NotificationCenterEmpty` | Optional. Loading rows, and the empty or error state. |

## Best practices

- Do: Use for events the user reads in their own time: a finished report, a new attack, a request for approval.
- Do: Keep one in the top header.
- Do: Make the whole item lead somewhere through its title, and add at most two buttons for a decision.
- Do: Show the skeleton while loading, and the empty state when there is nothing or when loading failed, then with a retry button.
- Do: Count only unread items on the bell.
- Don't: Use to confirm what the user just did. Use `Toast` instead.
- Don't: Use for a state that everyone must see now. Use `Banner` instead.
- Don't: Use as a general menu or panel in the header. Use `DropdownMenu` or `Popover` instead.

## Content

- The title says what happened in one line: "Node wallarm-node-3 is offline".
- The description adds the detail, in one or two sentences.
- An action is a verb: "Approve", "View attacks".

## Accessibility

NotificationCenter is a popover with a list of buttons inside, and all of it works from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the bell | Opens the panel |
| [[Tab]] | Moves through the header actions, the tabs, the notifications and their buttons |
| [[←]] [[→]] | Switch between the tabs |
| [[Enter]] on a notification | Opens it and closes the panel |
| [[Esc]] | Closes the panel and returns focus to the bell |

### Focus

- Opening moves focus into the panel. Closing returns it to the bell.
- A notification in focus draws a ring around the whole card.

### Screen readers

- The bell is named "Notifications", and with unread items "Notifications, 5 unread".
- The panel is named by its title.
- An unread notification starts with "Unread," before its title. The dot is hidden.

### Your part

- Do: Pass the real unread number to `count`. The bell announces it.
- Do: Give an icon-only header action an `aria-label`: "Notification settings".
- Do: Use a link through `asChild` on the title when the notification opens a page.
- Don't: Draw your own unread mark. `unread` on the item adds the dot and the spoken word.

## Related

- `Toast`: instant feedback on the user's own action.
- `Banner`: a state of the whole account, shown to everyone.
- `Popover`: the floating panel under it, for other content.
- `EmptyState`: the parts of the empty and the error state.
