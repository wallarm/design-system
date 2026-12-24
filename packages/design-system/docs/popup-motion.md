# Interruptible popup motion

Popover, Tooltip (including OverflowTooltip and Slider thumb tooltips), HoverCard
and NotificationCenter use `motion-popup`. Menus (including submenus and Table
column menus), Select, FilterDropdown, FilterInput and Calendar popups share the
same recipe. Their opacity and transform transitions reverse from the current
value when closed or reopened. Anchor-relative surfaces
keep `origin-(--transform-origin)`.

Calendar preserves its existing mount policy: the content stays mounted and is
hidden after the exit completes. Menus and Select unmount after the exit.

The time list uses the recipe's open base state and `origin-top` for its mount
transition. It still unmounts immediately on close. FilterCascade keeps its current
hidden-on-close behavior; neither gains exit retention in this migration.
Menu row highlights are immediate. Menu and single-select check indicators stay
mounted and transition opacity and scale from their checked state; reduced motion
retains only the fade. Multi-select checkbox outlines remain visible when unchecked.

The theme also provides two recipes for later overlay migrations:

| Utility | Enter / exit duration tokens | Visual properties |
| --- | --- | --- |
| `motion-popup` | `popup` / `popup-exit` | Opacity, transform scale .96 → 1 |
| `motion-dialog` | `overlay` / `overlay-exit` | Opacity, transform scale .96 → 1 |
| `motion-scrim` | `overlay` / `overlay-exit` | Opacity only |

All enter transitions use `--ease-panel`; exits use `--ease-out`.
`@starting-style` supplies the first mounted frame. Reduced motion removes the
scale change while retaining the opacity fade and exit retention.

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
surfaces: they configure the old keyframe animations. Other components still use
those animations, so `tw-animate-css` remains a dependency.

Ark's `onEnterComplete` is not a visual transition-completion signal. Hidden
documents can still unmount immediately under Ark's Presence behavior. Input
events also precede the committed state change: an enter may advance between
Escape and `data-state='closed'`; the transition reverses at that committed value.

`src/theme/motion.test.ts` compiles the real theme to verify token references,
starting styles, exit holds, reduced motion and override order.
`src/components/Popover/PopupMotion.test.tsx` checks shared surface classes and
composition. Real-browser measurements are needed when upgrading Ark/Zag or
changing these recipes; DOM-only tests cannot validate transition continuity.
