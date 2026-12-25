# Navigation motion

Navigation rows use colour feedback without press scaling. Stepper triggers and
titles, Tree headers and TreeView rows use the default colour transition
(`hover`, 150ms, `ease-out`). Disabled Stepper triggers do not get hover or press
fills. NavPanel group labels and back buttons consume the shared NavPanel CVAs;
Breadcrumbs keeps its common hover and pressed fills in the item CVA base.
Link pressed colours use semantic text tokens, including the muted variant;
ActionBar summary actions inherit them through Link.

TableOfContents has one indicator per row list. It travels along the rail and
resizes with `transition-[translate,height,opacity]`, `indicator` (200ms) and
`ease-panel`. The first placement on opening, and placement after no active item,
is immediate; later changes retarget from the current position. Layout effects
measure row offsets and height, with ResizeObserver on the list and rows, item
mutation observation, and font-load notifications keeping the geometry current.
Reduced motion changes position and height immediately. Minimized dashes retain
their width/background transition with `fast` (120ms), reduced to colour only
under reduced motion.

Switching the TableOfContents view cross-fades the list, dashes, title and toggle
icons. The list uses `motion-popup` with scale fixed at 1 and `fade` / `fade-exit`
overrides (150ms / 90ms). Ark Presence retains outgoing rows through the closed
hold and then unmounts them. Rows become inert and aria-hidden as soon as they
start leaving. Reopening during exit retains the node and reverses from its
current opacity. Width still switches immediately between the existing full
and minimized layouts; it is not animated.

Decorative dashes stay mounted, become inert while hidden, and use visibility to
hide only after their fade. Expanding cancels pending hover timers and dismisses
the popover. The popover retains its own exit lifetime. Hover-intent timers read
`MOTION_DURATION_MS.press` / `.sheet` (100ms / 300ms), preserving their previous
delays without local duration literals.

Stepper bodies retain their existing `hidden` and mount policy. Showing a body
starts an opacity-only `@starting-style` transition using `fade` (150ms), including
under reduced motion. Hiding a body is immediate; there is no body exit animation.

Resizable and NavPanel resize handles share `resizeHandleBarVariants`. Their
brand bars fade with `hover` (150ms), including under reduced motion. Each host
retains its existing geometry, drag state and focus treatment. ScrollArea tracks
use `fade`; thumbs show with `fade` and hide with `slow` (280ms), both `ease-out`.

The TableOfContents tests cover marker identity, cancellation of pending hover
opens, and popover dismissal across view changes. Browser verification must also
check a complete fade, early close, reopen during exit, reduced motion, Stepper
body identity, hover/press colours, handle opacity during drag and list scrolling.
DOM-only tests cannot establish transition continuity.
