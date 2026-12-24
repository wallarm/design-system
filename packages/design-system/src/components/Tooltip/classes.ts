import { cva } from 'class-variance-authority';

/** The tooltip surface; shared with the lab Tooltip. Internal, not exported from index.ts. */
export const tooltipContentVariants = cva(
  [
    // Base
    'rounded-8 bg-component-tooltip-bg py-4 text-xs font-medium text-pretty text-text-primary-alt',
    // Behavior: tooltips sit on a dedicated top tier above nested
    // drawer/dialog positioners (50 + layer * 20). They can't reuse the
    // layer-aware formula from DropdownMenu/Popover because zag never
    // registers tooltips in its dismissable layer stack, so --layer-index
    // is never set on this node. Zag's popper mirrors the computed z-index
    // into the portal positioner's --z-index, so the value lives here.
    'z-(--tooltip-z-index) overflow-hidden',
    // Interruptible enter/exit with Presence retention.
    'origin-(--transform-origin) motion-popup',
    // Kbd behavior
    '[&>[data-slot=kbd]]:border-0 [&>[data-slot=kbd]]:bg-component-kbi-tooltip-bg [&>[data-slot=kbd]]:text-text-primary-alt',
  ],
  {
    variants: {
      hasNonTextEnd: {
        true: 'pr-4 pl-8',
        false: 'px-8',
      },
    },
  },
);
