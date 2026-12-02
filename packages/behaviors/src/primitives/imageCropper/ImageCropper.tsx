// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createParts } from '../../react/createParts';
import { imageCropper } from './imageCropperPrimitive';

const parts = createParts(imageCropper, {
  root: 'div',
  frame: 'div',
  viewport: 'div',
  image: 'img',
  selection: 'div',
  grid: 'div',
});

/**
 * Unstyled ImageCropper parts on the behaviors kernel; published from `./react`. Compose a Frame
 * around the Viewport, with the Image (its `src` a plain attribute) and the Selection inside it.
 */
export const {
  Root: ImageCropperRoot,
  Frame: ImageCropperFrame,
  Viewport: ImageCropperViewport,
  Image: ImageCropperImage,
  Selection: ImageCropperSelection,
  Grid: ImageCropperGrid,
} = parts;
/** `select(state, api)` of the enclosing ImageCropper Root (e.g. `api.getCrop()`). */
export const useImageCropperState = parts.useRoot;
