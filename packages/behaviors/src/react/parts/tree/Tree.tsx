import { type ComponentProps, createContext, useContext } from 'react';

import { devError } from '#dev';

import { tree } from '../../../primitives/tree/treePrimitive';
import { createParts } from '../../createParts';

const parts = createParts(tree, {
  root: 'div',
  item: 'div',
  row: 'div',
  toggle: 'button',
  group: 'div',
  checkbox: 'div',
});
const ItemPart = parts.Item;
const RowPart = parts.Row;
const TogglePart = parts.Toggle;
const GroupPart = parts.Group;
const CheckboxPart = parts.Checkbox;

/** @experimental */
export interface TreeItemContextValue {
  value: string;
  branch?: boolean;
  disabled?: boolean;
  selectable?: boolean;
}

// The enclosing Item: its parts take its key and flags, a nested Item takes it as its parent.
const ItemContext = createContext<TreeItemContextValue | null>(null);

/**
 * Unstyled Tree parts on the behaviors kernel; published from `./react` as `Tree<Part>`.
 * @stable
 */
export const { Root } = parts;

/**
 * A `role="treeitem"`: its Row, and for a `branch` a Toggle and a Group of nested Items. Its parent
 * is the Item it's nested in.
 * @stable
 */
export function Item(props: Omit<ComponentProps<typeof ItemPart>, 'parent'>) {
  const parent = useContext(ItemContext);
  const { value, branch, disabled, selectable } = props;
  return (
    <ItemContext value={{ value, branch, disabled, selectable }}>
      <ItemPart {...props} parent={parent?.value ?? null} />
    </ItemContext>
  );
}
Item.displayName = 'TreeItem';

type Own<P> = Omit<P, 'value' | 'branch' | 'disabled' | 'selectable'>;

function useItem(part: string): TreeItemContextValue {
  const item = useContext(ItemContext);
  if (!item) throw devError('WDS-B026', `[behaviors] Tree${part} must be inside <TreeItem>`);
  return item;
}

/**
 * The item's own row (not its subtree): what it shows, what typeahead matches, where a click presses.
 * @stable
 */
export function Row(props: Own<ComponentProps<typeof RowPart>>) {
  return <RowPart {...props} {...useItem('Row')} />;
}
Row.displayName = 'TreeRow';

/**
 * A `button` (`tabIndex=-1`) opening and closing the item's branch; name it with `aria-label`. In
 * flat mode it's `aria-hidden` (Right and Left open and close), needs no name, and a click focuses
 * its row.
 * @stable
 */
export function Toggle(props: Own<ComponentProps<typeof TogglePart>>) {
  return <TogglePart {...props} {...useItem('Toggle')} />;
}
Toggle.displayName = 'TreeToggle';

/**
 * The `role="group"` of nested Items; `inert` and `data-state="closed"` while the branch is closed.
 * @stable
 */
export function Group(props: Own<ComponentProps<typeof GroupPart>>) {
  return <GroupPart {...props} {...useItem('Group')} />;
}
Group.displayName = 'TreeGroup';

/**
 * The item's check box, pressed to check. Nested mode: a `role="checkbox"` tab stop after its row
 * (as components/TreeView's), checked by Space. Flat mode: `aria-hidden` and not focusable;
 * the treeitem carries `aria-checked` and Space on it checks.
 * @stable
 */
export function Checkbox(props: Own<ComponentProps<typeof CheckboxPart>>) {
  return <CheckboxPart {...props} {...useItem('Checkbox')} />;
}
Checkbox.displayName = 'TreeCheckbox';

/**
 * `select(state, api)` of the enclosing Tree Root (`expanded`, `api.checkedOf(state, key)`, …).
 * @stable
 */
export const useTreeState = parts.useRoot;

/**
 * The enclosing Item's `value`, `branch`, `disabled` and `selectable`, or `null` outside one.
 * @stable
 */
export const useTreeItem = () => useContext(ItemContext);
