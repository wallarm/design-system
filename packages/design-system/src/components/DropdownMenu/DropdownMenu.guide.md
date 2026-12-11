---
examples: [WithIcons, WithDescriptions, WithCheckboxItems, WithRadioGroup, WithFooter, Context]
---

## About

DropdownMenu is a list of actions that opens from a trigger: the menu behind a button, the "more" menu of a table row, a right-click menu. Its items run commands. For picking a value that a form keeps, use `Select`.

The trigger is your own `Button`. The menu places itself, scrolls when it is long and closes after a pick. A submenu is a second `DropdownMenu` opened by a `DropdownMenuTriggerItem`.

| Option | What it gives |
| --- | --- |
| `DropdownMenuItem` | An action. `variant` is `default`, `brand` for one key item, or `destructive` |
| `DropdownMenuCheckboxItem` | A setting that is on or off. The menu stays open |
| `DropdownMenuRadioGroup` | One choice out of a few, applied at once |
| `DropdownMenuContextTrigger` | Opens the menu on right-click over an area |
| `DropdownMenuInput` | A search field pinned to the top of a long menu |

## Anatomy

| Element | Description |
| --- | --- |
| `DropdownMenuTrigger` | Required. Wraps your own `Button` with `asChild`. A right-click menu uses `DropdownMenuContextTrigger` instead. |
| `DropdownMenuContent` | Required. The floating panel that holds the items. |
| `DropdownMenuItem` | Required. One action. It runs `onSelect`. |
| `DropdownMenuItemIcon`, `DropdownMenuItemContent` | Optional. A leading icon, and a wrapper for an item with a text and a description. |
| `DropdownMenuShortcut` | Optional. A slot at the end of an item for a `Kbd` hint. |
| `DropdownMenuLabel`, `DropdownMenuGroup`, `DropdownMenuSeparator` | Optional. A heading, a group and a divider. |
| `DropdownMenuFooter` | Optional. A strip pinned to the bottom, for key hints. |

## Best practices

- Do: Use for the secondary actions of a page, a card or a table row.
- Do: Keep the main action outside the menu, as a visible `Button`.
- Do: Give a destructive item `variant='destructive'` and put it last, after a separator.
- Do: Group a long menu with labels and separators. Past about ten items, add `DropdownMenuInput`.
- Don't: Use for picking a value in a form. Use `Select` instead.
- Don't: Use for a form, filters or other free content. Use `Popover` instead.
- Don't: Use for one main action with a few variants of it. Use `SplitButton` instead.
- Don't: Use for one or two actions. Show them as `Button`s instead.

### Keep the main action visible

The menu holds what is used less often. The action most people came for stays a button.

```dodont
do: MainActionVisible | The main action is a button. The menu holds the rest.
dont: MainActionHidden | Everything sits behind one menu, so the main action costs two clicks.
```

## Content

- An item is a verb or a verb and an object, in sentence case: "Edit", "Duplicate rule".
- A description under an item is one short line.
- Name the trigger by what the menu holds ("Actions", "Export"). An icon-only trigger gets an `aria-label`.

## Accessibility

DropdownMenu is fully usable from the keyboard and is announced as a menu.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the menu |
| [[↓]] or [[↑]] on the trigger | Opens the menu |
| [[↓]] [[↑]] | Move between items |
| [[Home]] [[End]] | Go to the first or the last item |
| [[Enter]] or [[Space]] | Runs the item in focus |
| [[→]] | Opens a submenu |
| [[←]] | Closes a submenu |
| [[Esc]] | Closes the menu |
| A letter | Jumps to the next item that starts with it |

### Focus

- Opening moves focus into the menu, or into the search field when there is one. Closing returns it to the trigger.

### Screen readers

- The trigger tells that it opens a menu and whether the menu is open.
- Checkbox and radio items say whether they are checked.
- The menu takes its name from the trigger.

### Your part

- Do: Give an icon-only trigger an `aria-label`: "More actions", "Row actions".
- Do: Offer the actions of a right-click menu somewhere else too.
- Don't: Mark a destructive item by color alone. The label says what is deleted.
- Don't: Use `onClick` on an item. `onSelect` also fires from the keyboard.

## Related

- `Select`: picking a value that a form keeps.
- `SplitButton`: one main action with a menu of its variants.
- `Popover`: a floating panel with free content.
- `Kbd`: a shortcut hint at the end of an item.
