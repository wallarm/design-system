import { cn, focusRingClasses, separatorRecipe } from '../../../recipes';

export const splitterClasses =
  'flex size-full min-h-0 min-w-0 data-[orientation=vertical]:flex-col';

export const splitterPanelClasses = cn(
  'min-h-0 min-w-0 overflow-auto',
  'data-[panel=primary]:shrink-0 data-[panel=primary]:grow-0 data-[panel=primary]:basis-(--splitter-size)',
  'data-[panel=secondary]:flex-1',
);

// The 1px line gets a wider hit area from its ::before.
const separatorBase = cn(
  focusRingClasses,
  "relative touch-none select-none before:absolute before:content-['']",
  'hover:bg-border-strong-primary active:bg-border-strong-primary focus-visible:bg-border-strong-primary',
);

export const splitterSeparatorClasses = {
  horizontal: cn(
    separatorRecipe({ orientation: 'vertical' }),
    separatorBase,
    'cursor-col-resize before:inset-y-0 before:-inset-x-4',
  ),
  vertical: cn(
    separatorRecipe({ orientation: 'horizontal' }),
    separatorBase,
    'cursor-row-resize before:inset-x-0 before:-inset-y-4',
  ),
};
