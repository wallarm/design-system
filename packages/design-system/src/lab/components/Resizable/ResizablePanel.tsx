import { type FC, useEffect, useId, useImperativeHandle, useRef } from 'react';

import type { ResizablePanelProps } from '../../../components/Resizable';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { parts, toSize, useResizableContext } from './parts';

export type { ResizablePanelProps };

/**
 * One panel of a `ResizablePanelGroup`. As in the DS (rrp), `className` lands on an inner box that
 * scrolls, a number size is pixels, the group's `defaultLayout` wins over `defaultSize`, and
 * `panelRef` and `onResize` work through the group's controller. `groupResizeBehavior` is taken
 * and ignored (no consumer uses it; MIGRATION.md).
 */
export const ResizablePanel: FC<ResizablePanelProps> = ({
  ref,
  className,
  id: idProp,
  defaultSize,
  minSize,
  maxSize,
  collapsible,
  collapsedSize,
  disabled,
  groupResizeBehavior: _groupResizeBehavior,
  onResize,
  panelRef,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const generated = useId();
  const id = idProp ?? generated;
  // rrp's panel takes its id as its test id when nothing else gives one.
  const testId = useTestId('panel', testIdProp) ?? id;
  const { controller, defaultLayout } = useResizableContext();
  const preset = defaultLayout?.[id];
  useImperativeHandle(panelRef, () => ({
    collapse: () => {
      controller?.collapse(id);
    },
    expand: () => {
      controller?.expand(id);
    },
    getSize: () => ({
      asPercentage: controller?.getLayout()[controller.getIds().indexOf(id)] ?? 0,
      inPixels: controller?.getPixelSize(id) ?? 0,
    }),
    isCollapsed: () => !!controller?.isCollapsed(id),
    resize: size => {
      const target = toSize(size);
      if (target !== undefined) controller?.resize(id, target);
    },
  }));
  // rrp's `onResize(size, id, previous)`: after each change of this panel's size.
  const size = parts.useRoot(state => state.layout[state.ids.indexOf(id)]);
  const previous = useRef<{ asPercentage: number; inPixels: number } | undefined>(undefined);
  useEffect(() => {
    if (size === undefined || !onResize) return;
    const next = { asPercentage: size, inPixels: controller?.getPixelSize(id) ?? 0 };
    onResize(next, id, previous.current);
    previous.current = next;
  }, [size, onResize, controller, id]);
  return (
    <parts.Panel
      {...props}
      ref={ref}
      id={id}
      defaultSize={preset === undefined ? toSize(defaultSize) : preset}
      minSize={toSize(minSize)}
      maxSize={toSize(maxSize)}
      collapsible={collapsible}
      collapsedSize={toSize(collapsedSize)}
      disabled={disabled}
      // rrp's panel markup, which a consumer's selector may read.
      data-disabled={disabled ? 'true' : undefined}
      data-testid={testId}
      className='flex'
    >
      <div className={cn('max-h-full max-w-full grow overflow-auto', className)}>{children}</div>
    </parts.Panel>
  );
};

ResizablePanel.displayName = 'ResizablePanel';
