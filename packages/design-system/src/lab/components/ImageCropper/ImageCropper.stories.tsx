import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import {
  LANDSCAPE,
  PORTRAIT,
  TALL_BANDS,
  WIDE_BANDS,
} from '../../../components/ImageCropper/stories/fixtures';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { FileUpload, FileUploadError, FileUploadTrigger, useFilePreviewUrl } from '../FileUpload';
import { Slider, SliderControl, SliderThumb } from '../Slider';
import {
  cropImage,
  ImageCropper,
  type ImageCropperCrop,
  ImageCropperGrid,
  ImageCropperImage,
  type ImageCropperProps,
  ImageCropperSelection,
  ImageCropperViewport,
} from './index';

const DESCRIPTION = [
  'The lab ImageCropper (behaviors `imageCropper` primitive: UI SDK frame-mode state, Zag numbers and ARIA) above, the DS `ImageCropper` story (Ark / Zag) below, in the same state.',
  'Select part of an image by moving and zooming it inside a fixed frame. The frame follows `aspectRatio` and preserves the source proportions. `onCropChange` reports the crop in source pixels (`null` while there is no image); pass it to `cropImage(source, crop, { width, height })` for a Blob at the exact output size. Compose the lab Slider on the controlled `zoom`, the lab FileUpload for choosing a file, and your own Save action. All processing runs in the browser; the consumer owns uploading.',
  'Preview rounding is visual only: the saved image is rectangular. Remote images need `crossOrigin="anonymous"` on ImageCropperImage and server CORS permission for canvas export; local files, Blobs and object URLs also work. Size the preview with width classes. Arrow keys pan, Shift accelerates, and +/− zoom.',
  'API differences (`image-cropper-api`): `aspectRatio` replaces `outputSize`; `onCropChange` + `cropImage` replace `ImageCropperContext` / `getCroppedImage`; `onZoomChange(zoom, details)` can veto with `details.cancel()`; Reset is a remount (no `api.reset()`). Named fixes (OB-IC*) are listed in `lab/components/ImageCropper/API.md`: pinch zoom works, a wheel during a pan zooms, a horizontal-only wheel does nothing, `pointercancel` ends a pan, and the root no longer forces `dir="ltr"`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ImageCropper',
  component: ImageCropper,
  subcomponents: {
    ImageCropperViewport,
    ImageCropperImage,
    ImageCropperSelection,
    ImageCropperGrid,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: { minZoom: 1, maxZoom: 4 },
  argTypes: {
    aspectRatio: { control: 'number' },
    minZoom: { control: 'number' },
    maxZoom: { control: 'number' },
    defaultZoom: { control: 'number' },
    zoom: { control: false },
    onZoomChange: { control: false },
    onCropChange: { control: false },
    children: { control: false },
    ref: { control: false },
  },
} satisfies Meta<typeof ImageCropper>;

export default meta;

type Story = StoryFn<ImageCropperProps>;

const DS_OUTPUT = { width: 256, height: 256 };

const label = 'text-xs text-text-secondary mb-8';
const OPEN_ERROR = 'This image could not be opened. Choose another file.';
const EXPORT_ERROR = 'The image could not be exported. Try a local image file.';

/** A small rounded preview like the avatar design; the saved square is 256 × 256 pixels. */
export const Avatar: Story = args => {
  const [cropperKey, setCropperKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
  const [result, setResult] = useState<File | null>(null);
  const [error, setError] = useState('');
  const resultUrl = useFilePreviewUrl(result);

  const handleZoomChange = (value: number) => setZoom(value);
  const handleCropChange = (value: ImageCropperCrop | null) => setCrop(value);
  const handleImageLoad = () => setError('');
  const handleImageError = () => setError(OPEN_ERROR);
  const handleSliderChange = ([value]: number[]) => {
    if (value !== undefined) setZoom(value);
  };
  const handleSave = async () => {
    if (!crop) return;
    try {
      const blob = await cropImage(PORTRAIT, crop, { width: 256, height: 256 });
      if (blob) {
        setResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setError('');
      } else {
        setError(EXPORT_ERROR);
      }
    } catch {
      setError(EXPORT_ERROR);
    }
  };
  const handleReset = () => {
    setCropperKey(value => value + 1);
    setZoom(1);
  };
  // DS: Avatar (from components/ImageCropper/ImageCropper.stories.tsx) with outputSize={DS_OUTPUT} minZoom={args.minZoom} maxZoom={args.maxZoom}
  const [dsResult, setDsResult] = useState<File | null>(null);
  const [dsError, setDsError] = useState('');
  const dsResultUrl = DS.useFilePreviewUrl(dsResult);
  function clearError() {
    setDsError('');
  }
  function showOpenError() {
    setDsError('This image could not be opened. Choose another file.');
  }
  async function saveCrop(getCroppedImage: () => Promise<Blob | null>) {
    try {
      const blob = await getCroppedImage();
      if (blob) {
        setDsResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setDsError('');
      } else {
        setDsError('The image could not be exported. Try a local image file.');
      }
    } catch {
      setDsError('The image could not be exported. Try a local image file.');
    }
  }

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <ImageCropper
            key={cropperKey}
            {...args}
            aspectRatio={1}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            onCropChange={handleCropChange}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <ImageCropperViewport className='w-[100px] rounded-[32px]'>
              <ImageCropperImage
                src={PORTRAIT}
                alt='Image to crop'
                onLoad={handleImageLoad}
                onError={handleImageError}
              />
              <ImageCropperSelection aria-label='Crop image'>
                <ImageCropperGrid />
              </ImageCropperSelection>
            </ImageCropperViewport>
            <Slider
              data-testid='cropper-zoom'
              className='w-full'
              value={[zoom]}
              min={args.minZoom ?? 1}
              max={args.maxZoom ?? 4}
              step={0.1}
              disabled={crop === null}
              onValueChange={handleSliderChange}
            >
              <SliderControl>
                <SliderThumb aria-label='Zoom image' />
              </SliderControl>
            </Slider>
            <div className='flex items-center gap-8'>
              <Button data-testid='cropper-save' disabled={crop === null} onClick={handleSave}>
                Save image
              </Button>
              <Button variant='secondary' color='neutral' onClick={handleReset}>
                Reset
              </Button>
            </div>
          </ImageCropper>
          {error && (
            <p role='alert' className='text-sm text-text-danger'>
              {error}
            </p>
          )}
          {resultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={resultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={resultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 256 × 256
              </a>
            </div>
          )}
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <DS.ImageCropper
            outputSize={DS_OUTPUT}
            minZoom={args.minZoom}
            maxZoom={args.maxZoom}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <DS.ImageCropperViewport className='w-[100px] rounded-[32px]'>
              <DS.ImageCropperImage
                src={PORTRAIT}
                alt='Image to crop'
                onLoad={clearError}
                onError={showOpenError}
              />
              <DS.ImageCropperSelection aria-label='Crop image'>
                <DS.ImageCropperGrid />
              </DS.ImageCropperSelection>
            </DS.ImageCropperViewport>
            <DS.ImageCropperContext>
              {api => (
                <>
                  <DS.Slider
                    data-testid='cropper-zoom'
                    className='w-full'
                    value={[api.zoom]}
                    min={args.minZoom ?? 1}
                    max={args.maxZoom ?? 4}
                    step={0.1}
                    disabled={!api.ready}
                    onValueChange={([value]) => {
                      if (value !== undefined) api.setZoom(value);
                    }}
                  >
                    <DS.SliderControl>
                      <DS.SliderThumb aria-label='Zoom image' />
                    </DS.SliderControl>
                  </DS.Slider>
                  <div className='flex items-center gap-8'>
                    <DS.Button
                      data-testid='cropper-save'
                      disabled={!api.ready}
                      onClick={() => saveCrop(api.getCroppedImage)}
                    >
                      Save image
                    </DS.Button>
                    <DS.Button variant='secondary' color='neutral' onClick={() => api.reset()}>
                      Reset
                    </DS.Button>
                  </div>
                </>
              )}
            </DS.ImageCropperContext>
          </DS.ImageCropper>
          {dsError && (
            <p role='alert' className='text-sm text-text-danger'>
              {dsError}
            </p>
          )}
          {dsResultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={dsResultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={dsResultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download {DS_OUTPUT.width} × {DS_OUTPUT.height}
              </a>
            </div>
          )}
        </div>
      </div>
    </DS.VStack>
  );
};

/** Wide source and output: a 600 × 300 image is cropped to a 320 × 180 result. */
export const Landscape: Story = args => {
  const [cropperKey, setCropperKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
  const [result, setResult] = useState<File | null>(null);
  const [error, setError] = useState('');
  const resultUrl = useFilePreviewUrl(result);

  const handleZoomChange = (value: number) => setZoom(value);
  const handleCropChange = (value: ImageCropperCrop | null) => setCrop(value);
  const handleImageLoad = () => setError('');
  const handleImageError = () => setError(OPEN_ERROR);
  const handleSliderChange = ([value]: number[]) => {
    if (value !== undefined) setZoom(value);
  };
  const handleSave = async () => {
    if (!crop) return;
    try {
      const blob = await cropImage(LANDSCAPE, crop, { width: 320, height: 180 });
      if (blob) {
        setResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setError('');
      } else {
        setError(EXPORT_ERROR);
      }
    } catch {
      setError(EXPORT_ERROR);
    }
  };
  const handleReset = () => {
    setCropperKey(value => value + 1);
    setZoom(1);
  };
  // DS: Landscape (from components/ImageCropper/ImageCropper.stories.tsx) with outputSize={DS_OUTPUT} minZoom={args.minZoom} maxZoom={args.maxZoom}
  const [dsResult, setDsResult] = useState<File | null>(null);
  const [dsError, setDsError] = useState('');
  const dsResultUrl = DS.useFilePreviewUrl(dsResult);
  function clearError() {
    setDsError('');
  }
  function showOpenError() {
    setDsError('This image could not be opened. Choose another file.');
  }
  async function saveCrop(getCroppedImage: () => Promise<Blob | null>) {
    try {
      const blob = await getCroppedImage();
      if (blob) {
        setDsResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setDsError('');
      } else {
        setDsError('The image could not be exported. Try a local image file.');
      }
    } catch {
      setDsError('The image could not be exported. Try a local image file.');
    }
  }

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <ImageCropper
            key={cropperKey}
            {...args}
            aspectRatio={320 / 180}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            onCropChange={handleCropChange}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <ImageCropperViewport className='w-[280px] rounded-12'>
              <ImageCropperImage
                src={LANDSCAPE}
                alt='Image to crop'
                onLoad={handleImageLoad}
                onError={handleImageError}
              />
              <ImageCropperSelection aria-label='Crop image'>
                <ImageCropperGrid />
              </ImageCropperSelection>
            </ImageCropperViewport>
            <Slider
              data-testid='cropper-zoom'
              className='w-full'
              value={[zoom]}
              min={args.minZoom ?? 1}
              max={args.maxZoom ?? 4}
              step={0.1}
              disabled={crop === null}
              onValueChange={handleSliderChange}
            >
              <SliderControl>
                <SliderThumb aria-label='Zoom image' />
              </SliderControl>
            </Slider>
            <div className='flex items-center gap-8'>
              <Button data-testid='cropper-save' disabled={crop === null} onClick={handleSave}>
                Save image
              </Button>
              <Button variant='secondary' color='neutral' onClick={handleReset}>
                Reset
              </Button>
            </div>
          </ImageCropper>
          {error && (
            <p role='alert' className='text-sm text-text-danger'>
              {error}
            </p>
          )}
          {resultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={resultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={resultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 320 × 180
              </a>
            </div>
          )}
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <DS.ImageCropper
            minZoom={args.minZoom}
            maxZoom={args.maxZoom}
            outputSize={{ width: 320, height: 180 }}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <DS.ImageCropperViewport className='w-[280px] rounded-12'>
              <DS.ImageCropperImage
                src={LANDSCAPE}
                alt='Image to crop'
                onLoad={clearError}
                onError={showOpenError}
              />
              <DS.ImageCropperSelection aria-label='Crop image'>
                <DS.ImageCropperGrid />
              </DS.ImageCropperSelection>
            </DS.ImageCropperViewport>
            <DS.ImageCropperContext>
              {api => (
                <>
                  <DS.Slider
                    data-testid='cropper-zoom'
                    className='w-full'
                    value={[api.zoom]}
                    min={args.minZoom ?? 1}
                    max={args.maxZoom ?? 4}
                    step={0.1}
                    disabled={!api.ready}
                    onValueChange={([value]) => {
                      if (value !== undefined) api.setZoom(value);
                    }}
                  >
                    <DS.SliderControl>
                      <DS.SliderThumb aria-label='Zoom image' />
                    </DS.SliderControl>
                  </DS.Slider>
                  <div className='flex items-center gap-8'>
                    <DS.Button
                      data-testid='cropper-save'
                      disabled={!api.ready}
                      onClick={() => saveCrop(api.getCroppedImage)}
                    >
                      Save image
                    </DS.Button>
                    <DS.Button variant='secondary' color='neutral' onClick={() => api.reset()}>
                      Reset
                    </DS.Button>
                  </div>
                </>
              )}
            </DS.ImageCropperContext>
          </DS.ImageCropper>
          {dsError && (
            <p role='alert' className='text-sm text-text-danger'>
              {dsError}
            </p>
          )}
          {dsResultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={dsResultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={dsResultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 320 × 180
              </a>
            </div>
          )}
        </div>
      </div>
    </DS.VStack>
  );
};

/** The lab FileUpload owns picking and validation; useFilePreviewUrl releases the local object URL. */
export const WithFileUpload: Story = args => {
  const [cropperKey, setCropperKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<File | null>(null);
  const [error, setError] = useState('');
  const src = useFilePreviewUrl(files[0]) ?? PORTRAIT;
  const resultUrl = useFilePreviewUrl(result);

  const handleZoomChange = (value: number) => setZoom(value);
  const handleCropChange = (value: ImageCropperCrop | null) => setCrop(value);
  const handleImageLoad = () => setError('');
  const handleImageError = () => setError(OPEN_ERROR);
  const handleSliderChange = ([value]: number[]) => {
    if (value !== undefined) setZoom(value);
  };
  const handleSave = async () => {
    if (!crop) return;
    try {
      // The picked File itself when there is one (R189), else the fixture URL.
      const blob = await cropImage(files[0] ?? src, crop, { width: 256, height: 256 });
      if (blob) {
        setResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setError('');
      } else {
        setError(EXPORT_ERROR);
      }
    } catch {
      setError(EXPORT_ERROR);
    }
  };
  const handleReset = () => {
    setCropperKey(value => value + 1);
    setZoom(1);
  };
  const handleFilesChange = (next: File[]) => {
    setFiles(next);
    setResult(null);
  };
  // DS: WithFileUpload (from components/ImageCropper/ImageCropper.stories.tsx) with outputSize={DS_OUTPUT} minZoom={args.minZoom} maxZoom={args.maxZoom}
  const [dsFiles, setDsFiles] = useState<File[]>([]);
  const [dsResult, setDsResult] = useState<File | null>(null);
  const [dsError, setDsError] = useState('');
  const dsSrc = DS.useFilePreviewUrl(dsFiles[0]);
  const dsResultUrl = DS.useFilePreviewUrl(dsResult);
  function clearError() {
    setDsError('');
  }
  function showOpenError() {
    setDsError('This image could not be opened. Choose another file.');
  }
  async function saveCrop(getCroppedImage: () => Promise<Blob | null>) {
    try {
      const blob = await getCroppedImage();
      if (blob) {
        setDsResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setDsError('');
      } else {
        setDsError('The image could not be exported. Try a local image file.');
      }
    } catch {
      setDsError('The image could not be exported. Try a local image file.');
    }
  }
  function handleDsFilesChange(next: File[]) {
    setDsFiles(next);
    setDsResult(null);
  }

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <ImageCropper
            key={cropperKey}
            {...args}
            aspectRatio={1}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            onCropChange={handleCropChange}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <ImageCropperViewport className='w-[280px] rounded-12'>
              <ImageCropperImage
                src={src}
                alt='Image to crop'
                onLoad={handleImageLoad}
                onError={handleImageError}
              />
              <ImageCropperSelection aria-label='Crop image'>
                <ImageCropperGrid />
              </ImageCropperSelection>
            </ImageCropperViewport>
            <Slider
              data-testid='cropper-zoom'
              className='w-full'
              value={[zoom]}
              min={args.minZoom ?? 1}
              max={args.maxZoom ?? 4}
              step={0.1}
              disabled={crop === null}
              onValueChange={handleSliderChange}
            >
              <SliderControl>
                <SliderThumb aria-label='Zoom image' />
              </SliderControl>
            </Slider>
            <div className='flex items-center gap-8'>
              <Button data-testid='cropper-save' disabled={crop === null} onClick={handleSave}>
                Save image
              </Button>
              <Button variant='secondary' color='neutral' onClick={handleReset}>
                Reset
              </Button>
            </div>
          </ImageCropper>
          <FileUpload
            value={files}
            onValueChange={handleFilesChange}
            accept='image/png,image/jpeg,image/webp'
            maxFileSize={10 * 1024 * 1024}
            data-testid='cropper-upload'
          >
            <FileUploadTrigger variant='secondary' color='neutral'>
              Select file
            </FileUploadTrigger>
            <FileUploadError />
          </FileUpload>
          {error && (
            <p role='alert' className='text-sm text-text-danger'>
              {error}
            </p>
          )}
          {resultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={resultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={resultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 256 × 256
              </a>
            </div>
          )}
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <DS.ImageCropper
            outputSize={DS_OUTPUT}
            minZoom={args.minZoom}
            maxZoom={args.maxZoom}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <DS.ImageCropperViewport className='w-[280px] rounded-12'>
              <DS.ImageCropperImage
                src={dsSrc ?? PORTRAIT}
                alt='Image to crop'
                onLoad={clearError}
                onError={showOpenError}
              />
              <DS.ImageCropperSelection aria-label='Crop image'>
                <DS.ImageCropperGrid />
              </DS.ImageCropperSelection>
            </DS.ImageCropperViewport>
            <DS.ImageCropperContext>
              {api => (
                <>
                  <DS.Slider
                    data-testid='cropper-zoom'
                    className='w-full'
                    value={[api.zoom]}
                    min={args.minZoom ?? 1}
                    max={args.maxZoom ?? 4}
                    step={0.1}
                    disabled={!api.ready}
                    onValueChange={([value]) => {
                      if (value !== undefined) api.setZoom(value);
                    }}
                  >
                    <DS.SliderControl>
                      <DS.SliderThumb aria-label='Zoom image' />
                    </DS.SliderControl>
                  </DS.Slider>
                  <div className='flex items-center gap-8'>
                    <DS.Button
                      data-testid='cropper-save'
                      disabled={!api.ready}
                      onClick={() => saveCrop(api.getCroppedImage)}
                    >
                      Save image
                    </DS.Button>
                    <DS.Button variant='secondary' color='neutral' onClick={() => api.reset()}>
                      Reset
                    </DS.Button>
                  </div>
                </>
              )}
            </DS.ImageCropperContext>
          </DS.ImageCropper>
          <DS.FileUpload
            value={dsFiles}
            onValueChange={handleDsFilesChange}
            accept='image/png,image/jpeg,image/webp'
            maxFileSize={10 * 1024 * 1024}
            data-testid='cropper-upload'
          >
            <DS.FileUploadTrigger variant='secondary' color='neutral'>
              Select file
            </DS.FileUploadTrigger>
            <DS.FileUploadError />
          </DS.FileUpload>
          {dsError && (
            <p role='alert' className='text-sm text-text-danger'>
              {dsError}
            </p>
          )}
          {dsResultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={dsResultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={dsResultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download {DS_OUTPUT.width} × {DS_OUTPUT.height}
              </a>
            </div>
          )}
        </div>
      </div>
    </DS.VStack>
  );
};

/** The parent can accept or reject zoom changes; the image and the slider follow its value. */
export const Controlled: Story = args => {
  const [cropperKey, setCropperKey] = useState(0);
  const [zoom, setZoom] = useState(1.5);
  const [locked, setLocked] = useState(false);
  const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
  const [result, setResult] = useState<File | null>(null);
  const [error, setError] = useState('');
  const resultUrl = useFilePreviewUrl(result);

  const handleZoomChange = (value: number) => {
    if (!locked) setZoom(value);
  };
  const handleCropChange = (value: ImageCropperCrop | null) => setCrop(value);
  const handleImageLoad = () => setError('');
  const handleImageError = () => setError(OPEN_ERROR);
  // DS routes the slider through `api.setZoom`, so the lock holds it too.
  const handleSliderChange = ([value]: number[]) => {
    if (value !== undefined && !locked) setZoom(value);
  };
  const handleSave = async () => {
    if (!crop) return;
    try {
      const blob = await cropImage(PORTRAIT, crop, { width: 256, height: 256 });
      if (blob) {
        setResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setError('');
      } else {
        setError(EXPORT_ERROR);
      }
    } catch {
      setError(EXPORT_ERROR);
    }
  };
  // DS `api.reset()` asks `onZoomChange` for the initial zoom; the lock rejects it and Zag keeps
  // the zoom and the offset, so a locked Reset changes nothing.
  const handleReset = () => {
    if (locked) return;
    setCropperKey(value => value + 1);
    setZoom(1.5);
  };
  const handleToggleLock = () => setLocked(value => !value);
  // DS: Controlled (from components/ImageCropper/ImageCropper.stories.tsx) with outputSize={DS_OUTPUT} minZoom={args.minZoom} maxZoom={args.maxZoom}
  const [dsZoom, setDsZoom] = useState(1.5);
  const [dsLocked, setDsLocked] = useState(false);
  const [dsResult, setDsResult] = useState<File | null>(null);
  const [dsError, setDsError] = useState('');
  const dsResultUrl = DS.useFilePreviewUrl(dsResult);
  function handleDsZoomChange(value: number) {
    if (!dsLocked) setDsZoom(value);
  }
  function toggleLock() {
    setDsLocked(value => !value);
  }
  function clearError() {
    setDsError('');
  }
  function showOpenError() {
    setDsError('This image could not be opened. Choose another file.');
  }
  async function saveCrop(getCroppedImage: () => Promise<Blob | null>) {
    try {
      const blob = await getCroppedImage();
      if (blob) {
        setDsResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setDsError('');
      } else {
        setDsError('The image could not be exported. Try a local image file.');
      }
    } catch {
      setDsError('The image could not be exported. Try a local image file.');
    }
  }

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col items-center gap-16'>
          <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
            <ImageCropper
              key={cropperKey}
              {...args}
              aspectRatio={1}
              zoom={zoom}
              onZoomChange={handleZoomChange}
              onCropChange={handleCropChange}
              data-testid='cropper'
              className='flex flex-col items-center gap-24'
            >
              <ImageCropperViewport className='w-[280px] rounded-12'>
                <ImageCropperImage
                  src={PORTRAIT}
                  alt='Image to crop'
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
                <ImageCropperSelection aria-label='Crop image'>
                  <ImageCropperGrid />
                </ImageCropperSelection>
              </ImageCropperViewport>
              <Slider
                data-testid='cropper-zoom'
                className='w-full'
                value={[zoom]}
                min={args.minZoom ?? 1}
                max={args.maxZoom ?? 4}
                step={0.1}
                disabled={crop === null}
                onValueChange={handleSliderChange}
              >
                <SliderControl>
                  <SliderThumb aria-label='Zoom image' />
                </SliderControl>
              </Slider>
              <div className='flex items-center gap-8'>
                <Button data-testid='cropper-save' disabled={crop === null} onClick={handleSave}>
                  Save image
                </Button>
                <Button variant='secondary' color='neutral' onClick={handleReset}>
                  Reset
                </Button>
              </div>
            </ImageCropper>
            {error && (
              <p role='alert' className='text-sm text-text-danger'>
                {error}
              </p>
            )}
            {resultUrl && (
              <div className='flex flex-col items-center gap-8'>
                <img
                  data-testid='cropper-result'
                  src={resultUrl}
                  alt='Saved crop'
                  className='max-h-[200px] max-w-full object-contain'
                />
                <a
                  href={resultUrl}
                  download='cropped-image.png'
                  className='text-sm text-text-link-default'
                >
                  Download 256 × 256
                </a>
              </div>
            )}
          </div>
          <Button
            variant='secondary'
            color='neutral'
            data-testid='cropper-lock-zoom'
            onClick={handleToggleLock}
          >
            {locked ? 'Unlock zoom' : 'Lock zoom'}
          </Button>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex flex-col items-center gap-16'>
          <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
            <DS.ImageCropper
              outputSize={DS_OUTPUT}
              minZoom={args.minZoom}
              maxZoom={args.maxZoom}
              zoom={dsZoom}
              onZoomChange={handleDsZoomChange}
              data-testid='cropper'
              className='flex flex-col items-center gap-24'
            >
              <DS.ImageCropperViewport className='w-[280px] rounded-12'>
                <DS.ImageCropperImage
                  src={PORTRAIT}
                  alt='Image to crop'
                  onLoad={clearError}
                  onError={showOpenError}
                />
                <DS.ImageCropperSelection aria-label='Crop image'>
                  <DS.ImageCropperGrid />
                </DS.ImageCropperSelection>
              </DS.ImageCropperViewport>
              <DS.ImageCropperContext>
                {api => (
                  <>
                    <DS.Slider
                      data-testid='cropper-zoom'
                      className='w-full'
                      value={[api.zoom]}
                      min={args.minZoom ?? 1}
                      max={args.maxZoom ?? 4}
                      step={0.1}
                      disabled={!api.ready}
                      onValueChange={([value]) => {
                        if (value !== undefined) api.setZoom(value);
                      }}
                    >
                      <DS.SliderControl>
                        <DS.SliderThumb aria-label='Zoom image' />
                      </DS.SliderControl>
                    </DS.Slider>
                    <div className='flex items-center gap-8'>
                      <DS.Button
                        data-testid='cropper-save'
                        disabled={!api.ready}
                        onClick={() => saveCrop(api.getCroppedImage)}
                      >
                        Save image
                      </DS.Button>
                      <DS.Button variant='secondary' color='neutral' onClick={() => api.reset()}>
                        Reset
                      </DS.Button>
                    </div>
                  </>
                )}
              </DS.ImageCropperContext>
            </DS.ImageCropper>
            {dsError && (
              <p role='alert' className='text-sm text-text-danger'>
                {dsError}
              </p>
            )}
            {dsResultUrl && (
              <div className='flex flex-col items-center gap-8'>
                <img
                  data-testid='cropper-result'
                  src={dsResultUrl}
                  alt='Saved crop'
                  className='max-h-[200px] max-w-full object-contain'
                />
                <a
                  href={dsResultUrl}
                  download='cropped-image.png'
                  className='text-sm text-text-link-default'
                >
                  Download {DS_OUTPUT.width} × {DS_OUTPUT.height}
                </a>
              </div>
            )}
          </div>
          <DS.Button
            variant='secondary'
            color='neutral'
            data-testid='cropper-lock-zoom'
            onClick={toggleLock}
          >
            {dsLocked ? 'Unlock zoom' : 'Lock zoom'}
          </DS.Button>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Color bands make source proportions and the exact exported selection easy to verify. */
export const Geometry: Story = args => {
  const [cropperKey, setCropperKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
  const [alternate, setAlternate] = useState(false);
  const [result, setResult] = useState<File | null>(null);
  const [error, setError] = useState('');
  const resultUrl = useFilePreviewUrl(result);
  const src = alternate ? TALL_BANDS : WIDE_BANDS;

  const handleZoomChange = (value: number) => setZoom(value);
  const handleCropChange = (value: ImageCropperCrop | null) => setCrop(value);
  const handleImageLoad = () => setError('');
  const handleImageError = () => setError(OPEN_ERROR);
  const handleSliderChange = ([value]: number[]) => {
    if (value !== undefined) setZoom(value);
  };
  const handleSave = async () => {
    if (!crop) return;
    try {
      const blob = await cropImage(src, crop, { width: 64, height: 64 });
      if (blob) {
        setResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setError('');
      } else {
        setError(EXPORT_ERROR);
      }
    } catch {
      setError(EXPORT_ERROR);
    }
  };
  const handleReset = () => {
    setCropperKey(value => value + 1);
    setZoom(1);
  };
  const handleSwitchSource = () => setAlternate(value => !value);
  // DS: Geometry (from components/ImageCropper/ImageCropper.stories.tsx) with outputSize={DS_OUTPUT} minZoom={args.minZoom} maxZoom={args.maxZoom}
  const [dsResult, setDsResult] = useState<File | null>(null);
  const [dsError, setDsError] = useState('');
  const [dsAlternate, setDsAlternate] = useState(false);
  const dsResultUrl = DS.useFilePreviewUrl(dsResult);
  function clearError() {
    setDsError('');
  }
  function showOpenError() {
    setDsError('This image could not be opened. Choose another file.');
  }
  async function saveCrop(getCroppedImage: () => Promise<Blob | null>) {
    try {
      const blob = await getCroppedImage();
      if (blob) {
        setDsResult(new File([blob], 'cropped-image.png', { type: blob.type }));
        setDsError('');
      } else {
        setDsError('The image could not be exported. Try a local image file.');
      }
    } catch {
      setDsError('The image could not be exported. Try a local image file.');
    }
  }
  function toggleSource() {
    setDsAlternate(value => !value);
  }

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <ImageCropper
            key={cropperKey}
            {...args}
            aspectRatio={1}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            onCropChange={handleCropChange}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <ImageCropperViewport className='w-[100px] rounded-[32px]'>
              <ImageCropperImage
                src={src}
                alt='Image to crop'
                onLoad={handleImageLoad}
                onError={handleImageError}
              />
              <ImageCropperSelection aria-label='Crop image'>
                <ImageCropperGrid />
              </ImageCropperSelection>
            </ImageCropperViewport>
            <Slider
              data-testid='cropper-zoom'
              className='w-full'
              value={[zoom]}
              min={args.minZoom ?? 1}
              max={args.maxZoom ?? 4}
              step={0.1}
              disabled={crop === null}
              onValueChange={handleSliderChange}
            >
              <SliderControl>
                <SliderThumb aria-label='Zoom image' />
              </SliderControl>
            </Slider>
            <div className='flex items-center gap-8'>
              <Button data-testid='cropper-save' disabled={crop === null} onClick={handleSave}>
                Save image
              </Button>
              <Button variant='secondary' color='neutral' onClick={handleReset}>
                Reset
              </Button>
            </div>
          </ImageCropper>
          <Button data-testid='cropper-replace' onClick={handleSwitchSource}>
            Switch source orientation
          </Button>
          {error && (
            <p role='alert' className='text-sm text-text-danger'>
              {error}
            </p>
          )}
          {resultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={resultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={resultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 64 × 64
              </a>
            </div>
          )}
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>
          <DS.ImageCropper
            minZoom={args.minZoom}
            maxZoom={args.maxZoom}
            outputSize={{ width: 64, height: 64 }}
            data-testid='cropper'
            className='flex flex-col items-center gap-24'
          >
            <DS.ImageCropperViewport className='w-[100px] rounded-[32px]'>
              <DS.ImageCropperImage
                src={dsAlternate ? TALL_BANDS : WIDE_BANDS}
                alt='Image to crop'
                onLoad={clearError}
                onError={showOpenError}
              />
              <DS.ImageCropperSelection aria-label='Crop image'>
                <DS.ImageCropperGrid />
              </DS.ImageCropperSelection>
            </DS.ImageCropperViewport>
            <DS.ImageCropperContext>
              {api => (
                <>
                  <DS.Slider
                    data-testid='cropper-zoom'
                    className='w-full'
                    value={[api.zoom]}
                    min={args.minZoom ?? 1}
                    max={args.maxZoom ?? 4}
                    step={0.1}
                    disabled={!api.ready}
                    onValueChange={([value]) => {
                      if (value !== undefined) api.setZoom(value);
                    }}
                  >
                    <DS.SliderControl>
                      <DS.SliderThumb aria-label='Zoom image' />
                    </DS.SliderControl>
                  </DS.Slider>
                  <div className='flex items-center gap-8'>
                    <DS.Button
                      data-testid='cropper-save'
                      disabled={!api.ready}
                      onClick={() => saveCrop(api.getCroppedImage)}
                    >
                      Save image
                    </DS.Button>
                    <DS.Button variant='secondary' color='neutral' onClick={() => api.reset()}>
                      Reset
                    </DS.Button>
                  </div>
                </>
              )}
            </DS.ImageCropperContext>
          </DS.ImageCropper>
          <DS.Button data-testid='cropper-replace' onClick={toggleSource}>
            Switch source orientation
          </DS.Button>
          {dsError && (
            <p role='alert' className='text-sm text-text-danger'>
              {dsError}
            </p>
          )}
          {dsResultUrl && (
            <div className='flex flex-col items-center gap-8'>
              <img
                data-testid='cropper-result'
                src={dsResultUrl}
                alt='Saved crop'
                className='max-h-[200px] max-w-full object-contain'
              />
              <a
                href={dsResultUrl}
                download='cropped-image.png'
                className='text-sm text-text-link-default'
              >
                Download 64 × 64
              </a>
            </div>
          )}
        </div>
      </div>
    </DS.VStack>
  );
};
