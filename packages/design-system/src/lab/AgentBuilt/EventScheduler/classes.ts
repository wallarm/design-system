import { cn, focusRingClasses, listPanelClasses } from '../../../recipes';

// `items-start`: each day runs the whole height, so its sticky heading stays in view all the way down a scheduler that scrolls.
export const schedulerClasses = cn(
  listPanelClasses,
  'flex w-full items-start select-none bg-bg-surface-2',
);
export const axisClasses = 'flex w-56 shrink-0 flex-col pt-32';
export const hourClasses =
  'h-48 shrink-0 -translate-y-6 pe-8 text-end text-xs text-text-secondary first:translate-y-0';
export const dayClasses = 'flex min-w-0 flex-1 flex-col border-s border-border-primary-light';
// Sticky, so the days stay in view in a scheduler that scrolls; above a lifted event.
export const headingClasses =
  'sticky top-0 z-2 flex h-32 shrink-0 items-center justify-center border-b border-border-primary-light bg-bg-surface-2 text-sm font-medium text-text-primary';
// One line per hour row, drawn from the border token.
export const laneClasses = cn(
  'relative h-[calc(var(--scheduler-hours)*48px)] shrink-0',
  'bg-[linear-gradient(to_bottom,var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[100%_48px]',
  'data-drop-target:bg-bg-light-primary',
);
export const eventClasses = cn(
  'absolute inset-x-2 top-(--event-top) h-(--event-height) min-h-12 overflow-hidden',
  'flex flex-col items-start rounded-6 border border-border-brand bg-bg-light-brand px-6 py-2 text-start text-xs text-text-primary',
  // `touch-none`: a finger drags the event instead of scrolling the page.
  'cursor-grab touch-none',
  // A moved event scrolled into view stops below the sticky day heading.
  'scroll-mt-32',
  focusRingClasses,
  // Picked up with the keyboard or held by a pointer, the event lifts over the rest.
  'data-moving:z-1 data-moving:shadow-md',
  // Under a pointer, the event is the slot it would drop in; the drag preview is the event in flight.
  'data-dragging:border-dashed data-dragging:text-text-secondary data-dragging:shadow-none',
  'data-drag-preview:shadow-lg',
  // Under 45 minutes, title and time share one line, cut at the edge.
  'data-short:flex-row data-short:items-center data-short:gap-4 data-short:whitespace-nowrap',
);
// One line of title, cut with an ellipsis, so an hour-long event still shows its times.
export const eventTitleClasses = 'max-w-full min-w-0 truncate';
export const eventTimeClasses = 'shrink-0 text-text-secondary';
export const handleClasses = 'absolute inset-x-0 bottom-0 h-6 cursor-ns-resize';
