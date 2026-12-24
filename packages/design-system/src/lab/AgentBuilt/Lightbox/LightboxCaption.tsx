import type { ComponentProps } from 'react';

import { DialogTitle, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { captionClasses } from './classes';
import { currentItem } from './lightboxPrimitive';
import { LightboxParts } from './parts';

export type LightboxCaptionProps = ComponentProps<typeof DialogTitle>;

/** The open image's caption, else its alt text; it names the viewer. */
export function LightboxCaption({ className, children, ...props }: LightboxCaptionProps) {
  const text = LightboxParts.useRoot(state => {
    const item = currentItem(state);
    return item?.caption ?? item?.alt;
  });
  return (
    <DialogTitle
      data-testid={useTestId('caption')}
      {...props}
      className={cn(captionClasses, className)}
    >
      {children ?? text}
    </DialogTitle>
  );
}
LightboxCaption.displayName = 'LightboxCaption';
