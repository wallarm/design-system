import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  cropImage,
  type ImageCrop,
  type ImageCropperZoomReason,
} from '@wallarm-org/behaviors';
import {
  ImageCropperFrame,
  ImageCropperGrid,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperSelection,
  ImageCropperViewport,
} from '@wallarm-org/behaviors/react';
import { LANDSCAPE, PORTRAIT } from './fixtures/images';
import { Minus, Plus } from './icons';

const meta = {
  title: 'Behaviors/Primitives/ImageCropper',
  component: ImageCropperRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ImageCropperRoot>;

export default meta;

const format = (crop: ImageCrop | null) =>
  crop
    ? `x ${crop.x.toFixed(1)}, y ${crop.y.toFixed(1)}, ${crop.width.toFixed(1)} × ${crop.height.toFixed(1)}`
    : 'no crop';

/** Drag the image, or focus it and press the arrows: the crop below moves. Press + or - (or scroll) to zoom; the crop's size shrinks or grows. The grid draws the thirds. */
export const Basic: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);

  const handleCropChange = (next: ImageCrop | null) => setCrop(next);

  return (
    <ImageCropperRoot data-testid='cropper' onCropChange={handleCropChange}>
      <ImageCropperFrame>
        <ImageCropperViewport>
          <ImageCropperImage src={PORTRAIT} alt='' />
          <ImageCropperSelection>
            <ImageCropperGrid>
              <span />
              <span />
              <span />
              <span />
            </ImageCropperGrid>
          </ImageCropperSelection>
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output>{format(crop)}</output>
    </ImageCropperRoot>
  );
};

/** A 16:9 frame over a wide image. Drag left or right: the crop moves across the full width at the full height. */
export const AspectRatio: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);

  const handleCropChange = (next: ImageCrop | null) => setCrop(next);

  return (
    <ImageCropperRoot data-testid='cropper' aspectRatio={16 / 9} onCropChange={handleCropChange}>
      <ImageCropperFrame>
        <ImageCropperViewport>
          <ImageCropperImage src={LANDSCAPE} alt='' />
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output>{format(crop)}</output>
    </ImageCropperRoot>
  );
};

/** Press Zoom in and Zoom out, or scroll over the image: both follow one `zoom`, from 1 to 4. Press Lock zoom, then try again: `details.cancel()` refuses every zoom. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [zoom, setZoom] = useState(1.5);
  const [locked, setLocked] = useState(false);
  const [reason, setReason] = useState('none yet');

  const handleZoomChange = (next: number, details: ChangeDetails<ImageCropperZoomReason>) => {
    setReason(details.reason);
    if (locked) details.cancel();
    else setZoom(next);
  };
  const handleZoomOut = () => {
    if (!locked) setZoom(value => Math.max(1, Math.round((value - 0.5) * 10) / 10));
  };
  const handleZoomIn = () => {
    if (!locked) setZoom(value => Math.min(4, Math.round((value + 0.5) * 10) / 10));
  };
  const handleLock = () => setLocked(value => !value);

  return (
    <>
      <ImageCropperRoot
        data-testid='cropper'
        zoom={zoom}
        minZoom={1}
        maxZoom={4}
        onZoomChange={handleZoomChange}
      >
        <ImageCropperFrame>
          <ImageCropperViewport>
            <ImageCropperImage src={PORTRAIT} alt='' />
            <ImageCropperSelection />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>
      <div>
        <button type='button' aria-label='Zoom out' disabled={locked} onClick={handleZoomOut}>
          <Minus />
        </button>
        <output>Zoom {zoom.toFixed(1)}</output>
        <button type='button' aria-label='Zoom in' disabled={locked} onClick={handleZoomIn}>
          <Plus />
        </button>
        <button type='button' aria-pressed={locked} onClick={handleLock}>
          Lock zoom
        </button>
      </div>
      <output>Last zoom request: {reason}</output>
    </>
  );
};

/** `defaultZoom={2}` starts zoomed in, uncontrolled, and `maxZoom={3}` stops the wheel and the + key at 3. Press Next image: a new `src` goes back to zoom 2. */
export const DefaultZoom: StoryFn<typeof meta> = () => {
  const [src, setSrc] = useState(PORTRAIT);
  const [crop, setCrop] = useState<ImageCrop | null>(null);

  const handleCropChange = (next: ImageCrop | null) => setCrop(next);
  const handleNext = () => setSrc(current => (current === PORTRAIT ? LANDSCAPE : PORTRAIT));

  return (
    <ImageCropperRoot
      data-testid='cropper'
      defaultZoom={2}
      maxZoom={3}
      onCropChange={handleCropChange}
    >
      <ImageCropperFrame>
        <ImageCropperViewport>
          <ImageCropperImage src={src} alt='' />
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output>{format(crop)}</output>
      <button type='button' onClick={handleNext}>
        Next image
      </button>
    </ImageCropperRoot>
  );
};

/** The image fails to load: the root's `data-state` is `error`, the crop is `null`, and the selection has `aria-disabled` and no tab stop. */
export const BrokenImage: StoryFn<typeof meta> = () => {
  const [crop, setCrop] = useState<ImageCrop | null>(null);

  const handleCropChange = (next: ImageCrop | null) => setCrop(next);

  return (
    <ImageCropperRoot data-testid='cropper' onCropChange={handleCropChange}>
      <ImageCropperFrame>
        <ImageCropperViewport>
          <ImageCropperImage src='/does-not-exist.png' alt='' />
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropperFrame>
      <output>{format(crop)}</output>
    </ImageCropperRoot>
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
    <>
      <ImageCropperRoot key={version} data-testid='cropper' onCropChange={handleCropChange}>
        <ImageCropperFrame>
          <ImageCropperViewport>
            <ImageCropperImage src={PORTRAIT} alt='' />
            <ImageCropperSelection />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>
      <div>
        <button type='button' disabled={!crop} onClick={handleSave}>
          Save image
        </button>
        <button type='button' onClick={handleReset}>
          Reset
        </button>
      </div>
      {result && <img data-testid='cropper-result' src={result} alt='Saved crop' />}
    </>
  );
};
