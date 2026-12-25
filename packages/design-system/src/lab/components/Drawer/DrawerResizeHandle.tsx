import {
  type ComponentPropsWithRef,
  type ReactElement,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';

import { notify } from '@wallarm-org/behaviors';
import { cva } from 'class-variance-authority';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { type ResizeContextValue, useDrawerResize } from './lib/ResizeContext';

export type DrawerResizeStartDetails = { event: MouseEvent };

export interface DrawerResizeHandleProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children'>, TestableProps {
  /** The drag started (mousedown); an action handler, so it gets details (conventions §2). */
  onResizeStart?: (details: DrawerResizeStartDetails) => void;
}

// components/Drawer/DrawerResizeHandle.tsx.
const handleVariants = cva(
  cn(
    'absolute top-0 bottom-0 left-0 z-1',
    '-translate-x-1/2',
    'w-12 py-12',
    'cursor-col-resize outline-none',
    'flex items-center justify-center',

    // pseudo-element (resize bar)
    'before:content-[""]',
    'before:block',
    'before:h-full before:w-3',
    'before:rounded-full',
    'before:bg-bg-fill-brand',
    'before:transition-opacity before:duration-hover',
  ),
  {
    variants: {
      barIsVisible: {
        true: 'before:opacity-100',
        false: 'before:opacity-0',
      },
    },
  },
);

const LEFT = { placement: 'left' } as const;

/**
 * A document-level mouse drag from `startX`: each move (coalesced to one per frame, ≈ DS's 16 ms
 * throttle) asks for `clamp(startWidth + startX − x, min, max)`; the release flushes the last move
 * and commits the last width that was not canceled. Returns the stop (no commit).
 */
function drag(
  startX: number,
  startWidth: number,
  latest: RefObject<ResizeContextValue | null>,
  done: () => void,
): () => void {
  let frame = 0;
  let pending: MouseEvent | null = null;
  let accepted = startWidth;
  const apply = () => {
    frame = 0;
    const event = pending;
    pending = null;
    const resize = latest.current;
    if (!event || !resize) return;
    const width = Math.min(
      Math.max(startWidth + (startX - event.clientX), resize.minWidth),
      resize.maxWidth,
    );
    if (resize.setWidth?.(width, 'drag', event)) accepted = width;
  };
  const move = (event: MouseEvent) => {
    pending = event;
    frame ||= requestAnimationFrame(apply);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    done();
  };
  const up = (event: MouseEvent) => {
    cancelAnimationFrame(frame);
    apply();
    stop();
    const resize = latest.current;
    if (resize) {
      notify({ options: () => resize }, 'onWidthCommit', accepted, { reason: 'drag', event });
    }
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
  return stop;
}

/**
 * The left-edge handle that resizes the drawer with the mouse (DS: mousedown, no touch or pen, no
 * keys). Named "Resize" (O1), with a "Drag to resize" tooltip on hover while not dragging.
 */
export function DrawerResizeHandle({
  ref,
  'data-testid': testIdProp,
  onResizeStart,
  onMouseEnter,
  onMouseLeave,
  onMouseDown,
  className,
  ...rest
}: DrawerResizeHandleProps): ReactElement {
  const resize = useDrawerResize();
  const testId = useTestId('resize-handle', testIdProp);
  const [hovered, setHovered] = useState(false);
  // The root's latest callbacks and bounds, read by the drag's document listeners.
  const latest = useRef<ResizeContextValue | null>(null);
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => {
    latest.current = resize;
  });
  useEffect(() => () => stopDrag.current?.(), []);

  const handleMouseEnter = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onMouseEnter?.(event);
    if (event.defaultPrevented) return;
    setHovered(true);
  };

  const handleMouseLeave = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(event);
    if (event.defaultPrevented) return;
    setHovered(false);
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onMouseDown?.(event);
    if (event.defaultPrevented) return;
    // No focus move to the handle, no text selection.
    event.preventDefault();
    const content = event.currentTarget.closest<HTMLElement>('[role="dialog"]');
    if (!content) return;
    stopDrag.current?.();
    resize.setResizing(true);
    stopDrag.current = drag(event.clientX, content.offsetWidth, latest, () => {
      stopDrag.current = null;
      resize.setResizing(false);
    });
    onResizeStart?.({ event: event.nativeEvent });
  };

  return (
    <Tooltip positioning={LEFT} open={hovered && !resize.resizing}>
      <TooltipTrigger asChild>
        <button
          type='button'
          aria-label='Resize'
          {...rest}
          ref={ref}
          data-slot='resize-handle'
          data-resizing={resize.resizing || undefined}
          data-testid={testId}
          className={cn(handleVariants({ barIsVisible: hovered || resize.resizing }), className)}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onMouseDown={handleMouseDown}
        />
      </TooltipTrigger>
      <TooltipContent>Drag to resize</TooltipContent>
    </Tooltip>
  );
}

DrawerResizeHandle.displayName = 'DrawerResizeHandle';
