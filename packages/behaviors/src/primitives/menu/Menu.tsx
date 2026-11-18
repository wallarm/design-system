import { type ComponentProps, createContext, useContext, useId } from 'react';
import { createParts } from '../../react/createParts';
import {
  type LayerParent,
  LayerParentContext,
  useLayerParent,
} from '../../react/LayerParentContext';
import { menu } from './menuPrimitive';

const parts = createParts(menu, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  item: 'div',
  'item-group': 'div',
  'item-group-label': 'div',
  separator: 'div',
});
const ItemGroupPart = parts.ItemGroup;
const ItemGroupLabelPart = parts.ItemGroupLabel;

/**
 * Unstyled Menu parts on the behaviors kernel; published from `./react` as `Menu<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 */
export const { Root, Trigger, Positioner, Item, Separator } = parts;
/** `select(state, api)` of the enclosing menu Root (e.g. its `open` or `highlighted`). */
export const useMenuState = parts.useRoot;

export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/** The menu. A popup opened from inside it, like a tooltip, nests in its layer. */
export function Content(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  return (
    <LayerParentContext value={layer ?? parent}>
      <parts.Content {...props} parentLayer={parent} />
    </LayerParentContext>
  );
}
Content.displayName = 'MenuContent';

// The enclosing ItemGroup's key, which its ItemGroupLabel's id is built from.
const GroupKey = createContext<string | undefined>(undefined);

/** A `role="group"` of items, labelled by its ItemGroupLabel. */
export function ItemGroup(props: ComponentProps<typeof ItemGroupPart>) {
  const own = useId();
  const key = props.value ?? own;
  return (
    <GroupKey value={key}>
      <ItemGroupPart {...props} value={key} />
    </GroupKey>
  );
}
ItemGroup.displayName = 'MenuItemGroup';

/** The name of the enclosing ItemGroup. */
export function ItemGroupLabel(props: ComponentProps<typeof ItemGroupLabelPart>) {
  const key = useContext(GroupKey);
  return <ItemGroupLabelPart {...props} value={props.value ?? key} />;
}
ItemGroupLabel.displayName = 'MenuItemGroupLabel';
