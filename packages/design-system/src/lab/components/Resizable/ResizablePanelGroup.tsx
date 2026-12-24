import { type FC, useImperativeHandle, useState } from 'react';

import {
  createResizableController,
  type ResizableLayoutChangeReason,
} from '@wallarm-org/behaviors';

import type { ResizablePanelGroupProps } from '../../../components/Resizable';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';
import { parts, ResizableProvider, toMap } from './parts';

export type { ResizablePanelGroupProps };

// rrp's `isUserInteraction`: a person moved a separator, with a pointer or a key.
const USER: ReadonlySet<ResizableLayoutChangeReason> = new Set(['drag', 'step-key', 'collapse']);

/**
 * A group of panels split by handles, on the behaviors `resizable` primitive. The DS API (rrp's)
 * maps onto it: layouts are maps by panel id (the primitive's are `number[]` in panel order),
 * `onLayoutChanged` is the primitive's `onLayoutCommit` with `isUserInteraction` from its reason,
 * and `groupRef` is the primitive's controller. The twin opts out of three UI SDK defaults: a step
 * of 5 % with or without Shift (rrp's), and a double-click that resets a panel to its
 * `defaultSize` (`doubleClick: 'reset'`). `autoSaveId` now saves the layout (rrp v4 never did).
 */
export const ResizablePanelGroup: FC<ResizablePanelGroupProps> = ({
  ref,
  className,
  orientation = 'horizontal',
  autoSaveId,
  defaultLayout,
  disabled,
  groupRef,
  onLayoutChange,
  onLayoutChanged,
  children,
  'data-testid': testId,
  ...props
}) => {
  const [controller] = useState(createResizableController);
  useImperativeHandle(groupRef, () => ({
    getLayout: () => toMap(controller.getIds(), controller.getLayout()),
    setLayout: layout => {
      const ids = controller.getIds();
      controller.setLayout(ids.map(id => layout[id] ?? 0));
      return toMap(ids, controller.getLayout());
    },
  }));
  const handleLayoutChange = (layout: number[]) =>
    onLayoutChange?.(toMap(controller.getIds(), layout));
  const handleLayoutCommit = (layout: number[], details: { reason: ResizableLayoutChangeReason }) =>
    onLayoutChanged?.(toMap(controller.getIds(), layout), {
      isUserInteraction: USER.has(details.reason),
    });
  return (
    <ResizableProvider value={{ orientation, controller, defaultLayout }}>
      <TestIdProvider value={testId}>
        <parts.Root
          {...props}
          ref={ref}
          controller={controller}
          orientation={orientation}
          disabled={disabled}
          autoSaveId={autoSaveId}
          step={5}
          largeStep={5}
          doubleClick='reset'
          onLayoutChange={handleLayoutChange}
          onLayoutCommit={handleLayoutCommit}
          data-testid={testId}
          className={cn('h-full w-full overflow-hidden', className)}
        >
          {children}
        </parts.Root>
      </TestIdProvider>
    </ResizableProvider>
  );
};

ResizablePanelGroup.displayName = 'ResizablePanelGroup';
