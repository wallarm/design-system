// Figma `select-menu`: the `DropdownMenu` panel, 320px wide.
export const filterCascadePanelClassNames = [
  'flex w-320 shrink-0 flex-col gap-1 overflow-y-auto overscroll-contain',
  'max-h-[min(400px,var(--available-height))]',
  'rounded-12 border border-border-primary-light bg-bg-surface-2 p-8 shadow-md',
  // Each next level overlaps the previous panel's edge, as nested menus do.
  'not-first:-ml-4',
].join(' ');

/** After `dropdownMenuItemVariants({ variant: 'default' })`: an option row. */
export const filterCascadeItemClassNames =
  'items-start gap-4 data-[state=checked]:bg-states-primary-active';

/** After `dropdownMenuItemVariants({ variant: 'default' })`: a section's toggle row. */
export const filterCascadeCheckboxItemClassNames = [
  'w-full text-left focus-visible:bg-states-primary-hover',
  // Figma: a row that is on reads as picked.
  'data-[state=checked]:bg-states-primary-active',
].join(' ');

/** «No results». */
export const filterCascadeEmptyClassNames = 'px-8 py-10 text-center text-sm text-text-secondary';

/** One of a loading level's three outline rows (a 16px round and a bar). */
export const filterCascadeSkeletonClassNames = 'flex items-center gap-8 px-8 py-8';

/** «Couldn’t load» and its Retry. */
export const filterCascadeErrorClassNames =
  'flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary';

/** The divider is the `DropdownMenuSeparator` line. */
export const filterCascadeSectionClassNames =
  'flex flex-col gap-1 before:mx-8 before:my-4 before:h-px before:bg-border-primary';

/** After `dropdownMenuClassNames`: the `DropdownMenu` layer and motion; the panels carry the surface. */
export const filterCascadePositionerClassNames =
  'overflow-visible rounded-none border-0 bg-transparent p-0 shadow-none';
