import { toggleGroup } from '../../../primitives/toggleGroup/toggleGroupPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(toggleGroup, { root: 'div', item: 'button', 'item-icon': 'span' });

/**
 * Unstyled ToggleGroup parts on the behaviors kernel; published from `./react` as `ToggleGroup<Part>`
 * (`ToggleGroupItemIcon`: an icon inside an item, hidden from screen readers, `mirror` flips it in
 * right-to-left text).
 * @stable
 */
export const { Root, Item, ItemIcon } = parts;
/**
 * `select(state, api)` of the enclosing ToggleGroup Root (e.g. its `value`, for a pressed look).
 * @stable
 */
export const useToggleGroupState = parts.useRoot;
