# Disclosure motion

Collapse, NavPanel groups, Tree, TreeView and Accordion use `duration-panel`
(260ms) and `ease-panel` in both directions. Their chevrons use the same timing
on the individual `rotate` property. TreeView retains its plus/minus toggle.

Height changes use a grid transition from zero to one fractional row. A reversal
continues from the current height; the browser can shorten a reversed transition.
Keep vertical spacing inside the clipped grid child so it also collapses. NavPanel
keeps its two-pixel offset inside that child and marks closed content inert, so Tab
cannot reach hidden links. Collapse preserves mounted children and their state.

Accordion uses the same grid transition with an additional inner clipping wrapper
around its padded content. Zag's collapsible waits for `animationend` before hiding
the region, so the `ds-accordion-down` and `ds-accordion-up` keyframes remain as
completion holds. They only animate an unused custom property; animating height in
those keyframes would reset it to an endpoint on a quick reversal. Both holds use
the same panel duration and easing variables as the height transition. The closed
region remains mounted and becomes hidden after the exit; reopening during exit
cancels the hold. Initially expanded content does not animate on mount.

Reduced motion disables height transitions, rotation and Accordion holds. Tree and
ChainOfThought still cross-fade between the type icon and chevron on hover or focus
within, using `duration-hover` and `ease-out`. Both icons stay mounted during the fade.

When changing these recipes or upgrading Zag, verify in a real browser: a complete
open and close, two toggles 60ms apart, reopening 60ms into exit, closed-group Tab
order, and reduced motion. Check computed transition timing and animation events;
DOM-only component tests cannot establish continuity. Escape does not dismiss these
inline disclosures, and they do not use popup opacity or unmount-on-exit semantics.
