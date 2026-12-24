import { useRef, useState } from 'react';

import { cropImage, type ImageCrop } from '@wallarm-org/behaviors';
import { ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { PORTRAIT } from '../../../../components/ImageCropper/stories/fixtures';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// Pick a region of a 200 × 300 portrait, then cut it out with cropImage. The region is in the
// image's own pixels, and the image shows at its natural size, so the outline sits on the region.

const meta = {
  title: 'Behaviors/Examples/Utilities/Image',
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;

const root = 'flex flex-col items-center gap-16';
const row = 'flex items-start gap-24';
const frame = 'relative overflow-hidden rounded-12 bg-bg-surface-2';
const picture = 'block h-300 w-200 select-none';
// The region outline: image pixels are physical, so `left` and `top`, not logical sides.
const outline = 'pointer-events-none absolute border-2 border-border-brand';
const result = 'block max-h-300 max-w-200 rounded-12 border border-border-primary';
const empty =
  'flex h-120 w-200 items-center justify-center rounded-12 border border-dashed border-border-primary text-sm text-text-secondary';
const column = 'flex flex-col items-start gap-8';
const note = 'text-sm text-text-secondary';
const group = 'flex items-center gap-4';
// The DS ToggleButton look, keyed on the `data-state="on"` the item writes.
const item = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  'overlay border-1 border-border-primary bg-component-outline-button-bg text-text-primary not-focus:shadow-xs',
  'hover:overlay-states-primary-hover focus-visible:ring-focus-primary active:overlay-states-primary-pressed',
  'data-[state=on]:overlay-states-brand-active data-[state=on]:border-border-brand data-[state=on]:text-text-brand',
);
const primaryButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);

const regions: Record<string, { label: string; crop: ImageCrop; outline: string }> = {
  face: {
    label: 'Face',
    crop: { x: 40, y: 56, width: 120, height: 120 },
    outline: 'left-40 top-56 h-120 w-120',
  },
  top: {
    label: 'Top half',
    crop: { x: 0, y: 0, width: 200, height: 150 },
    outline: 'left-0 top-0 h-150 w-200',
  },
  whole: {
    label: 'Whole image',
    crop: { x: 0, y: 0, width: 200, height: 300 },
    outline: 'left-0 top-0 h-300 w-200',
  },
};

interface Cropped {
  url: string;
  label: string;
}

/**
 * Face is chosen: its square is outlined on the photo. Press Crop: `cropImage` cuts that square out
 * of the shown `<img>` and the 120 × 120 PNG appears on the right. Choose Top half or Whole image,
 * then press Crop again: the result takes that region's size.
 */
export const Basic: StoryFn = () => {
  const image = useRef<HTMLImageElement>(null);
  const [region, setRegion] = useState('face');
  const [cropped, setCropped] = useState<Cropped | null>(null);
  const chosen = regions[region] ?? regions.face;

  const handleRegionChange = (next: string | null) => {
    if (next) setRegion(next);
  };
  const handleCrop = async () => {
    if (!image.current || !chosen) return;
    const blob = await cropImage(image.current, chosen.crop);
    if (cropped) URL.revokeObjectURL(cropped.url);
    const { width, height } = chosen.crop;
    setCropped(
      blob ? { url: URL.createObjectURL(blob), label: `${blob.type}, ${width} × ${height}` } : null,
    );
  };

  return (
    <div data-testid='crop-image' className={root}>
      <ToggleGroupRoot
        aria-label='Region'
        value={region}
        deselectable={false}
        onValueChange={handleRegionChange}
        className={group}
      >
        {Object.entries(regions).map(([value, { label }]) => (
          <ToggleGroupItem key={value} value={value} className={item}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <div className={row}>
        <div className={frame}>
          <img ref={image} src={PORTRAIT} alt='A portrait' className={picture} />
          <span data-testid='crop-image-outline' className={cn(outline, chosen?.outline)} />
        </div>
        <div className={column}>
          {cropped ? (
            <img
              data-testid='crop-image-result'
              src={cropped.url}
              alt='The cropped region'
              className={result}
            />
          ) : (
            <div className={empty}>No crop yet</div>
          )}
          <output data-testid='crop-image-output' className={note}>
            {cropped ? cropped.label : 'Press Crop'}
          </output>
        </div>
      </div>
      <button
        type='button'
        data-testid='crop-image-crop'
        onClick={handleCrop}
        className={primaryButton}
      >
        Crop
      </button>
    </div>
  );
};
