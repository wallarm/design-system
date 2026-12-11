---
examples: [ScopeFilter, Picked, ParentPicked, LoadError, Disabled]
---

## About

FilterCascade is a filter over a hierarchy: organization, deployment, application, or region and zone. It uses the same 36px trigger as `FilterDropdown`, but each level opens as its own panel beside the option that opened it, and an item at any depth can be picked.

The trigger shows the name and the picked path, level by level with a › between them. A long path is cut on the trigger, and a tooltip shows it whole. Items are your own objects: the collection is told how to read their value, label and children.

| Option | What it gives |
| --- | --- |
| `label`, `collection` | The name of the attribute, and the tree of items from `createFilterCascadeCollection` |
| `loadChildren` | A level that loads the first time it is opened, with a Retry if it fails |
| `parentLabel` | An option on top of each next level that picks its parent: "Deployment level" |
| `searchIn`, `searchThreshold` | A search across every level or the top one, shown from 8 top-level options |

## Anatomy

| Element | Description |
| --- | --- |
| `FilterCascadeTrigger` | Required. The 36px trigger with the picked path and a ✕ to clear it. |
| `FilterCascadeContent` | Required. The menu. With no children it renders every level by itself. |
| `FilterCascadeSearch` | Optional. A search field on top of the first panel. |
| `FilterCascadeLevels` | Optional. Lets you lay out the rows of a level yourself. |
| `FilterCascadeItems`, `FilterCascadeParentItem`, `FilterCascadeGroupLabel` | Optional. Inside a level: its options, the option that picks its parent, a caption. |
| `FilterCascadeSection` with `FilterCascadeCheckboxItem` | Optional. A toggle under the first panel that is not part of the path. |

## Best practices

- Do: Use to narrow a list by a value that sits in a tree, when the user may stop at any level.
- Do: Pass `parentLabel` when a branch itself can be picked. A branch row then only opens its level, and the choice is explicit.
- Do: Keep it to two or three levels. Each one adds a 320px panel.
- Don't: Use for flat values. Use `FilterDropdown` instead.
- Don't: Use in a form to enter a value. Use `Select` instead.
- Don't: Build the tree from nested `DropdownMenu` items. They do not show a picked path.

## Content

- `label` is the attribute as a singular noun: "Scope", "Region".
- `parentLabel` names the level: "Deployment level".
- A search result shows where the match sits as a second line, so keep item names short.

## Accessibility

FilterCascade works from the keyboard: the arrows walk down and across the levels.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the menu |
| [[↓]] [[↑]] | Move between the options of a level; on the trigger, open the menu |
| [[→]] | Goes into the level of the option in focus |
| [[←]] | Goes back to the previous level; on the first level, closes the menu |
| [[Enter]] or [[Space]] | Picks the option in focus |
| [[↓]] in the search field | Moves to the first option |
| [[Backspace]] or [[Delete]] on the trigger | Clears the picked path |

### Focus

- When the menu has a search field, opening it puts the caret there.
- Clearing with the ✕ returns focus to the trigger.
- A toggle row in a section is a button of its own: [[Enter]] and [[Space]] switch it, and the menu stays open.

### Screen readers

- The trigger is named by `label` and the whole path: "Scope, production › checkout".
- The ✕ is a separate button named "Clear" plus the label. The search field is named "Search" plus the label.
- A toggle row is announced as a checkbox menu item with its checked state.

### Your part

- Do: Always pass `label`. It names the trigger, the clear button and the search.
- Don't: Tell levels apart by the color of a dot alone. Add a caption with `FilterCascadeGroupLabel`.

## Related

- `FilterDropdown`: the same trigger for flat values.
- `FilterInput`: many attributes, operators, AND and OR.
- [Filtering](/patterns/filtering): which filter control fits which need.
