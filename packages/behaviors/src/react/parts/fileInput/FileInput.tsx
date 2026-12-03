// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

import { fileInput } from '../../../primitives/fileInput/fileInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(fileInput, {
  root: 'div',
  'hidden-input': 'input',
  trigger: 'button',
  dropzone: 'div',
});

/**
 * Unstyled FileInput parts on the behaviors kernel; published from `./react` as `FileInput<Part>`.
 * @stable
 */
export const { Root, HiddenInput, Trigger, Dropzone } = parts;
/**
 * `select(state, api)` of the enclosing FileInput Root (e.g. its `value`, `rejected`).
 * @stable
 */
export const useFileInputState = parts.useRoot;
