import type { FC, HTMLAttributes, Ref } from 'react';

import { ImageCropperSelection as KernelSelection } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useImageCropperPartId } from './ImageCropper';

export interface ImageCropperSelectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** The keyboard/pointer target representing the fixed crop frame (a 2D slider). */
export const ImageCropperSelection: FC<ImageCropperSelectionProps> = ({
  ref,
  id,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('selection', testIdProp);
  useImageCropperPartId('selection', id);
  return (
    <KernelSelection
      {...props}
      ref={ref}
      data-testid={testId}
      className={cn(
        'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:ring-inset',
        className,
      )}
    />
  );
};

ImageCropperSelection.displayName = 'ImageCropperSelection';
