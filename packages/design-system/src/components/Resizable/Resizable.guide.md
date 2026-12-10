---
examples: [Horizontal, Vertical, ThreePanels, Nested, Collapsible, WithConstraints, WithTooltip]
---

## About

Resizable splits an area into panels with a handle between each pair. The user drags a handle to give one side more room: a list next to a detail view, an editor over its output.

A group lays its panels in a row or a column. Each panel has a starting size and, when needed, limits. Groups nest: a panel can hold another group in the other direction.

| Option | What it gives |
| --- | --- |
| `orientation` | `horizontal` for panels side by side (default), `vertical` for stacked |
| `defaultSize` | The starting size of a panel, for example `'30%'` |
| `minSize`, `maxSize` | How far a panel can be dragged |
| `collapsible` | A panel that snaps shut when dragged past its minimum |
| `disabled` | A handle, a panel or a whole group that cannot be resized |

## Anatomy

| Element | Description |
| --- | --- |
| `ResizablePanelGroup` | Required. The container. Sets the direction. |
| `ResizablePanel` | Required. One pane. Two or more in a group. |
| `ResizableHandle` | Required. The divider between two panels. A direct child of the group. |

## Best practices

- Do: Use when two or more areas share one space and the right split depends on the user's task.
- Do: Give every panel a `minSize`, so nothing can be dragged down to an unusable sliver. A side panel the user may want gone is `collapsible`.
- Do: Give the group a parent with a set height. It fills what it is given.
- Do: Remember the split the user chose: save it in `onLayoutChanged` and pass it back as `defaultLayout`, so it survives a reload.
- Do: Make the content of each panel reflow or scroll: wrap it in `ScrollArea`, or use `OverflowList` for a row of tags.
- Don't: Use for a fixed split. Use `Flex` instead.
- Don't: Use for a panel that slides over the page. Use `Drawer` instead: it can be resized too.
- Don't: Put more than three panels in one direction. The handles become hard to tell apart.

## Accessibility

Resizable can be operated from the keyboard: every handle is a tab stop that moves with the arrows.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to a handle |
| [[←]] [[→]] | Move a handle between side-by-side panels |
| [[↑]] [[↓]] | Move a handle between stacked panels |
| [[Home]] [[End]] | Push the handle as far as the limits allow, to either side |
| [[Enter]] | Collapses a collapsible panel, or opens it again |
| [[F6]] | Moves focus to the next handle. With [[Shift]], to the previous one |

### Focus

- A handle in focus shows a ring and the thicker brand bar it has on hover.
- The handle is a 1px line with a wider invisible area around it, so it is easy to grab.
- A double click on a handle returns its panel to the starting size.

### Screen readers

- A handle is a separator with an orientation and the current, smallest and largest size of the panel before it.
- A handle has no name of its own.

### Your part

- Do: Give each handle an `aria-label` that says what it resizes: "Resize details panel".
- Do: Offer another way to hide a collapsible panel, such as a button. Dragging is not obvious.
- Don't: Hide content the user needs in a panel that can be collapsed with no way back in view.

## Related

- `ScrollArea`: scrolling inside a panel.
- `Drawer`: a resizable panel that slides over the page.
- `Flex`: a fixed split.
- `OverflowList`: a row that folds as its panel narrows.
