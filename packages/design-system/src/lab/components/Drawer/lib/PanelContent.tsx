import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { Portal, useMergedRef } from '@wallarm-org/behaviors/react';
import { Overlay } from '../../../../components/Overlay/Overlay';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { usePortalContainer } from '../../Popover/usePortalContainer';
import { useNestedSameKindCount } from './NestingContext';
import { usePanel } from './PanelContext';

/**
 * components/Drawer/classes.ts `drawerContentVariants` (not resizing), with the body's
 * border-on-scroll rules on the lab ScrollArea viewport (`[data-part=viewport]` →
 * `[data-slot=scroll-area-viewport]`). Written out whole: Tailwind reads classes from the source.
 */
export const panelContentClasses = cn(
  'relative',
  'bg-bg-surface-2',
  'border border-border-primary-light',
  'rounded-12',
  'shadow-xl',
  'flex flex-col',
  'overflow-visible',
  'outline-none',

  // Scroll Area paddings
  '**:data-[slot=drawer-scroll-area-content]:pb-24',
  'has-data-[slot=drawer-footer]:**:data-[slot=drawer-scroll-area-content]:pb-8',
  '**:data-[slot=drawer-scroll-area-content]:pt-8',

  // Scroll Area borders: shown while content is hidden in that direction
  '[&_[data-slot=drawer-body]:has([data-slot=scroll-area-viewport][data-overflow-y])]:border-y',
  '[&_[data-slot=drawer-body]:has([data-slot=scroll-area-viewport][data-overflow-y])]:border-transparent',
  '[&_[data-slot=drawer-body]:has([data-slot=scroll-area-viewport][data-overflow-y])]:transition-colors',
  '[&_[data-slot=drawer-body]:has([data-slot=scroll-area-viewport][data-overflow-y]:not([data-at-top]))]:border-t-border-primary-light',
  '[&_[data-slot=drawer-body]:has([data-slot=scroll-area-viewport][data-overflow-y]:not([data-at-bottom]))]:border-b-border-primary-light',

  // No top border when Tabs are in or right after the header
  '[&:has([data-slot=drawer-header] [data-scope=tabs])_[data-slot=drawer-body]]:border-t-0',
  '[&:has([data-slot=drawer-header] [data-slot=tabs-list])_[data-slot=drawer-body]]:border-t-0',
  '[&:has([data-slot=drawer-header]+[data-scope=tabs])_[data-slot=drawer-body]]:border-t-0',
  '[&:has([data-slot=drawer-header]+[data-slot=tabs-list])_[data-slot=drawer-body]]:border-t-0',

  // Animations
  'data-[state=open]:animate-in data-[state=closed]:animate-out',
  'data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0',
  'data-[state=open]:duration-300 data-[state=closed]:duration-150',
);

export interface PanelContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>,
    TestableProps {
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
