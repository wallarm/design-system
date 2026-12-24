// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ComponentProps, useState } from 'react';

import type { ChangeDetails } from '../../../kernel/types';
import {
  type ImageCropperZoomReason,
  imageCropper,
} from '../../../primitives/imageCropper/imageCropperPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(imageCropper, {
  root: 'div',
  frame: 'div',
  viewport: 'div',
  image: 'img',
  selection: 'div',
  grid: 'div',
});

export type ImageCropperRootProps = Omit<ComponentProps<typeof parts.Root>, 'requests'>;

/**
 * The ImageCropper root. A controlled zoom request bumps a request counter (React state) in the
 * same event as the owner's `onZoomChange`, so both land in one commit and the transaction settles
 * there, accepted or rejected (R195). A store write would not do: `useSyncExternalStore` renders
 * it in the sync lane, a commit ahead of the owner's continuous-lane wheel or pointer update.
 * @stable
 */
export function ImageCropperRoot(props: ImageCropperRootProps) {
  const [requests, setRequests] = useState(0);
  const { zoom, onZoomChange } = props;
  const handleZoomChange = (next: number, details: ChangeDetails<ImageCropperZoomReason>) => {
    if (zoom !== undefined) setRequests(count => count + 1);
    onZoomChange?.(next, details);
  };
  return <parts.Root {...props} requests={requests} onZoomChange={handleZoomChange} />;
}

ImageCropperRoot.displayName = 'ImageCropperRoot';

/**
 * Unstyled ImageCropper parts on the behaviors kernel; published from `./react`. Compose a Frame
 * around the Viewport, with the Image (its `src` a plain attribute) and the Selection inside it.
 * @stable
 */
export const {
  Frame: ImageCropperFrame,
  Viewport: ImageCropperViewport,
  Image: ImageCropperImage,
  Selection: ImageCropperSelection,
  Grid: ImageCropperGrid,
} = parts;
/**
 * `select(state, api)` of the enclosing ImageCropper Root (e.g. `api.getCrop()`).
 * @experimental
 */
export const useImageCropperState = parts.useRoot;
