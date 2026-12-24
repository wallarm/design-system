import type { FC, ImgHTMLAttributes, Ref } from 'react';

import { ImageCropperImage as KernelImage } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ImageCropperImageProps extends ImgHTMLAttributes<HTMLImageElement>, TestableProps {
  ref?: Ref<HTMLImageElement>;
}

/** The source image; hidden while it loads or after it fails. Its `onLoad` / `onError` still run. */
export const ImageCropperImage: FC<ImageCropperImageProps> = ({
  ref,
  alt = '',
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('image', testIdProp);
  return (
    <KernelImage
      {...props}
      ref={ref}
      alt={alt}
      data-testid={testId}
      className={cn(
        'block size-full select-none data-[state=error]:invisible data-[state=loading]:invisible',
        className,
      )}
    />
  );
};

ImageCropperImage.displayName = 'ImageCropperImage';
