---
examples: [Icons, IconOnly, Badge, MoreButton, FullWidth, Disabled, FormField]
---

## About

SegmentedControl is a row of two to five segments where exactly one is picked: List or Grid, Day, Week or Month. All options are visible on one line and the pick applies in place. It only reports a value. For a switcher that also owns the content under it, use `SegmentedTabs`.

The root holds the value and draws the sliding highlight. Each `SegmentedControlItem` is one segment with text, an icon, or both.

| Option | What it gives |
| --- | --- |
| `value`, `defaultValue`, `onChange` | The picked segment |
| `fullWidth` | Segments stretch and share the width equally |
| `disabled` on an item | One segment that cannot be picked |
| Content of an item | Text, an icon, a `NumericBadge` |

## Anatomy

| Element | Description |
| --- | --- |
| `SegmentedControlItem` | Required. One segment, with a unique `value`. |
| `SegmentedControlSeparator` | Optional. A thin divider, usually before the More button. |
| `SegmentedControlButton` | Optional. A plain button at the end that opens the options that did not fit. It is not a segment. |

## Best practices

- Do: Use to switch a view or a mode in place, in a toolbar or a card header.
- Do: Always start with one segment picked. The control has no empty state.
- Do: Keep labels to one or two words of the same kind.
- Do: Wrap the whole control in a `Field` when it is a value in a form.
- Don't: Use for a question in a form with long answers or descriptions. Use `Radio` instead.
- Don't: Use to move between sections of a page. Use `Tabs` instead, or `SegmentedTabs` for the same look with panels.
- Don't: Use for on and off. Use `Switch` instead.
- Don't: Use for options that can be on together. Use `ToggleButton` instead.

### Few segments, short labels

Past five segments the row stops fitting and stops reading at a glance.

```dodont
do: FewSegments | Three short segments. The whole choice is read in one look.
dont: TooManySegments | Seven segments overflow the row. A list this long is a `Select`.
```

## Content

- Sentence case, one or two words, no period.
- Name what is shown, not the action: "Grid", not "Show grid".
- Keep the segments alike: all text, all icons, or all an icon with text.
- A count goes into a `NumericBadge` in the segment, not into the label.

## Accessibility

SegmentedControl is a radio group on the inside. Every segment can be reached and picked from the keyboard.

The highlight slides to the selected segment. With reduced motion, it moves immediately.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next segment |
| [[Shift]] [[Tab]] | Moves focus to the previous segment |
| [[Enter]] or [[Space]] | Picks the segment in focus |

### Focus

- Keyboard focus draws a 3px ring around the segment.
- Each segment is its own tab stop. A disabled segment is skipped.
- The More button is a regular button and follows the segments in the tab order.

### Screen readers

- The control is exposed as a radio group. Name it with `aria-label` or wrap it in a `Field`.
- A segment is named by its text. An icon-only segment has no text, so it has no name of its own.

### Your part

- Do: Give the control an `aria-label` that says what it switches: "View", "Period".
- Do: Prefer text, or an icon with text. Icon-only segments suit only well-known pairs, such as list and grid.
- Do: Add a `Tooltip` to every icon-only segment.
- Don't: Show the picked segment by color alone in custom content. The highlight is drawn for you.

## Related

- `SegmentedTabs`: the same look, with content panels.
- `Tabs`: sections of a page.
- `Radio`: one choice in a form, with room for descriptions.
- `Select`: one choice from a long list.
