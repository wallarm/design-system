import {
  createContext,
  type FC,
  type HTMLAttributes,
  type Ref,
  useContext,
  useLayoutEffect,
  useState,
} from 'react';
import type { ChangeDetails, ChangeSource, ImageCrop } from '@wallarm-org/behaviors';
import { ImageCropperRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';

/** A region of the source image, in its own pixels (floats, never rounded). */
export type ImageCropperCrop = ImageCrop;
export type ImageCropperZoomChangeReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load';
/** Cancelable: `details.cancel()` (or not taking the value, when controlled) moves nothing. */
export type ImageCropperZoomChangeDetails = ChangeDetails<ImageCropperZoomChangeReason>;
export type ImageCropperCropChangeReason =
  | 'image-load'
  | 'image-error'
  | 'drag'
  | 'pinch'
  | 'wheel'
  | 'step-key'
  | 'zoom-key'
  | 'zoom-input'
  | 'aspect-ratio-change';
/** A notification: no `cancel()`. */
export type ImageCropperCropChangeDetails = {
  reason: ImageCropperCropChangeReason;
  event?: Event;
  source: ChangeSource;
};

export interface ImageCropperProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>,
    TestableProps {
  /** The frame's width / height (the export's aspect). Default 1; finite and above 0. */
  aspectRatio?: number;
  zoom?: number;
  /** Default 1, clamped into [minZoom, maxZoom]. */
  defaultZoom?: number;
  /** The minimum scale, relative to the image covering the frame. Default 1, at least 1. */
  minZoom?: number;
  /** Default 5. */
  maxZoom?: number;
  onZoomChange?: (zoom: number, details: ImageCropperZoomChangeDetails) => void;
  /**
   * The crop in source pixels: once per loaded image (also in the mount commit for a cached one,
   * R196), then on every pan, zoom or aspect change; `null` while there is no image. Feed it to
   * `cropImage`; `crop !== null` is the "ready to save" state.
   */
  onCropChange?: (crop: ImageCropperCrop | null, details: ImageCropperCropChangeDetails) => void;
  ref?: Ref<HTMLDivElement>;
}

type PartSlot = 'viewport' | 'selection';
type SetPartId = (slot: PartSlot, id: string | undefined) => void;

// Lab-private (conventions §12): the Viewport and Selection register a consumer `id` here, since
// the kernel parts own their ids (R199, DS `useImageCropperPartId`).
const PartIdContext = createContext<SetPartId | undefined>(undefined);

/** Registers a part's own `id` with the root for as long as the part has it. */
export const useImageCropperPartId = (slot: PartSlot, id: string | undefined) => {
  const setPartId = useContext(PartIdContext);
  useLayoutEffect(() => {
    if (id === undefined || !setPartId) return;
    setPartId(slot, id);
    return () => setPartId(slot, undefined);
  }, [setPartId, slot, id]);
};

/**
 * Client-side image crop on the behaviors `imageCropper` primitive, styled as DS
 * `components/ImageCropper`. Compose a viewport, image and selection, plus your own controls
 * (Slider on the controlled `zoom`, a Save button calling `cropImage` with the `onCropChange` crop).
 */
export const ImageCropper: FC<ImageCropperProps> = ({
  id,
  onZoomChange,
  onCropChange,
  className,
  children,
  'data-testid': testId,
  ref,
  ...props
}) => {
  const [partIds, setPartIds] = useState<Partial<Record<PartSlot, string>>>({});
  const setPartId: SetPartId = (slot, partId) =>
    setPartIds(prev => (prev[slot] === partId ? prev : { ...prev, [slot]: partId }));
  // A part's own id, else one seeded from the root id (conventions §11), else the kernel's.
  const viewportId = partIds.viewport ?? (id === undefined ? undefined : `${id}-viewport`);
  const selectionId = partIds.selection ?? (id === undefined ? undefined : `${id}-selection`);
  return (
    <ImageCropperRoot
      {...props}
      id={id}
      ref={ref}
      data-testid={testId}
      className={cn('flex min-w-0 flex-col items-center gap-24', className)}
      ids={{
        ...(viewportId !== undefined && { viewport: () => viewportId }),
        ...(selectionId !== undefined && { selection: () => selectionId }),
      }}
      // The lab reasons are the kernel's minus `imperative`, which no lab API sends (R134, R135).
      onZoomChange={
        onZoomChange &&
        ((zoom, details) => {
          if (details.reason !== 'imperative') onZoomChange(zoom, details);
        })
      }
      onCropChange={
        onCropChange &&
        ((crop, details) => {
          const { reason } = details;
          if (reason !== 'imperative') onCropChange(crop, { ...details, reason });
        })
      }
    >
      <TestIdProvider value={testId}>
        <PartIdContext value={setPartId}>{children}</PartIdContext>
      </TestIdProvider>
    </ImageCropperRoot>
  );
};

ImageCropper.displayName = 'ImageCropper';
