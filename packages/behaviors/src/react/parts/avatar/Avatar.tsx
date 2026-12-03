import { avatar } from '../../../primitives/avatar/avatarPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(avatar, { root: null, image: 'img', fallback: 'span' });

/**
 * Unstyled Avatar parts on the behaviors kernel; published from `./react` as `Avatar<Part>`. `Root`
 * renders no element (the DS root keeps a consumer's `data-slot`), so bring your own.
 */
export const { Root, Image, Fallback } = parts;
/** `select(state, api)` of the enclosing Avatar Root (e.g. its `status`). */
export const useAvatarState = parts.useRoot;
