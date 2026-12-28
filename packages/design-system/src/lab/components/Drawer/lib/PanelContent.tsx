import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { Portal, useMergedRef } from '@wallarm-org/behaviors/react';

import { drawerContentVariants } from '../../../../components/Drawer/classes';
import { Overlay } from '../../../../components/Overlay/Overlay';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { usePortalContainer } from '../../Popover/usePortalContainer';
import { useNestedSameKindCount } from './NestingContext';
import { usePanel } from './PanelContext';

// components/Drawer/classes.ts `drawerContentVariants` (not resizing).
const panelContentClasses = drawerContentVariants({ isResizing: false });

export interface PanelContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>, TestableProps {
  children: ReactNode;
  asChild?: boolean;
}

interface PanelContentLook {
  /** The kind's positioner classes. */
  positionerClassName: string;
  /** The kind's content classes, after `panelContentClasses`. */
  contentClassName: string;
}

/**
 * The portal, the backdrop (test id `--overlay`), the positioner (`--positioner`) and the content
 * (`--content`; a consumer `data-testid` wins, O1). Overlays rendered inside it are its logical
 * children. The same-kind push-back count is written on the content as `--nested-same-kind-count`.
 */
export function PanelContent({
  children,
  ref,
  className,
  style,
  positionerClassName,
  contentClassName,
  'data-testid': testIdProp,
  ...rest
}: PanelContentProps & PanelContentLook): ReactElement | null {
  const { parts, overlay, width } = usePanel();
  const testId = useTestId('content', testIdProp);
  const positionerTestId = useTestId('positioner');
  const overlayTestId = useTestId('overlay');
  const nested = useNestedSameKindCount();
  // Runtime geometry (R160), written where it is known rather than through `style`.
  const writeNested = (el: HTMLDivElement | null) => {
    el?.style.setProperty('--nested-same-kind-count', String(nested));
  };
  const contentRef = useMergedRef(ref, writeNested);
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      {overlay && (
        <parts.Backdrop asChild data-testid={overlayTestId}>
          <Overlay />
        </parts.Backdrop>
      )}
      <parts.Positioner data-testid={positionerTestId} className={positionerClassName}>
        <parts.Content
          {...rest}
          ref={contentRef}
          data-testid={testId}
          data-has-nested-same={nested > 0 ? '' : undefined}
          className={cn(panelContentClasses, contentClassName, className)}
          style={{ ...style, width }}
        >
          {children}
        </parts.Content>
      </parts.Positioner>
    </Portal>
  );
}

PanelContent.displayName = 'PanelContent';
