# Button press feedback

Ordinary enabled buttons scale to `.97` while pressed. Scale, text/background/border
colour, shadow and opacity share an explicit transition list, `duration-press`
(100ms) and `ease-out`. Using one duration keeps the visual response synchronized;
the existing hover overlay receives the same duration. No resting dimensions,
colours, shadows or DOM layers change.

The following controls keep their original geometry:

- `fullWidth` buttons, so a press near the edge remains inside the hit target.
- Loading and disabled buttons, including disabled polymorphic targets.
- Buttons inside `SplitButton`, so independently pressed halves cannot open a seam.
- Tabs triggers, `TabsButton`, and `SegmentedControlButton`; their colour transitions
  retain the hover duration (150ms).
- All press surfaces under reduced motion; colour/shadow feedback remains enabled.

Pagination items, chat suggestions and interactive Avatar roots use the same `.97`
press response. Avatar limits scale to native buttons, links with `href`, and
`role="button"` roots, excluding native and ARIA-disabled states. Table header icon
buttons use `.90`. Static Avatar roots do not scale.

## Hit target tradeoff

Scaling the interactive host reduces its hit area. Each edge moves inward by
`width × (1 − scale) / 2`: a 32px icon button loses **0.48px per side** and a 100px
button loses **1.5px per side** at `.97`. The same formula applies vertically. A
16px Table header icon button at `.90` loses **0.8px per side**. A press very near
the original edge can therefore lose its click, including document-level analytics
capture. This limitation remains for ordinary buttons; full-width buttons do not
scale.

An unscaled interactive host with a scaled inner visual surface would preserve the
hit target. It would also require moving background, border, shadow and text onto
that surface. ButtonBase currently supports direct text, icons, `asChild`, refs and
consumer attributes on the host; its `::before` is already the hover overlay. An
inner wrapper would change direct-child styling and Slot composition. Scaling only
the existing overlay would leave the text and base surface unscaled. Neither is a
safe equivalent without a broader DOM/API design change, so this change adds no
wrapper or pointer-capture behavior.

The overlay is a descendant pseudo-element and scales with its host. Its absolute
inset, inherited radius and the host's `overflow-hidden` keep it clipped to the
same boundary. `[&::before]:duration-press` changes only its timing; unlike a
`before:` utility, it does not create an empty pseudo-element on buttons that have
no overlay (which would add a flex item and change spacing).

## LineChart confirm button

The zoom confirmation surface remains unchanged. Replacing it with `Button` is
not a drop-in change: its existing `w-full` is not ButtonBase's flex-growing
`fullWidth` layout, its focus ring is inset and narrower, and ButtonBase imposes
padding, nowrap, SVG sizing and overflow rules on consumer-provided children.
Preserving those contracts needs a separate visual review. It must remain
unscaled while full-width.

## Validation limits

Unit tests pin the transition classes, disabled/loading/full-width exclusions,
SplitButton ancestor override, Tabs and SegmentedControl exclusions, polymorphic
target/ref forwarding, and independent surfaces. A Tailwind compilation test
checks the scale selectors, reduced-motion rules and existing overlay's clipping
and pointer behavior, and ensures the duration override does not create content.
These tests do not measure browser hit testing, popup positioning or screenshot
pixels. Browser E2E and baseline generation are left to CI.
