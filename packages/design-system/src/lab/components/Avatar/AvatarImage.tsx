import type { FC, ImgHTMLAttributes, Ref } from 'react';

import { AvatarImage as AvatarImagePart } from '@wallarm-org/behaviors/react';

import { useAvatarSize } from '../../../components/Avatar/AvatarContext';
import { avatarImageClassNames, avatarPlateVariants } from '../../../components/Avatar/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

export interface AvatarImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  ref?: Ref<HTMLImageElement>;
}

/**
 * The photo. Always render it — the avatar follows `src` changes on the mounted element — and pass
 * `src={undefined}` for "no photo". Decorative by default (`alt=''`).
 */
export const AvatarImage: FC<AvatarImageProps> = ({ ref, alt = '', className, ...props }) => {
  const testId = useTestId('image');
  const size = useAvatarSize();

  return (
    <AvatarImagePart
      {...props}
      ref={ref}
      alt={alt}
      data-testid={testId}
      className={cn(avatarPlateVariants({ size }), avatarImageClassNames, className)}
    />
  );
};

AvatarImage.displayName = 'AvatarImage';
