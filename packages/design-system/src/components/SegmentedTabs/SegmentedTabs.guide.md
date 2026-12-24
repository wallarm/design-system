---
examples: [WithNumericBadge, WithIcons, WithIndicator, WithContextAction, WithSeparator, FullWidth, Disabled, Controlled]
---

## About

SegmentedTabs is a row of pills that shows one panel at a time. It holds its panels like `Tabs` and looks like `SegmentedControl`. Use it for a few fixed views of one list (All, Active, Blocked) or as the second level under underlined `Tabs`. It is never the main tabs of a page.

The line against `SegmentedControl`: here a pill changes which content is shown; there it changes only how the same content looks, and you render the result yourself.

| Option | What it gives |
| --- | --- |
| `value`, `onChange` | The open pill held by the app |
| `fullWidth` | Pills stretched across the container |
| `indicator` on a pill | A small brand dot on its corner, shown while the pill is selected |
| A `NumericBadge` in a pill | The number of items in that view |

## Anatomy

| Element | Description |
| --- | --- |
| `SegmentedTabsList` | Required. The pill container with the sliding highlight. |
| `SegmentedTabsTrigger` | Required. One pill. Its `value` pairs it with a panel. |
| `SegmentedTabsContent` | Required. The panel shown while the pill with the same `value` is open. |
| `SegmentedTabsTriggerButton` | Optional. A three-dot button inside a pill, shown on hover, that opens a `DropdownMenu` for that view. |
| `SegmentedTabsButton` | Optional. A button in the row that is not a pill, such as a "More" menu. |
| `SegmentedTabsSeparator` | Optional. A divider before that button. |

## Best practices

- Do: Use for a short, fixed set of views of one list, where one view is open at a time.
- Do: Use as the second level under `Tabs`. Two levels are the limit.
- Do: Show the count of each view in a `NumericBadge` when it helps the user choose.
- Do: Keep to five pills at most. The row does not scroll, so the rest go behind a "More" button.
- Don't: Use for the main sections of a page. Use `Tabs` instead.
- Don't: Use to switch how the same content looks, such as table and cards. Use `SegmentedControl` instead.
- Don't: Use for filters that combine or for a long, growing list of views. Use `Select` or `FilterInput` instead.
- Don't: Use for sections that can be open together. Use `Accordion` instead.

### Keep the row short

The pills never scroll or wrap, so a long row breaks out of its container.

```dodont
do: ShortRow | Three views and a "More" button: the row fits and every pill is readable.
dont: LongRow | Seven pills run past the edge of their container.
```

## Content

- One or two words, sentence case: "All attacks", "Blocked".
- Name the view by what it holds, not by an action.
- Give every pill the same form: text in all, or an icon with text in all.

## Accessibility

SegmentedTabs follows the standard tab pattern, on the same base as `Tabs`: a tab list, tabs and panels tied to each other.

The highlight slides between pills, the optional dot fades when its visibility changes, and newly shown panels fade in without an exit animation. Panels also fade in when kept mounted with `unmountOnExit={false}` and shown again. Reduced motion makes these changes immediate.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the selected pill, then into the open panel |
| [[←]] [[→]] | Move to the previous or the next pill and open it, wrapping at the ends |
| [[Home]] [[End]] | Go to the first or the last pill and open it |
| [[Enter]] or [[Space]] | Opens the pill in focus |

### Focus

- Keyboard focus draws a 3px ring around the pill.
- A disabled pill is skipped by [[Tab]] and by the arrows.
- The three-dot button inside a pill is not in the tab order.

### Screen readers

- The row is a tab list, each pill a tab with its selected state, each panel a tab panel named by its pill.
- The label of the pill is its accessible name. The `indicator` dot is hidden from screen readers.

### Your part

- Do: Give an icon-only pill an `aria-label`.
- Do: Offer the actions of the three-dot menu somewhere else too. The button appears on hover and cannot be reached from the keyboard.
- Don't: Rely on the `indicator` dot alone to mark a saved view. Say it in the label as well.

## Related

- `Tabs`: the underlined tabs for the main sections of a page.
- `SegmentedControl`: the same look, with no panel of its own.
- `FilterInput`: for filters that combine.
- [Filtering](/patterns/filtering): which filter control fits which list.
