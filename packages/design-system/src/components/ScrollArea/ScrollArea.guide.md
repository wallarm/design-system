---
examples: [Vertical, Horizontal, Virtualized]
---

## About

ScrollArea is a scrolling box with the system's own thin scrollbar in place of the browser's. The bar lies over the content, takes no width and shows only when there is something to scroll. Use it where a native scrollbar would look heavy: a panel, a menu, a list inside a card.

It scrolls only inside a parent with a set height or width. With nothing to overflow, the content simply grows.

| Option | What it gives |
| --- | --- |
| `ScrollAreaScrollbar` | A vertical bar. Add one for each direction that scrolls |
| `orientation='horizontal'` | A bar along the bottom edge |
| `ScrollAreaCorner` | Fills the square where two bars meet |
| `ref` on the viewport | The scrolling element, for a virtualized list |

## Anatomy

| Element | Description |
| --- | --- |
| `ScrollAreaViewport` | Required. The element that scrolls. |
| `ScrollAreaContent` | Required. Wraps what you put inside. |
| `ScrollAreaScrollbar` | Required. One bar with its thumb, vertical by default. |
| `ScrollAreaCorner` | Optional. Needed only with two bars. |

## Best practices

- Do: Use for a region that scrolls inside the page: a side panel, a long list in a card, a pane of `Resizable`.
- Do: Give the parent a height, or a width for horizontal scroll, and hide its overflow.
- Do: Add a bar only for the direction that really scrolls.
- Do: Show that there is more: let the box end mid-row or put `className='scroll-fade'` on `ScrollAreaViewport`. The bar itself appears only on hover.
- Do: Pass the viewport's `ref` to the virtualizer for a long list, so only the visible rows are rendered.
- Don't: Wrap the whole page in it. The page scrolls natively, or through `Page`.
- Don't: Put it inside `Select`, `DropdownMenu` or the body of a `Drawer`. They scroll their own content.
- Don't: Nest two areas that scroll the same way. The wheel gets stuck in the inner one.

## Accessibility

ScrollArea scrolls natively, so the wheel, touch and the keyboard behave as in any scrolling box. The bars are for the pointer only.

### Screen readers

- The viewport and the bars carry no role. A screen reader reads the content as if the box were not there.
- The thumb appears on hover. Nothing else tells a sighted user that the box scrolls.

### Your part

- Do: Make sure keyboard focus can get inside: a focusable row or control in the content, or `tabIndex={0}` on `ScrollAreaViewport`.
- Do: Give a scrolling region that stands on its own a `role='region'` and an `aria-label` on the viewport.
- Don't: Hide content that has no other way to be reached behind a horizontal scroll.

## Related

- `Resizable`: panes that each scroll on their own.
- `Page`: scrolling of the page content.
- `OverflowList`: a row that folds its extra items instead of scrolling.

For a horizontal row with paging buttons, use `Scroller`. `TabsList` already uses it.
