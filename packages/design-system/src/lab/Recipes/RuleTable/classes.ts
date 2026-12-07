import { cn } from '../../../recipes';

export const tableClasses = 'w-full border-separate border-spacing-0 text-left text-sm';
export const headClasses = 'bg-bg-light-primary text-xs text-text-secondary';
export const columnHeaderClasses = 'px-16 py-4 font-medium';
export const rowClasses = 'align-top';
export const cellClasses = cn(
  'touch-none border-1 border-transparent px-16 py-8 text-text-primary select-none',
  'outline-none focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset',
  'data-selected:bg-states-brand-active',
  'data-[range-edge~=top]:border-t-border-strong-brand',
  'data-[range-edge~=right]:border-r-border-strong-brand',
  'data-[range-edge~=bottom]:border-b-border-strong-brand',
  'data-[range-edge~=left]:border-l-border-strong-brand',
);
