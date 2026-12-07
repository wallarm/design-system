import { checkboxClasses, cn, focusRingClasses, treeRowRecipe } from '../../../recipes';

export const checkboxTreeClasses = 'flex flex-col gap-1 text-sm text-text-primary';

// ponytail: indent stops at level 6; add steps if deeper trees show up.
export const checkboxTreeItemClasses = cn(
  focusRingClasses,
  'rounded-6 aria-[level=2]:ps-20 aria-[level=3]:ps-40 aria-[level=4]:ps-60 aria-[level=5]:ps-80 aria-[level=6]:ps-100',
);

export const checkboxTreeRowClasses = cn(
  treeRowRecipe({ interactive: true, selected: false, disabled: false }),
  'rounded-6 data-disabled:cursor-not-allowed data-disabled:opacity-50',
);

export const checkboxTreeToggleClasses =
  'flex shrink-0 items-center justify-center size-16 text-icon-secondary transition-transform group-data-[state=open]/row:rotate-90 rtl:-scale-x-100 rtl:group-data-[state=open]/row:-rotate-90';

export const checkboxTreeSpacerClasses = 'shrink-0 size-16';

export const checkboxTreeCheckboxClasses = cn(checkboxClasses, 'shrink-0 self-center my-0');
