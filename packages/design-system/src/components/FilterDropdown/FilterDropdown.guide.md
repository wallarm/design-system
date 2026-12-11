---
examples: [Multi, LabelForms, WithSearch, Groups, Hint, Agent, LongLabels, FilterRow, States]
---

## About

FilterDropdown is a small filter for the toolbar above a list or a table. Its 36px trigger opens a menu that narrows the list by one attribute: environment, type, owner. A pick applies at once, with no Apply button.

It looks like a `Select` but lives in toolbars, not in forms. The trigger is dashed while unset and solid once set, so applied filters are seen at a glance.

| Option | What it gives |
| --- | --- |
| Single (default) | One value. The list starts with "All …", which is also the reset |
| `multiple` | Several values with checkboxes, OR-ed. The menu stays open; a ✕ clears |
| `label`, `allLabel` | The name of the attribute, and the text of the unset trigger in single mode |
| `searchThreshold` | A search field from this many options: 8 by default |

## Anatomy

| Element | Description |
| --- | --- |
| `FilterDropdownTrigger` | Required. The 36px trigger. Its text is built from the value. |
| `FilterDropdownContent` | Required. The menu. |
| `FilterDropdownOption` | Required. One value of the filter. |
| `FilterDropdownAllOption` | Required in single mode. The "All …" row that resets the filter. |
| `FilterDropdownSearch`, `FilterDropdownEmpty` | Optional. A search field on top of a long list, and the "Nothing matches" row. |
| `FilterDropdownSelected` | Optional. In multi mode, the picked values repeated on top of a long list. |
| `FilterDropdownGroup`, `FilterDropdownGroupLabel` | Optional. Options under a caption. |

## Best practices

- Do: Use to filter a list or a table by one flat attribute.
- Do: Use single mode when the values exclude each other, and `multiple` when they combine.
- Do: Pass counts as `hint` where they help to choose.
- Do: Offer one "Reset filters" for the whole row when nothing matches.
- Don't: Use in a form to enter a value. Use `Select` instead.
- Don't: Use for values that form a tree. Use `FilterCascade` instead.
- Don't: Line up more than four of them, or expect AND, OR and ranges. Use `FilterInput` instead.
- Don't: Use for one status with counts. Use `SegmentedTabs` instead.
- Don't: Add an Apply button or set a width on the trigger.

### Name the attribute in the unset trigger

In single mode the unset trigger shows `allLabel`, so write the attribute into it.

```dodont
do: NamedAll | "All environments" says what the filter narrows before it is opened.
dont: BareAll | A bare "All" beside other filters does not say all of what.
```

## Content

- `label` is the attribute as a noun, singular: "Type", "Environment".
- `allLabel` is "All" plus the plural: "All types".
- Option labels are short names. A long one is cut on the trigger at 180px and shown in full on hover.

## Accessibility

FilterDropdown is built on `Select`, so it works from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the menu |
| [[↓]] [[↑]] | Move between options; on the trigger, open the menu |
| [[Home]] [[End]] | Go to the first or the last option |
| [[Enter]] | Picks the option in focus, or unticks it in multi mode |
| [[Esc]] | Closes the menu and returns focus to the trigger |
| [[Backspace]] or [[Delete]] on the trigger | Clears a multi filter |

### Focus

- When the menu has a search field, opening it puts the caret there. The arrows still move through the options.
- Clearing with the ✕ returns focus to the trigger.

### Screen readers

- The trigger is named by `label` and the value: "Environment, Production", or "Type, 2 selected: Lua, WASM".
- The ✕ is a separate button named "Clear" plus the label. The search field is named "Search" plus the label.

### Your part

- Do: Always pass `label`, in single mode too. It names the trigger for screen readers.
- Do: Render `FilterDropdownAllOption` in single mode. It is the reset, and keyboard navigation counts on the row being there.
- Don't: Rely on the dashed and solid border alone to show a filter is applied. Keep the value visible in the trigger.

## Related

- `Select`: the same menu for a value in a form.
- `FilterCascade`: the same trigger for values in a hierarchy.
- `FilterInput`: many attributes, operators, AND and OR.
- [Filtering](/patterns/filtering): which filter control fits which need, and the toolbar layout.
