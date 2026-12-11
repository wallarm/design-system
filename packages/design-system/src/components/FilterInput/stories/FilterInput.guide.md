---
examples: [WithFieldGroups, WithPresetValue, WithMultiConditionPreset, ErrorWithValue, WithDisabledChips, NestedValueSubmenu, PairedField, WithKeyboardHint]
---

## About

FilterInput is a query builder for a data-heavy list: attacks, sessions, events. The user picks a field, an operator and a value, and each finished condition becomes a chip. Chips join with AND or OR and can be edited in place.

You describe the fields and the component does the rest: the menus, the chips and the connectors are built in. The result is not a string but a tree of conditions, handed to `onChange`. This page covers the main cases; [Filtering](/patterns/filtering) shows it beside the lighter filters.

| Option | What it gives |
| --- | --- |
| `fields` | The attributes to filter by. A field's `type` decides its operators; `values` or `options` feed the value menu |
| `fieldGroups` | Captions in the field menu, for a long list of fields |
| `value`, `onChange` | The query as a tree of conditions and groups, or `null` when empty |
| `error`, `externalErrors` | The whole input in red, or only the chips of fields the server refused |
| `disabled` on a condition | A locked chip that cannot be edited or removed |

## Best practices

- Do: Use above a table or a list with many attributes, when the query needs AND and OR, ranges, "is set" or "contains".
- Do: Describe every field once, in `fields`. The type picks the operators and their wording, so do not relabel them.
- Do: Set `strictValues: false` on a field where any typed value is allowed.
- Do: Pair `externalErrors` with an `Alert` that carries the server's message. The red chip shows where, the alert says why.
- Don't: Use for three or four attributes picked by equality. Use a row of `FilterDropdown` instead.
- Don't: Use to find a name or an ID by text. Use `SearchInput` instead.
- Don't: Use as a form field with a label. Use `Select` or `Input` in a `Field` instead: FilterInput does not read `Field`.
- Don't: Name a field `status_code` unless it is an HTTP status. That name is reserved and gets its own suggestions and checks.

## Content

- A field `label` is the attribute as the user knows it: "Attack type", not `attack_type`.
- Give a field a `description` when its name needs explaining. It shows in the field menu and as a tooltip on the chip.
- The placeholder says what is filtered: "Filter attacks...".

## Accessibility

FilterInput can be built and cleared from the keyboard. Editing a chip that is already set is done with a pointer.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the input |
| [[↓]] | Opens the next menu, or moves into the open one |
| [[↑]] [[↓]] | Move between the rows of a menu |
| [[Enter]] | Picks the row in focus, or commits what was typed |
| [[Esc]] | Closes the menu |
| [[Backspace]] in an empty input | Steps back in the condition being built, then removes the previous chip |
| [[Ctrl]] [[A]] or [[Cmd]] [[A]] | Selects the whole query. Copy takes it as text, paste reads it back, [[Delete]] clears it |

### Focus

- Focus stays in the text input while the menus are open.
- [[Backspace]] does not remove a locked chip.

### Screen readers

- The input is announced as a combobox, named by the placeholder, and reports when a menu is open and when the query has an error.
- A chip's parts are named "Edit filter" plus the part; its ✕ is "Remove filter". The button that empties the input is "Clear all filters".

### Your part

- Do: Keep a meaningful `placeholder`. It is the only name the input has.
- Do: Say what went wrong in text next to the input when you set `error` or `externalErrors`. Red alone says nothing.
- Do: Turn on `showKeyboardHint` where filtering is new to the users.
- Don't: Expect a wrapping `Field` to label it. Put a visible heading or the list title next to it.

## Related

- `FilterDropdown`: one attribute, one or several values, no operators.
- `FilterCascade`: one attribute whose values form a tree.
- `SearchInput`: a text match on a name or an ID.
- [Filtering](/patterns/filtering): the full set of filter controls and how to choose.
