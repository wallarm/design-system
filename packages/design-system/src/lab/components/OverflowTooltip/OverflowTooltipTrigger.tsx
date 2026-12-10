import { type FC, type ReactElement, type Ref, useContext } from 'react';
import { useMergedRef } from '@wallarm-org/behaviors/react';
import { TooltipTrigger } from '../Tooltip';
import { OverflowTooltipTriggerRef } from './OverflowTooltip';

export interface OverflowTooltipTriggerProps {
  children: ReactElement;
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

/** What may be truncated; the tooltip measures it (and what is inside it) as it opens. */
export const OverflowTooltipTrigger: FC<OverflowTooltipTriggerProps> = ({
  children,
  asChild = true,
  ref,
}) => {
  const triggerRef = useContext(OverflowTooltipTriggerRef);
  if (!triggerRef)
    throw new Error('OverflowTooltip compound components must be used within OverflowTooltip');
  const merged = useMergedRef<HTMLElement>(triggerRef, ref);

  return (
    <TooltipTrigger asChild={asChild} ref={merged as Ref<HTMLButtonElement>}>
      {children}
    </TooltipTrigger>
  );
};

OverflowTooltipTrigger.displayName = 'OverflowTooltipTrigger';
