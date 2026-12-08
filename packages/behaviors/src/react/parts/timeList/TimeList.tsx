import { timeList } from '../../../primitives/timeList/timeListPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(timeList, {
  root: null,
  control: 'div',
  list: 'div',
  option: 'div',
});

/**
 * Unstyled TimeList parts on the behaviors kernel; published from `./react` as `TimeListRoot` (no
 * element: the options), `TimeListControl` (around the input's segments and the list: focus
 * opens it, its keys drive it), `TimeListList` (the `listbox`) and `TimeListOption` (one time, by
 * `value`). Spread `api.anchorAttrs(state)` on the focused segment.
 * @experimental
 */
export const { Root, Control, List, Option } = parts;

/**
 * `select(state, api)` of the enclosing TimeList Root, like `api.options(state)` to render the
 * options or `api.anchorAttrs(state)` for the focused segment.
 * @experimental
 */
export const useTimeListState = parts.useRoot;
