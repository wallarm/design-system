import type { ComponentProps } from 'react';

import { PopoverContent, PopoverPositioner, Portal } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { contentClasses, gridClasses } from './classes';
import { SwatchPickerParts } from './parts';

export type SwatchPickerContentProps = ComponentProps<typeof SwatchPickerParts.Grid>;

/** The popover panel holding the swatch grid; props land on the grid, the real composite. */
export function SwatchPickerContent({ className, ...props }: SwatchPickerContentProps) {
  const labelledBy = SwatchPickerParts.useRoot((_state, _api, id) => id('label'));
  return (
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-labelledby={labelledBy} className={contentClasses}>
          <SwatchPickerParts.Grid {...props} className={cn(gridClasses, className)} />
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  );
}
SwatchPickerContent.displayName = 'SwatchPickerContent';
