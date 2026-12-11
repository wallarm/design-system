---
examples: [AllColors, WithDescription, WithInlineLink, WithActions, Closable, CustomIcon, LongText]
---

## About

Banner is a full-width strip at the very top of the app, above the header. It carries a message for the whole account or the whole system: a subscription that ran out, a quota that was passed, planned maintenance. It stays until the cause is gone or the user closes it.

The test against `Alert`: would the message still matter on another page? If yes, it is a Banner. If it belongs to one view, it is an `Alert`.

| Option | Values |
| --- | --- |
| Variant | `primary` (dark, default), `secondary` (light neutral), `info`, `warning`, `destructive` |
| Icon | shown for `info`, `warning` and `destructive`; `icon` on `BannerIcon` sets your own |
| Text | a title on one line, an optional description |
| Action | one link beside the title, or small buttons on the right |
| Close | an optional close button |

## Anatomy

| Element | Description |
| --- | --- |
| `BannerIcon` | Optional. The leading icon. It renders nothing on `primary` and `secondary` unless you pass `icon`. |
| `BannerContent` | Required. Holds the title and the description. |
| `BannerTitle` | Required. The message. `action` puts a `BannerLink` beside it, `lineClamp={2}` lets it take two lines. |
| `BannerDescription` | Optional. One quieter line under the title. |
| `BannerLink` | Optional. An inline link that adapts to the variant. |
| `BannerControls` | Optional. The right side: small buttons and `BannerClose`. |
| `BannerClose` | Optional. A close button. Hiding the banner is up to you, in its `onClick`. |

## Best practices

- Do: Use for a state of the account or the system that matters on every page.
- Do: Show one banner at a time, above the header, edge to edge. Of two states, the more serious wins.
- Do: Pick the variant by how serious it is: `destructive` when something is broken or lost, `warning` when it soon will be, `info` or `primary` for news.
- Do: Offer one way to act: a `BannerLink` beside the title or buttons in `BannerControls`.
- Do: Add `BannerClose` only to news. A banner about something broken stays until the cause is gone.
- Don't: Use for a message about one page, section or form. Use `Alert` instead.
- Don't: Use to say an action worked. Use `Toast` instead: there is no success variant.
- Don't: Use for a decision that must be made now. Use `Dialog` instead.
- Don't: Use for product news that each user reads once. Use `NotificationCenter` instead.

### The variant matches how serious it is

Red is for what is broken now. A deadline still ahead is a warning.

```dodont
do: FittingVariant | A warning for a deadline that is still ahead.
dont: AlarmingVariant | Red for the same notice. The next real failure will look no different.
```

## Content

- One sentence that fits one line: what happened and, when it helps, by when.
- No period at the end of the title. Sentence case.
- Name the link or the button by what it does: "Renew", "Contact sales".

## Accessibility

Banner has the `status` role, so screen readers announce it politely, without interrupting.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves through the link, the buttons and the close button |
| [[Enter]] | Follows the link or runs the button in focus |
| [[Space]] | Runs the button in focus |

### Focus

- The banner takes no focus, and showing it does not move focus.
- Placed first in the page, its link and buttons come first in the [[Tab]] order.

### Screen readers

- The text is read when the banner appears. Variant and icon are not.
- The close button is announced as "close".
- A cut title shows in full in a tooltip on hover.

### Your part

- Do: Put the seriousness in the words: "Subscription expired".
- Do: Keep the title short enough to fit, or allow two lines with `lineClamp={2}`.
- Do: Render the banner before the header, so it is read and reached first.
- Don't: Rely on the banner in the dark theme unchecked. It is designed for the light theme.

## Related

- `Alert`: a message that belongs to one part of a page.
- `Toast`: a short confirmation that leaves by itself.
- `NotificationCenter`: the inbox for events that each user reads in their own time.
- [App layout](/patterns/app-layout): the header and the frame that the banner sits above.
