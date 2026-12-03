import { toggleGroup } from '../../../primitives/toggleGroup/toggleGroupPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(toggleGroup, { root: 'div', item: 'button' });

/** Unstyled ToggleGroup parts on the behaviors kernel; published from `./react` as `ToggleGroup<Part>`. */
export const { Root, Item } = parts;
/** `select(state, api)` of the enclosing ToggleGroup Root (e.g. its `value`, for a pressed look). */
export const useToggleGroupState = parts.useRoot;
