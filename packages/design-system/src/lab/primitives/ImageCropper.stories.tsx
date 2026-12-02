import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ImageCrop } from '@wallarm-org/behaviors';
import {
  ImageCropperFrame,
  ImageCropperGrid,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperSelection,
  ImageCropperViewport,
} from '@wallarm-org/behaviors/react';
import { LANDSCAPE } from '../../components/ImageCropper/stories/fixtures';

const meta = {
  title: 'Behaviors Lab/Primitives/ImageCropper',
  component: ImageCropperRoot,
  parameters: {
    docs: {
      description: {
        component:
          "Unstyled ImageCropper primitive on the behaviors kernel: UI SDK's state and lifecycle, Zag's numbers and ARIA. The image pans (pointer, touch, arrow keys) and zooms (wheel, pinch, `+`/`-`) under a fixed selection the size of the frame; the crop is reported in source pixels. The kernel owns the static inline styles (`overflow`, `touch-action`, `position`), so a touch pan works here too. Utility classes are only for readability.",
      },
    },
  },
} satisfies Meta<typeof ImageCropperRoot>;

export default meta;

const format = (crop: ImageCrop | null) =>
  crop
    ? `x ${crop.x.toFixed(1)}, y ${crop.y.toFixed(1)}, ${crop.width.toFixed(1)} × ${crop.height.toFixed(1)}`
    : 'no crop';

/** The Landscape fixture at a 1:1 frame; the emitted crop is written below it. */
export const Basic: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);
  const handleCropChange = (next: ImageCrop | null) => setCrop(next);
  return (
    <ImageCropperRoot
      data-testid='cropper'
      onCropChange={handleCropChange}
      className='flex flex-col items-center gap-12'
    >
      <ImageCropperFrame className='relative w-[240px] overflow-hidden bg-bg-surface-2'>
        <ImageCropperViewport className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'>
          <ImageCropperImage src={LANDSCAPE} alt='' className='block size-full' />
          <ImageCropperSelection className='outline outline-1 outline-border-primary'>
            <ImageCropperGrid />
          </ImageCropperSelection>
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output data-testid='cropper-output'>{format(crop)}</output>
    </ImageCropperRoot>
  );
};
