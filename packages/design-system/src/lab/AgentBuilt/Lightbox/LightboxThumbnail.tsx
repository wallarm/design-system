import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { thumbnailClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxThumbnailProps = ComponentProps<typeof LightboxParts.Thumbnail>;

/**
 * One image of the lightbox: its `src`, `alt` and `caption` are what the viewer shows, in the
 * order the thumbnails render. Shows the image unless given children.
 */
export function LightboxThumbnail({ className, children, ...props }: LightboxThumbnailProps) {
  const testId = useTestId(`thumbnail-${props.value}`);
  return (
    <LightboxParts.Thumbnail
      data-testid={testId}
      {...props}
      className={cn(thumbnailClasses, className)}
    >
      {children ?? <img src={props.src} alt={props.alt} />}
    </LightboxParts.Thumbnail>
  );
}
LightboxThumbnail.displayName = 'LightboxThumbnail';
