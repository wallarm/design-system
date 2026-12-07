import { cn, focusRingClasses, listPanelClasses } from '../../../recipes';

export const schedulerClasses = cn(listPanelClasses, 'flex w-full select-none');
export const axisClasses = 'flex w-56 shrink-0 flex-col pt-32';
export const hourClasses =
  'h-48 shrink-0 -translate-y-6 pe-8 text-end text-xs text-text-secondary first:translate-y-0';
export const dayClasses = 'flex min-w-0 flex-1 flex-col border-s border-border-primary-light';
export const headingClasses =
  'flex h-32 items-center justify-center border-b border-border-primary-light text-sm font-medium text-text-primary';
// One line per hour row, drawn from the border token.
export const laneClasses = cn(
  'relative h-[calc(var(--scheduler-hours)*48px)]',
  'bg-[linear-gradient(to_bottom,var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[100%_48px]',
  'data-drop-target:bg-bg-light-primary',
);
export const eventClasses = cn(
  'absolute inset-x-2 top-(--event-top) h-(--event-height) min-h-12 overflow-hidden',
  'flex flex-col items-start rounded-6 border border-border-brand bg-bg-light-brand px-6 py-2 text-start text-xs text-text-primary',
  'cursor-grab',
  focusRingClasses,
  'data-dragging:border-dashed data-dragging:text-text-secondary',
  // Under 45 minutes, title and time share one line, cut at the edge.
  'data-short:flex-row data-short:items-center data-short:gap-4 data-short:whitespace-nowrap',
  'data-resizing:shadow-md',
);
// One line of title, cut with an ellipsis, so an hour-long event still shows its times.
export const eventTitleClasses = 'max-w-full min-w-0 truncate';
export const eventTimeClasses = 'shrink-0 text-text-secondary';
export const handleClasses = 'absolute inset-x-0 bottom-0 h-6 cursor-ns-resize';
// The preview's box: a surface, not `surfaceClasses`, whose enter animation would fade the copy in.
// It floats below the pointer, so the dashed slot's title and times stay in view;
// the copy's own times stay as they were at the grab, so they're hidden.
export const previewClasses = cn(
  'rounded-6 border border-border-primary-light bg-bg-surface-2 shadow-lg scale-[1.02]',
  'translate-x-16 translate-y-40 [&_[data-slot=event-scheduler-time]]:invisible',
);
