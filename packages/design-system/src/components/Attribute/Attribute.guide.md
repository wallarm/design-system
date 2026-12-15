---
examples: [WithDescription, WithInfo, Empty, Loading, Composition, WithActions, Horizontal, HorizontalTruncation, WithInlineEdit]
---

## About

Attribute pairs the name of one field with its value. It is how a detail page, a drawer or a card lists the facts about one object. When the same fields repeat over many objects, that is a `Table`; when the value is being typed in, that is a `Field`.

Attribute owns the label, the layout, the empty state and the loading state. The value slot takes the display component that fits the data, such as `Badge`, `Ip`, `FormatDateTime` or `Link`.

| Option | What it gives |
| --- | --- |
| `orientation='vertical'` | Label above the value (default), for grids on a page |
| `orientation='horizontal'` | Label on the left, value on the right, for narrow panels |
| `isEmpty` | An em dash in place of the value |
| `loading` | Skeletons for the label and the value |
| `width` on `AttributeLabel` | The label column in a horizontal row, 100 to 256px |

## Anatomy

| Element | Description |
| --- | --- |
| `AttributeLabel` | Required. The name of the field. |
| `AttributeValue` | Required. The slot for the value; shows an em dash when it has no children. |
| `AttributeLabelDescription` | Optional. A line under the label that is always shown. |
| `AttributeLabelInfo` | Optional. An info icon with the explanation in a tooltip. |
| `AttributeEmptyDescription` | Optional. A line under the label shown only while the attribute is empty. |
| `AttributeActions` | Optional. A menu for the value: `AttributeActionsTarget` wraps the value, `AttributeActionsContent` holds the items. |

## Best practices

- Do: Use for the facts about one object: one Attribute per fact, grouped in one or two columns.
- Do: Put a display component in the value: `FormatDateTime` for a date, `Ip` for an address, `Badge` for a status.
- Do: Set `isEmpty` for a missing value and `loading` while data is on its way. Loading wins when both are set.
- Do: Use `InlineEdit` inside `AttributeValue` for a field that is edited in place.
- Don't: Use for a list of many records. Use `Table` instead.
- Don't: Use for a form the user fills in. Use `Field` instead.
- Don't: Style a value into a button to give it actions. Use `AttributeActionsTarget` instead.
- Don't: Map a long list of values into the slot by hand. Use `OverflowList` instead: it folds the tail into "+N".

### Leave the empty value to the component

A missing value is always an em dash, so empty fields look the same on every page.

```dodont
do: EmptyDash | An em dash: the same mark for every empty field.
dont: EmptyWord | "N/A" reads as a value and looks different from every other empty field.
```

## Content

- The label is a noun in sentence case with no colon: "Request ID", "First seen".
- Keep the label short. A horizontal label is cut with an ellipsis when it runs past its column.
- An empty description says what is missing or how to fix it: "Not yet assigned".

## Accessibility

Attribute is static text. Whatever is placed in the value keeps its own keyboard and screen reader behavior.

### Focus

- The label and the value never take focus.
- `AttributeActionsTarget` draws a 3px ring when it is focused, but it is not in the tab order unless you give it `tabIndex={0}`. Once focused, [[Enter]] and [[Space]] open the menu.
- With `disableNestedInteractive` everything inside the target is inert, and the whole row opens the menu.

### Screen readers

- The label and the value are read in order as plain text. There is no programmatic tie between them.
- The empty state is an em dash character in the text. The empty description, when present, sits inside the label and is read with it.
- The info icon shows its text in a tooltip on hover only.

### Your part

- Do: Write a label that names the field on its own.
- Do: Give `AttributeActionsTarget` `tabIndex={0}` so the menu can be opened from the keyboard.
- Don't: Put the only explanation of a field in `AttributeLabelInfo`. Use `AttributeLabelDescription` instead: it is always on the page.

## Related

- `Table`: the same fields over many objects.
- `Field`: a label with a control, for values the user enters.
- `InlineEdit`: editing a value in place, inside `AttributeValue`.
- [Attributes outside tables](/patterns/attributes-outside-tables): which component shows each value, and which editor edits it.
