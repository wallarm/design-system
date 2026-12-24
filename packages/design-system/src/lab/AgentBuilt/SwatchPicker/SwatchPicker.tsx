import type { ComponentProps, ReactNode } from 'react';

import { PopoverRoot, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { swatchPickerClasses } from './classes';
import { SwatchPickerParts } from './parts';

export type SwatchPickerProps = ComponentProps<typeof SwatchPickerParts.Root>;

function SwatchPickerPopover({ children }: { children?: ReactNode }) {
  const testId = useTestId();
  const root = SwatchPickerParts.useRoot((state, api) => ({
    open: state.open,
    setOpen: api.setOpen,
  }));
  return (
    <PopoverRoot
      data-testid={testId}
      open={root?.open ?? false}
      onOpenChange={(open, details) => {
        if (!root?.setOpen(open, details.reason, details.event, details.source)) details.cancel();
      }}
    >
      {children}
    </PopoverRoot>
  );
}

/** The picker's group: its props stay on it; the trigger and the swatches take their own. */
export function SwatchPicker({ className, children, ...props }: SwatchPickerProps) {
  return (
    <SwatchPickerParts.Root {...props} className={cn(swatchPickerClasses, className)}>
      <SwatchPickerPopover>{children}</SwatchPickerPopover>
    </SwatchPickerParts.Root>
  );
}
SwatchPicker.displayName = 'SwatchPicker';
