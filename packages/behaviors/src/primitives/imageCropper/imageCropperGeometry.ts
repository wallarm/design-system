// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
/**
 * Image cropper geometry in source pixels (R186). The crop is a rect of the image's own pixels,
 * as floats, whose size is always `fullCrop / zoom`; `zoom` is stored exactly by the caller.
 * Zag's viewport-px paint (DS look) is derived from it by `paint`, the inverse of DS's closed
 * form (`ImageCropper.tsx:110-119`).
 *
 * Ported from UI SDK `image-cropper-geometry.ts`: `fullCrop` (`largest` + `centered`) and
 * `cropAt` (`centered`). The rest is written fresh from Zag's behavior and cited per function;
 * `coverSize` is DS `getCropperGeometry` (our own code).
 */
import type { ImageCrop } from '../../image/cropImage';

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };

/** Behavior: Zag `zoomStep` default (image-cropper.props). */
export const ZOOM_STEP = 0.1;
/** Behavior: Zag `MIN_PINCH_DISTANCE` (machine.mjs handlePinchMove). */
export const MIN_PINCH_DISTANCE = 1;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The viewport that covers `frame` at the source aspect: DS `getCropperGeometry().viewport`. */
export function coverSize(natural: Size, frame: Size): Size {
  const scale = Math.max(frame.width / natural.width, frame.height / natural.height);
  return { width: natural.width * scale, height: natural.height * scale };
}

/** A box of `size` centred on `center`, kept inside the image (UI SDK `centered`). */
function centered(size: Size, center: Point, natural: Size): ImageCrop {
  return {
    x: clamp(center.x - size.width / 2, 0, Math.max(0, natural.width - size.width)),
    y: clamp(center.y - size.height / 2, 0, Math.max(0, natural.height - size.height)),
    width: size.width,
    height: size.height,
  };
}

/** The largest centred crop of `aspect` (zoom 1), UI SDK `largest` + `centered`, unrounded. */
export function fullCrop(natural: Size, aspect: number): ImageCrop {
  const width = Math.min(natural.width, natural.height * aspect);
  return centered(
    { width, height: width / aspect },
    { x: natural.width / 2, y: natural.height / 2 },
    natural,
  );
}

/** The crop at `zoom` (size `fullCrop / zoom`) centred on `center`, kept inside the image. */
export function cropAt(natural: Size, aspect: number, zoom: number, center: Point): ImageCrop {
  const full = fullCrop(natural, aspect);
  return centered({ width: full.width / zoom, height: full.height / zoom }, center, natural);
}

/** Keeps the crop inside the image. Behavior: Zag `clampOffset`, fixed branch (crop.mjs:329-345). */
export function clampCrop(crop: ImageCrop, natural: Size): ImageCrop {
  return {
    x: clamp(crop.x, 0, Math.max(0, natural.width - crop.width)),
    y: clamp(crop.y, 0, Math.max(0, natural.height - crop.height)),
    width: crop.width,
    height: crop.height,
  };
}

/** The crop at `nextZoom` with `anchor`, unclamped: the anchor keeps its place in the crop. */
function scaleAbout(crop: ImageCrop, full: ImageCrop, nextZoom: number, anchor: Point): ImageCrop {
  const width = full.width / nextZoom;
  const height = full.height / nextZoom;
  return {
    x: anchor.x - (anchor.x - crop.x) * (width / crop.width),
    y: anchor.y - (anchor.y - crop.y) * (height / crop.height),
    width,
    height,
  };
}

/**
 * The crop at `nextZoom`, keeping the source point `anchor` still, clamped inside the image.
 * Behavior: Zag `updateZoom` (machine.mjs:509-512) in source px. Zag clamps only on zoom-out;
 * a zoom-in about an anchor inside the crop stays inside, so the clamp is a no-op there.
 */
export function zoomAbout(
  crop: ImageCrop,
  natural: Size,
  aspect: number,
  nextZoom: number,
  anchor: Point,
): ImageCrop {
  return clampCrop(scaleAbout(crop, fullCrop(natural, aspect), nextZoom, anchor), natural);
}

/** The crop moved by `delta` viewport px, with the image following the pointer. `scale` is source px per viewport px at zoom 1. */
function moved(crop: ImageCrop, delta: Point, scale: number, zoom: number): ImageCrop {
  return {
    x: crop.x - (delta.x * scale) / zoom,
    y: crop.y - (delta.y * scale) / zoom,
    width: crop.width,
    height: crop.height,
  };
}

/**
 * The crop after the image moves `delta` viewport px, clamped. Behavior: Zag `updatePanOffset`
 * (machine.mjs:388-405) and `nudgePan` (:604-618): offset + delta, then `clampOffset`.
 */
export function panBy(
  crop: ImageCrop,
  natural: Size,
  delta: Point,
  scale: number,
  zoom: number,
): ImageCrop {
  return clampCrop(moved(crop, delta, scale, zoom), natural);
}

/**
 * One pinch move in Zag's order (machine.mjs:509-530): the anchor stays still under `nextZoom`
 * and the image moves by `panDelta` viewport px, both unclamped, then one clamp. Composing
 * `zoomAbout` and `panBy` would clamp twice. Covers the pan-only case `nextZoom === zoom`.
 */
export function pinchStep(
  crop: ImageCrop,
  natural: Size,
  aspect: number,
  zoom: number,
  nextZoom: number,
  anchor: Point,
  panDelta: Point,
  scale: number,
): ImageCrop {
  const full = fullCrop(natural, aspect);
  const zoomed = nextZoom === zoom ? crop : scaleAbout(crop, full, nextZoom, anchor);
  return clampCrop(moved(zoomed, panDelta, scale, nextZoom), natural);
}

/**
 * The DS paint in viewport px: the cover viewport, the fixed selection centred in it, and the
 * image offset of `transform: matrix(zoom,0,0,zoom,offset.x,offset.y)`. The inverse of DS's
 * source-rect closed form (`ImageCropper.tsx:110-119`).
 */
export function paint(
  crop: ImageCrop,
  zoom: number,
  natural: Size,
  frame: Size,
): { viewport: Size; selection: ImageCrop; offset: Point } {
  const viewport = coverSize(natural, frame);
  const s = natural.width / viewport.width;
  const selection = {
    x: (viewport.width - frame.width) / 2,
    y: (viewport.height - frame.height) / 2,
    width: frame.width,
    height: frame.height,
  };
  return {
    viewport,
    selection,
    offset: {
      x: selection.x - viewport.width / 2 - zoom * (crop.x / s - viewport.width / 2),
      y: selection.y - viewport.height / 2 - zoom * (crop.y / s - viewport.height / 2),
    },
  };
}

/** The source point under `point` (viewport px, from the viewport's top left). */
export function viewportToSource(
  point: Point,
  crop: ImageCrop,
  zoom: number,
  natural: Size,
  frame: Size,
): Point {
  const viewport = coverSize(natural, frame);
  const perPx = natural.width / viewport.width / zoom;
  return {
    x: crop.x + (point.x - (viewport.width - frame.width) / 2) * perPx,
    y: crop.y + (point.y - (viewport.height - frame.height) / 2) * perPx,
  };
}

/** ±`ZOOM_STEP`, clamped. Behavior: Zag `updateZoom` delta branch (machine.mjs:483-486). */
export function stepZoom(zoom: number, direction: 1 | -1, min: number, max: number): number {
  return clamp(zoom + ZOOM_STEP * direction, min, max);
}

/** Behavior: Zag pinch curve (machine.mjs:478-482, :562-570): scale clamped to [0.5, 2], squared. */
export function pinchZoom(
  zoom: number,
  distance: number,
  lastDistance: number,
  min: number,
  max: number,
): number {
  if (!(lastDistance > 0)) return zoom;
  const scale =
    Math.abs(distance - lastDistance) > MIN_PINCH_DISTANCE ? distance / lastDistance : 1;
  return clamp(zoom * clamp(scale, 0.5, 2) ** 2, min, max);
}

/**
 * How far an arrow key moves the image, in viewport px, or `null` when not handled.
 * Behavior: Zag `getNudgeStep` / `getKeyboardMoveDelta` (crop.mjs:484-507): 1, Shift 10,
 * Ctrl/Meta 50; Alt+arrow is unhandled. In `rtl`, Left and Right swap (OB-IC14).
 */
export function nudge(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>,
  rtl: boolean,
): Point | null {
  if (event.altKey) return null;
  const step = event.ctrlKey || event.metaKey ? 50 : event.shiftKey ? 10 : 1;
  const side = rtl ? -step : step;
  switch (event.key) {
    case 'ArrowRight':
      return { x: side, y: 0 };
    case 'ArrowLeft':
      return { x: -side, y: 0 };
    case 'ArrowDown':
      return { x: 0, y: step };
    case 'ArrowUp':
      return { x: 0, y: -step };
    default:
      return null;
  }
}

/** The selection slider values, DS `ImageCropper.tsx:132-142`; the DS loading fallback for `null`. */
export function selectionValues(
  crop: ImageCrop | null,
  natural: Size | null,
  zoom: number,
): { now: number; max: number; text: string } {
  const percent = Math.round(zoom * 100);
  if (!crop || !natural) {
    return { now: 0, max: 0, text: `Image position X 0, Y 0 pixels. Zoom ${percent}%.` };
  }
  const hRange = Math.max(0, natural.width - crop.width);
  const vRange = Math.max(0, natural.height - crop.height);
  return {
    now: Math.max(0, Math.round(hRange >= vRange ? crop.x : crop.y)),
    max: Math.round(Math.max(hRange, vRange)),
    text: `Image position X ${Math.max(0, Math.round(crop.x))}, Y ${Math.max(0, Math.round(crop.y))} pixels. Zoom ${percent}%.`,
  };
}

/** The root `aria-description`. Behavior: Zag `previewDescription` (connect.mjs:20-26), rect rounded. */
export function rootDescription(zoom: number, selection: ImageCrop | null): string {
  if (!selection) return 'Image cropper preview loading';
  const { x, y, width, height } = selection;
  return `Image cropper preview, ${zoom.toFixed(2)}x zoom, 0 degrees rotation. Crop positioned at ${Math.round(x)}px from the left and ${Math.round(y)}px from the top with a size of ${Math.round(width)}px by ${Math.round(height)}px.`;
}
