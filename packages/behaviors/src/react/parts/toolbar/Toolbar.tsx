import { type ComponentProps, useId } from 'react';
import { toolbar } from '../../../primitives/toolbar/toolbarPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(toolbar, { root: 'div', item: 'button', separator: 'div' });
const ItemPart = parts.Item;

/**
 * Unstyled Toolbar parts on the behaviors kernel; published from `./react` as `Toolbar<Part>`.
 * @stable
 */
export const { Root, Separator } = parts;

/**
 * A toolbar control (a `button`, or any focusable element through `asChild`). Its roving key is
 * `value` when given (a wrapped toggle item passes its own), else an id of its own.
 * @stable
 */
export function Item(props: ComponentProps<typeof ItemPart>) {
  const own = useId();
  return <ItemPart {...props} value={props.value ?? own} />;
}
Item.displayName = 'ToolbarItem';

/**
 * `select(state, api)` of the enclosing Toolbar Root (e.g. its `orientation`); `undefined` outside one.
 * @stable
 */
export const useToolbarState = parts.useRoot;
