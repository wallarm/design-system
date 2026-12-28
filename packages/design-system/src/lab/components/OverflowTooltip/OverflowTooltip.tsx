import { createContext, type ReactNode, type RefObject, useRef } from 'react';

import type { PositionOptions } from '@wallarm-org/behaviors';

import { Tooltip, type TooltipOpenChangeDetails } from '../Tooltip';

export interface OverflowTooltipProps {
  children: ReactNode;
  forceTooltip?: boolean;
  positioning?: PositionOptions;
}

/** The trigger element, set by `OverflowTooltipTrigger`. */
export const OverflowTooltipTriggerRef = createContext<RefObject<HTMLElement | null> | null>(null);

// The trigger or an element inside it is cut: its content is wider or taller than its box.
const overflows = (el: HTMLElement | null) =>
  el !== null &&
  [el, ...el.querySelectorAll<HTMLElement>('*')].some(
    node => node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight,
  );

/**
 * components/OverflowTooltip on the lab Tooltip (R75): it opens only while its trigger overflows.
 * The check runs as the tooltip opens, not on pointerenter, so the first hover counts (the DS
 * measures on pointerenter, after its tooltip has already ignored that enter: U7, not copied).
 */
export const OverflowTooltip = ({
  children,
  forceTooltip = false,
  positioning,
}: OverflowTooltipProps) => {
  const triggerRef = useRef<HTMLElement | null>(null);

  const handleOpenChange = (open: boolean, details: TooltipOpenChangeDetails) => {
    if (open && !forceTooltip && !overflows(triggerRef.current)) details.cancel();
  };

  return (
    <OverflowTooltipTriggerRef value={triggerRef}>
      <Tooltip positioning={positioning} onOpenChange={handleOpenChange}>
        {children}
      </Tooltip>
    </OverflowTooltipTriggerRef>
  );
};

OverflowTooltip.displayName = 'OverflowTooltip';
