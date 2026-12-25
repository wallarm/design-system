import type { FC, ImgHTMLAttributes, Ref } from 'react';

import {
  ImageCropperImage as KernelImage,
  useImageCropperState,
} from '@wallarm-org/behaviors/react';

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
  // The kernel's `data-state`: a src the state does not belong to yet is still loading.
  const loaded = useImageCropperState(
    state => state.status === 'loaded' && state.src === (props.src ?? ''),
  );
  return (
    <KernelImage
      {...props}
      ref={ref}
      alt={alt}
      data-testid={testId}
      inert={!loaded}
      className={cn(
        'block size-full transition-opacity duration-fade select-none data-[state=error]:pointer-events-none data-[state=error]:opacity-0 data-[state=loading]:pointer-events-none data-[state=loading]:opacity-0 motion-reduce:transition-none',
        className,
      )}
    />
  );
};

ImageCropperImage.displayName = 'ImageCropperImage';
