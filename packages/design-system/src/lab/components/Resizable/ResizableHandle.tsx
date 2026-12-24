import { type FC, type MouseEvent, useId } from 'react';

import type { ResizableHandleProps } from '../../../components/Resizable';
import { resizableHandleVariants } from '../../../components/Resizable/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { parts, useResizableContext } from './parts';

export type { ResizableHandleProps };

const preventDoubleClick = (event: MouseEvent) => event.preventDefault();

/**
 * The separator between two panels. The DS class keys its brand bar on rrp's `data-separator`
 * (`active` while dragged), so the twin writes it from the primitive's state: `disabled`, `active`,
 * `hover` or `inactive` (rrp's `focus` is left to `:focus-visible`, which the class already reads).
 * `disableDoubleClick` prevents the double-click, which the primitive then skips.
 */
export const ResizableHandle: FC<ResizableHandleProps> = ({
  ref,
  className,
  disabled,
  disableDoubleClick,
  onDoubleClick,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('handle', testIdProp);
  const { orientation } = useResizableContext();
  // The handle's key in the primitive, so its drag and hover state can be read.
  const key = useId();
  // As rrp's: `disabled` only for the handle's own prop (a disabled group or panel leaves `inactive`).
  const separator = parts.useRoot(state =>
    disabled
      ? 'disabled'
      : state.dragging === key
        ? 'active'
        : state.hovering === key
          ? 'hover'
          : 'inactive',
  );
  return (
    <parts.Handle
      {...props}
      ref={ref}
      id={key}
      disabled={disabled}
      onDoubleClick={disableDoubleClick ? preventDoubleClick : onDoubleClick}
      data-separator={separator}
      data-testid={testId}
      className={cn(resizableHandleVariants({ orientation }), className)}
    />
  );
};

ResizableHandle.displayName = 'ResizableHandle';
