import { type ComponentProps, createContext, useContext } from 'react';
import { createParts } from '../../react/createParts';
import { treeView } from './treeViewPrimitive';

const parts = createParts(treeView, {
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

export interface TreeViewItemContextValue {
  value: string;
  branch?: boolean;
  disabled?: boolean;
  selectable?: boolean;
}

// The enclosing Item: its parts take its key and flags, a nested Item takes it as its parent.
const ItemContext = createContext<TreeViewItemContextValue | null>(null);

/** Unstyled TreeView parts on the behaviors kernel; published from `./react` as `TreeView<Part>`. */
export const { Root } = parts;

/**
 * A `role="treeitem"`: its Row, and for a `branch` a Toggle and a Group of nested Items. Its parent
 * is the Item it's nested in.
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
Item.displayName = 'TreeViewItem';

type Own<P> = Omit<P, 'value' | 'branch' | 'disabled' | 'selectable'>;

function useItem(part: string): TreeViewItemContextValue {
  const item = useContext(ItemContext);
  if (!item) throw new Error(`[behaviors] TreeView${part} must be inside <TreeViewItem>`);
  return item;
}

/** The item's own row (not its subtree): what it shows, what typeahead matches, where a click presses. */
export function Row(props: Own<ComponentProps<typeof RowPart>>) {
  return <RowPart {...props} {...useItem('Row')} />;
}
Row.displayName = 'TreeViewRow';

/** A `button` (`tabIndex=-1`) opening and closing the item's branch; name it with `aria-label`. */
export function Toggle(props: Own<ComponentProps<typeof TogglePart>>) {
  return <TogglePart {...props} {...useItem('Toggle')} />;
}
Toggle.displayName = 'TreeViewToggle';

/** The `role="group"` of nested Items; `inert` and `data-state="closed"` while the branch is closed. */
export function Group(props: Own<ComponentProps<typeof GroupPart>>) {
  return <GroupPart {...props} {...useItem('Group')} />;
}
Group.displayName = 'TreeViewGroup';

/** The item's check box (`aria-hidden`; the treeitem carries `aria-checked`), pressed to check. */
export function Checkbox(props: Own<ComponentProps<typeof CheckboxPart>>) {
  return <CheckboxPart {...props} {...useItem('Checkbox')} />;
}
Checkbox.displayName = 'TreeViewCheckbox';

/** `select(state, api)` of the enclosing TreeView Root (`expanded`, `api.checkedOf(state, key)`, …). */
export const useTreeViewState = parts.useRoot;

/** The enclosing Item's `value`, `branch`, `disabled` and `selectable`, or `null` outside one. */
export const useTreeViewItem = () => useContext(ItemContext);
