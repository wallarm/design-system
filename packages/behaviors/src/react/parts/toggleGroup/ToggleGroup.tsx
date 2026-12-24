import type { ComponentProps } from 'react';

import { toggleGroup } from '../../../primitives/toggleGroup/toggleGroupPrimitive';
import { createParts } from '../../createParts';
import { useToolbarScope } from '../../RovingScopeContext';

const parts = createParts(toggleGroup, { root: 'div', item: 'button', 'item-icon': 'span' });
const RootPart = parts.Root;

/**
 * Unstyled ToggleGroup parts on the behaviors kernel; published from `./react` as `ToggleGroup<Part>`
 * (`ToggleGroupItemIcon`: an icon inside an item, hidden from screen readers, `mirror` flips it in
 * right-to-left text).
 * @stable
 */
export const { Item, ItemIcon } = parts;

/**
 * The toggle group. Inside a `ToolbarRoot` its items join the toolbar's one tab stop and arrows
 * on their own (UI SDK), with no `ToolbarItem` around them; `scope={null}` (or the older
 * `rovingFocus={false}` with `ToolbarItem asChild` items) keeps it out.
 * @stable
 */
export function Root(props: ComponentProps<typeof RootPart>) {
  const around = useToolbarScope();
  const joins = props.scope === undefined && props.rovingFocus !== false;
  return <RootPart {...props} scope={joins ? around : props.scope} />;
}
Root.displayName = 'ToggleGroupRoot';
/**
 * `select(state, api)` of the enclosing ToggleGroup Root (e.g. its `value`, for a pressed look).
 * @stable
 */
export const useToggleGroupState = parts.useRoot;
