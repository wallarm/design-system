---
examples: [Sizes, WithSelectInput, Multiple, WithTags, Grouped, WithIcons, WithSearch, WithFooter, Disabled]
---

## About

Select holds one value, or several, picked from a list that opens under its trigger. It suits lists too long to show in full: about six options and up. The list holds values, not commands; a menu of actions is a `DropdownMenu`.

The options come from a collection passed to the root. The trigger and the list are separate parts, so the same list opens from a button in a toolbar or from a field in a form.

| Option | What it gives |
| --- | --- |
| `collection` | The options, made with `createListCollection` |
| `SelectButton` | A button trigger, for toolbars and filters |
| `SelectInput` | A field-shaped trigger, for forms. With `multiple` it shows the picks as removable tags |
| `multiple` | Several picks. The list stays open while picking |
| `invalid`, `disabled`, `loading` | States, set on the root |

## Anatomy

| Element | Description |
| --- | --- |
| `SelectButton` or `SelectInput` | Required. The trigger. It shows the picked value or a placeholder. |
| `SelectPositioner` | Required. The floating panel. |
| `SelectContent` | Required. The scrolling list. Shows "No results" when empty. |
| `SelectOption` | Required. One row, with `SelectOptionText` and `SelectOptionIndicator`. |
| `SelectGroup`, `SelectGroupLabel`, `SelectSeparator` | Optional. Named sections and dividers. |
| `SelectHeader`, `SelectSearchInput` | Optional. A search field pinned above the list. |
| `SelectFooter` | Optional. An area pinned under the list. |

## Best practices

- Do: Use to pick a value from a list of about six options or more.
- Do: Use `SelectInput` in a form and `SelectButton` in a toolbar or a filter row.
- Do: Add search once the list is longer than a glance, about ten options.
- Do: Keep an unavailable option, disabled, only to show it exists (a paid feature). Otherwise remove it.
- Don't: Use for five options or fewer. Use `Radio` instead, `Checkbox` for several picks, or `SegmentedControl` for a view switch.
- Don't: Put commands such as Edit or Delete in the list. Use `DropdownMenu` instead.
- Don't: Use for a value that is not in the list. Use `Input` instead.
- Don't: Build query filters from several selects. Use `FilterInput` instead.

## Content

- Options are sentence case, short, and parallel.
- Order options the way users expect: most used first, by number, or by alphabet.
- A second line of detail goes to `SelectOptionDescription`, a count to `SelectOptionHint`.

### The placeholder says what to pick

The default "Choose..." fits nowhere in particular.

```dodont
do: SpecificPlaceholder | The empty trigger names the thing to pick.
dont: GenericPlaceholder | "Choose..." leaves the user to work out what the field is for.
```

## Accessibility

Select follows the combobox with listbox pattern and is fully usable from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the list |
| [[↓]] [[↑]] on the trigger | Open the list at the first or the last option |
| [[↓]] [[↑]] in the list | Move between options |
| [[Home]] [[End]] | Go to the first or the last option |
| [[Enter]] or [[Space]] | Picks the option in focus |
| Letters | Jump to the option that starts with them |
| [[Esc]] | Closes the list |

### Focus

- Closing the list returns focus to the trigger.
- After a single pick the list closes. With `multiple` it stays open.
- A disabled option is dimmed and cannot be picked. A disabled select does not open.
- With `loading`, `SelectButton` shows a spinner and cannot be pressed.

### Screen readers

- The trigger is a combobox that says if the list is open. The list is a listbox and each row an option with its picked state.
- Inside a `Field`, the trigger takes its name from `FieldLabel`.
- In a `SelectInput` with `multiple`, each tag has a button named "Remove tag".

### Your part

- Do: Wrap the select in a `Field` with a `FieldLabel`. The placeholder is not a label.
- Do: Show an error with `invalid` on the select and a `FieldError` under it.
- Don't: Leave a `SelectButton` that is still fetching its options looking ready. Set `loading`.

## Related

- `DropdownMenu`: a list of commands.
- `Radio`: one choice from a short set, always visible.
- `FilterInput`: a query built from several conditions.
- `Field`: the label, description and error around the select.
