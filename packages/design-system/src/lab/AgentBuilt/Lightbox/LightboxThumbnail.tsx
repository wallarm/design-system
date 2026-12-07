import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thumbnailClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxThumbnailProps = ComponentProps<typeof LightboxParts.Thumbnail>;

/** Shows the item's image unless given children. */
export function LightboxThumbnail({ className, children, ...props }: LightboxThumbnailProps) {
  const testId = useTestId(`thumbnail-${props.value}`);
  const item = LightboxParts.useRoot(state => state.items.find(i => i.id === props.value));
  return (
    <LightboxParts.Thumbnail
      data-testid={testId}
      {...props}
      className={cn(thumbnailClasses, className)}
    >
      {children ?? (item && <img src={item.src} alt={item.alt} />)}
    </LightboxParts.Thumbnail>
  );
}
