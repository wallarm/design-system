import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { type ChangeDetails, cropImage, type ImageCrop } from '@wallarm-org/behaviors';
import {
  ImageCropperFrame,
  ImageCropperGrid,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperSelection,
  ImageCropperViewport,
  SliderControl,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from '@wallarm-org/behaviors/react';
import { LANDSCAPE, PORTRAIT } from '../../components/ImageCropper/stories/fixtures';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  sliderRangeClasses,
  sliderThumbClasses,
  sliderTrackClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/ImageCropper',
  component: ImageCropperRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ImageCropperRoot>;

export default meta;

// The DS ImageCropper look. It has no recipe, so these are the DS parts' own token classes, except the focus ring
// (`components/ImageCropper/ImageCropperViewport.tsx`, `ImageCropperImage.tsx`,
// `ImageCropperSelection.tsx`, `ImageCropperGrid.tsx`).
const root = 'flex w-304 flex-col items-center gap-24';
const frame = 'relative w-280 max-w-full overflow-hidden rounded-12 bg-bg-surface-2';
const viewport =
  'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing';
const image =
  'block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible';
// The frame clips an outer ring, so the DS selection insets it.
const selection = cn(focusRingClasses, 'focus-visible:ring-inset');
const grid = 'pointer-events-none absolute inset-0';
const vertical = 'absolute inset-y-0 border-s border-border-primary/60';
const horizontal = 'absolute inset-x-0 border-t border-border-primary/60';
const note = 'text-sm text-text-secondary';
const actions = 'flex items-center gap-8';
const primaryButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const secondaryButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
// The DS Slider look from its recipes; the thumbs sit in a box inset by half the 12px thumb.
const sliderControl =
  'relative flex w-full items-center py-8 cursor-pointer data-disabled:opacity-50';
const sliderRange = cn(
  sliderRangeClasses,
  'absolute start-[var(--slider-range-start)] end-[calc(100%-var(--slider-range-end))]',
);
const sliderBox = 'absolute inset-y-0 inset-x-6 flex items-center';
const sliderThumb = cn(
  sliderThumbClasses,
  'absolute start-[var(--slider-thumb-position)] -translate-x-1/2',
);

const format = (crop: ImageCrop | null) =>
  crop
    ? `x ${crop.x.toFixed(1)}, y ${crop.y.toFixed(1)}, ${crop.width.toFixed(1)} × ${crop.height.toFixed(1)}`
    : 'no crop';

/** Drag the image, or focus it and press the arrows: the crop below moves. Press + or - (or scroll) to zoom; the crop's size shrinks or grows. */
export const Basic: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);
  const handleCropChange = (next: ImageCrop | null) => setCrop(next);
  return (
    <ImageCropperRoot data-testid='cropper' onCropChange={handleCropChange} className={root}>
      <ImageCropperFrame className={frame}>
        <ImageCropperViewport className={viewport}>
          <ImageCropperImage src={PORTRAIT} alt='' className={image} />
          <ImageCropperSelection className={selection}>
            <ImageCropperGrid className={grid}>
              <span className={cn(vertical, 'start-1/3')} />
              <span className={cn(vertical, 'start-2/3')} />
              <span className={cn(horizontal, 'top-1/3')} />
              <span className={cn(horizontal, 'top-2/3')} />
            </ImageCropperGrid>
          </ImageCropperSelection>
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output data-testid='cropper-output' className={note}>
        {format(crop)}
      </output>
    </ImageCropperRoot>
  );
};

/** A 16:9 frame over a wide image. Drag left or right: the crop moves across the full width at the full height. */
export const AspectRatio: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);
  const handleCropChange = (next: ImageCrop | null) => setCrop(next);
  return (
    <ImageCropperRoot
      data-testid='cropper'
      aspectRatio={16 / 9}
      onCropChange={handleCropChange}
      className={root}
    >
      <ImageCropperFrame className={frame}>
        <ImageCropperViewport className={viewport}>
          <ImageCropperImage src={LANDSCAPE} alt='' className={image} />
          <ImageCropperSelection className={selection} />
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output data-testid='cropper-output' className={note}>
        {format(crop)}
      </output>
    </ImageCropperRoot>
  );
};

/** Drag the Zoom image slider, or scroll over the image: both follow one `zoom`. Press Lock zoom, then try again: nothing zooms. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [zoom, setZoom] = useState(1.5);
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const handleZoomChange = (next: number, details: ChangeDetails) => {
    if (locked) details.cancel();
    else setZoom(next);
  };
  const handleCropChange = (next: ImageCrop | null) => setReady(next !== null);
  const handleSliderChange = ([next]: number[]) => {
    if (!locked && next !== undefined) setZoom(next);
  };
  const handleLock = () => setLocked(value => !value);
  return (
    <div data-testid='cropper-controlled' className={root}>
      <ImageCropperRoot
        data-testid='cropper'
        zoom={zoom}
        minZoom={1}
        maxZoom={4}
        onZoomChange={handleZoomChange}
        onCropChange={handleCropChange}
        className={root}
      >
        <ImageCropperFrame className={frame}>
          <ImageCropperViewport className={viewport}>
            <ImageCropperImage src={PORTRAIT} alt='' className={image} />
            <ImageCropperSelection className={selection} />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>
      <SliderRoot
        data-testid='cropper-zoom'
        value={[zoom]}
        min={1}
        max={4}
        step={0.1}
        disabled={!ready}
        onValueChange={handleSliderChange}
        className='w-full'
      >
        <SliderControl className={sliderControl}>
          <SliderTrack className={sliderTrackClasses}>
            <SliderRange className={sliderRange} />
          </SliderTrack>
          <div className={sliderBox}>
            <SliderThumb index={0} aria-label='Zoom image' className={sliderThumb} />
          </div>
        </SliderControl>
      </SliderRoot>
      <div className={actions}>
        <button
          type='button'
          data-testid='cropper-lock-zoom'
          aria-pressed={locked}
          onClick={handleLock}
          className={secondaryButton}
        >
          {locked ? 'Unlock zoom' : 'Lock zoom'}
        </button>
        <output className={note}>Zoom {zoom.toFixed(1)}</output>
      </div>
    </div>
  );
};

/** Move the image, then press Save image: `cropImage` cuts the crop at 256 × 256 and the result shows below. Reset remounts the cropper, centred at zoom 1. */
export const SaveImage: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const handleCropChange = (next: ImageCrop | null) => setCrop(next);
  const handleSave = async () => {
    if (!crop) return;
    const blob = await cropImage(PORTRAIT, crop, { width: 256, height: 256 });
    if (result) URL.revokeObjectURL(result);
    setResult(blob ? URL.createObjectURL(blob) : null);
  };
  const handleReset = () => setVersion(value => value + 1);
  return (
    <div data-testid='cropper-save-image' className={root}>
      <ImageCropperRoot
        key={version}
        data-testid='cropper'
        onCropChange={handleCropChange}
        className={root}
      >
        <ImageCropperFrame className={cn(frame, 'w-100 rounded-32')}>
          <ImageCropperViewport className={viewport}>
            <ImageCropperImage src={PORTRAIT} alt='' className={image} />
            <ImageCropperSelection className={selection} />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>
      <div className={actions}>
        <button
          type='button'
          data-testid='cropper-save'
          disabled={!crop}
          onClick={handleSave}
          className={primaryButton}
        >
          Save image
        </button>
        <button type='button' onClick={handleReset} className={secondaryButton}>
          Reset
        </button>
      </div>
      {result && (
        <img
          data-testid='cropper-result'
          src={result}
          alt='Saved crop'
          className='max-h-200 max-w-full object-contain'
        />
      )}
    </div>
  );
};
