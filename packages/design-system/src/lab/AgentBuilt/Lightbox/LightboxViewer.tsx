import type { ComponentProps } from 'react';

import {
  DialogBackdrop,
  DialogContent,
  DialogPositioner,
  DialogRoot,
  Portal,
  useNearest,
  useTestId,
} from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { backdropClassName, contentClasses, positionerClasses, viewerClasses } from './classes';
import { currentItem, lightbox } from './lightboxPrimitive';
import { LightboxParts } from './parts';

export type LightboxViewerProps = ComponentProps<typeof DialogContent>;

/** The modal viewer: a dialog open while the lightbox has a value, named by the open image. */
export function LightboxViewer({ className, children, ...props }: LightboxViewerProps) {
  const handle = useNearest(lightbox);
  const open = LightboxParts.useRoot(state => state.value !== null) ?? false;
  const name = LightboxParts.useRoot(state => {
    const item = currentItem(state);
    return item?.caption ?? item?.alt;
  });
  const base = useTestId();
  const onOpenChange: ComponentProps<typeof DialogRoot>['onOpenChange'] = (next, details) => {
    if (!next) handle?.api.show(null, details.reason, details.event, details.source);
  };
  const finalFocus = () => handle?.api.thumbnail() ?? null;
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange} finalFocus={finalFocus} data-testid={base}>
      <Portal>
        <DialogBackdrop className={backdropClassName} />
        <DialogPositioner className={positionerClasses}>
          <DialogContent aria-label={name} {...props} className={cn(contentClasses, className)}>
            <LightboxParts.Viewer className={viewerClasses}>{children}</LightboxParts.Viewer>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}
LightboxViewer.displayName = 'LightboxViewer';
