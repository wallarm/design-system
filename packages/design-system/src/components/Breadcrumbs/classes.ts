/** The "…" button, shared by `BreadcrumbsEllipsis` and the fold the root places by itself. */
export const breadcrumbsEllipsisClasses = [
  'flex items-center gap-4 min-h-[20px] px-4 py-0 rounded-6',
  'text-sm leading-5 text-text-secondary transition-colors',
  'bg-transparent hover:bg-states-primary-hover active:bg-states-primary-pressed',
  'data-[state=open]:bg-states-primary-hover',
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
  'cursor-pointer',
];
