// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { toggle } from '../../../primitives/toggle/togglePrimitive';
import { createParts } from '../../createParts';

const parts = createParts(toggle, { root: 'button', icon: 'span' });

/**
 * Unstyled Toggle parts on the behaviors kernel; published from `./react` as `ToggleRoot` (a
 * `<button aria-pressed>` that never submits) and `ToggleIcon` (an icon inside it, hidden from
 * screen readers; `mirror` flips it in right-to-left text; an icon-only toggle needs an `aria-label`).
 * @stable
 */
export const { Root, Icon } = parts;
/**
 * `select(state, api)` of the enclosing Toggle Root (e.g. its `pressed`, for a pressed look).
 * @stable
 */
export const useToggleState = parts.useRoot;
