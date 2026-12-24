import type { FC, HTMLAttributes, Ref } from 'react';

import {
  ImageCropperFrame,
  ImageCropperViewport as KernelViewport,
} from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useImageCropperPartId } from './ImageCropper';

export interface ImageCropperViewportProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  /** Styles the visible crop frame. Set its width; height follows the root `aspectRatio`. */
  className?: string;
  /** Ref and native event/analytics attributes target the actual interactive viewport. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * The frame (`className` and `style`) and, inside it, the viewport the image pans and zooms in
 * (`ref`, `id` and every other prop). The viewport is the cover size of the source.
 */
export const ImageCropperViewport: FC<ImageCropperViewportProps> = ({
  ref,
  id,
  className,
  style,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('viewport', testIdProp);
  const frameTestId = useTestId('frame');
  useImageCropperPartId('viewport', id);
  return (
    <ImageCropperFrame
      data-testid={frameTestId}
      className={cn(
        'relative w-[240px] max-w-full overflow-hidden rounded-12 bg-bg-surface-2',
        className,
      )}
      style={style}
    >
      <KernelViewport
        {...props}
        ref={ref}
        data-testid={testId}
        className='absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing'
      >
        {children}
      </KernelViewport>
    </ImageCropperFrame>
  );
};

ImageCropperViewport.displayName = 'ImageCropperViewport';
