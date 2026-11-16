import { cva } from 'class-variance-authority';

/** The tooltip surface; shared with the lab Tooltip. Internal, not exported from index.ts. */
export const tooltipContentVariants = cva(
  [
    // Base
    'py-4 rounded-8 bg-component-tooltip-bg text-text-primary-alt text-xs font-medium',
    // Behavior: tooltips sit on a dedicated top tier above nested
    // drawer/dialog positioners (50 + layer * 20). They can't reuse the
    // layer-aware formula from DropdownMenu/Popover because zag never
    // registers tooltips in its dismissable layer stack, so --layer-index
    // is never set on this node. Zag's popper mirrors the computed z-index
    // into the portal positioner's --z-index, so the value lives here.
    'z-(--tooltip-z-index) overflow-hidden',
    // Animation base
    'animate-in fade-in-0 zoom-in-95 origin-(--transform-origin)',
    // Animation closed
    'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
    // Animation bottom
    'data-[side=bottom]:slide-in-from-top-2',
    // Animation left
    'data-[side=left]:slide-in-from-right-2',
    // Animation right
    'data-[side=right]:slide-in-from-left-2',
    // Animation top
    'data-[side=top]:slide-in-from-bottom-2',
    // Kbd behavior
    '[&>[data-slot=kbd]]:bg-component-kbi-tooltip-bg [&>[data-slot=kbd]]:border-0 [&>[data-slot=kbd]]:text-text-primary-alt',
  ],
  {
    variants: {
      hasNonTextEnd: {
        true: 'pl-8 pr-4',
        false: 'px-8',
      },
    },
  },
);
