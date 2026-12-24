# Interruptible popup motion

Popover, Tooltip (including OverflowTooltip and Slider thumb tooltips), HoverCard
and NotificationCenter use `motion-popup`. Menus (including submenus and Table
column menus), Select, FilterDropdown, FilterInput and Calendar popups share the
same recipe. Their opacity and transform transitions reverse from the current
value when closed or reopened. Anchor-relative surfaces
keep `origin-(--transform-origin)`.

Calendar preserves its existing mount policy: the content stays mounted and is
hidden after the exit completes. Menus and Select unmount after the exit.

The time list uses `origin-top` and Ark Presence to remain mounted through its exit,
then unmount. Both date inputs keep its Presence owner mounted; it remains inline,
without a portal. FilterCascade also waits for the exit, but keeps its content node
mounted and hides it afterwards so Zag can position it before the next opening.
Closed content is inert during the fade. Cascade levels fade on entry, and its
trigger chevron rotates with the fast token (no rotation under reduced motion).

FilterInput marks both outgoing and incoming surfaces with `data-motion-handoff`
while moving between field, operator and value menus. That suppresses transitions
and the exit hold for the handoff; first open and final close keep popup motion.
Freeform values without a menu count as a final close. The last menu payload stays
available while closed, so clearing the chip builder does not remove its exit host.
Menu row highlights are immediate. Menu and single-select check indicators stay
mounted and transition opacity and scale from their checked state; reduced motion
retains only the fade. Multi-select checkbox outlines remain visible when unchecked.

Dialog, Drawer and their backdrops use the overlay recipes:

| Utility | Enter / exit duration tokens | Visual properties |
| --- | --- | --- |
| `motion-popup` | `popup` / `popup-exit` | Opacity, transform scale .96 → 1 |
| `motion-dialog` | `overlay` / `overlay-exit` | Opacity, transform scale .96 → 1 |
| `motion-scrim` | `overlay` / `overlay-exit` | Opacity only |
| `motion-sheet` | `sheet` / `sheet-exit` | Transform translate from the configured edge, no fade |

Table action bars, Selection bulk bars and FeedbackPulse share the sheet recipe
with `--motion-sheet-y: 8px`, `--motion-sheet-opacity: 0`, and
`--motion-sheet-enter` / `--motion-sheet-exit` set to `overlay` / `popup-exit`
(200ms / 120ms). The opacity override enables a fade; sheets default to opacity 1.
The duration overrides also apply to the exit hold and reduced-motion fade.
Selection keeps its individual `translate: -50%` for horizontal centering while
the bar transitions only opacity and `transform`; individual translate/scale are
excluded from the bar transition list, including under reduced motion.
FeedbackPulse's comment reveal keeps its 8px
spacing inside the clipped grid child, so opening the form does not jump its height.
Its height-morph timing stays in CSS alongside the sheet transitions, so closing
during submission preserves the fade.

All three bars retain their existing Ark Presence policy: Table uses
`Popover.Content`; Selection and FeedbackPulse use `Presence asChild`. All three
hide the mounted node after exit (none opts into `unmountOnExit`). The shared
ActionBar classes do not themselves own presence. Closing during entry reverses
from the current opacity and position; reopening during exit cancels the hold
without replacing the node.

Command uses the centered `motion-dialog` shape with `popup` / `popup-exit`
duration overrides and scale .97. Its scale override applies only with motion
enabled, so reduced motion retains the fade without scaling.

All enter transitions use `--ease-panel`; exits use `--ease-out`.
`@starting-style` supplies the first mounted frame. Reduced motion removes the
scale change while retaining the opacity fade and exit retention.

Drawer sets `--motion-sheet-x: 100%` for a full-width slide from the right.
The sheet recipe defaults both axes to zero; a bottom sheet can set
`--motion-sheet-y: 100%`. It uses `transform`, leaving individual `translate`
available for centering. Under reduced motion it uses `fade` / `fade-exit`
opacity timings and no slide. Nested Dialog/Drawer push-back is also disabled.

Dialog grows from its centre. Its nested translation compensates for the change
from a top origin, preserving the settled pushed-back position. Both recipes
explicitly transition opacity, transform, scale and translate; width is never
animated. Drawer resizing additionally applies `transition-none`.

`onExitComplete` still fires once after both content and backdrop finish, including
equal exit durations. This depends on Zag's synchronous React adapter commits;
the DrawerRoot regression tests exercise both completion orders and nested panels.

## Presence contract

Ark Presence checks animation names before waiting to unmount. Open content must
compute `animation-name: none`. Closed content runs `ds-presence-hold`, which only
sets an unused custom property and lasts exactly as long as the exit duration.
The transition draws the surface; the animation keeps the node mounted.

Do not combine these recipes with `animate-in`, `animate-out`, `animate-none`, or
zero-duration animations. A reversal can shorten the visible transition while
the full hold continues. Reopening cancels the hold and retains the same node.
HoverCard therefore needs no WAAPI reopen animation; its `exiting` state still
keeps the reopen delay at zero and suppresses trigger-side tooltips until removal.

`transition-none` disables the transition through generated CSS order. It leaves
the state styles and Presence hold intact. `cn()` intentionally retains both
classes; the theme compilation test guards the cascade order. The recipes own
`transform`, so compose other transforms deliberately before migrating a host.

## Compatibility and verification

Consumer `fade-*`, `zoom-*` and `slide-in-from-*` classes no longer customize these
surfaces: they configure the old keyframe animations. The design system no longer depends on `tw-animate-css`. Apps using its utilities
for their own surfaces must install and import it themselves; those utilities do
not customize the design-system motion recipes. The `motion-tw-animate-removed`
migration reports consumer imports and overlay class overrides for review.

Ark's `onEnterComplete` is not a visual transition-completion signal. Hidden
documents can still unmount immediately under Ark's Presence behavior. Input
events also precede the committed state change: an enter may advance between
Escape and `data-state='closed'`; the transition reverses at that committed value.

`src/theme/motion.test.ts` compiles the real theme to verify token references,
starting styles, exit holds, reduced motion and override order.
`src/components/Popover/PopupMotion.test.tsx` checks shared surface classes and
composition. Real-browser measurements are needed when upgrading Ark/Zag or
changing these recipes; DOM-only tests cannot validate transition continuity.
