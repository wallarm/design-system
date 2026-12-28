// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/react/src/trigger-menu.tsx, on `createParts`. Ours: the root renders no element
// (`root: null`); its `editor` falls back to the nearest TokenInput's (upstream `EditorContext`);
// no content placement, portal container or controller entry (put `Content` in a `Portal`); a
// `List` without children renders the level's data items with `ListItems`; parts take no render
// functions, so `Empty` shows its children only while nothing matches.
import { useId } from 'react';

import { tokenInput } from '../../../primitives/tokenInput/tokenInputPrimitive';
import {
  type TriggerMenuApi,
  type TriggerMenuOptions,
  type TriggerMenuState,
  triggerMenu,
} from '../../../primitives/triggerMenu/triggerMenuPrimitive';
import {
  createPartSet,
  type PartInput,
  type PartSpec,
  type Parts,
  type PartsRoot,
  rawPart,
  useNearest,
} from '../../createParts';
import { useLayerParent } from '../../LayerParentContext';
import { type ListItemProps, ListItems, type ListParts } from '../../ListItems';

type TriggerMenuSlots = (typeof triggerMenu)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type TriggerMenuElements = { [K in keyof TriggerMenuSlots]: PartSpec };

/** @experimental */
export type TriggerMenuParts<E extends TriggerMenuElements> = Parts<
  TriggerMenuOptions,
  E,
  TriggerMenuSlots
> &
  PartsRoot<TriggerMenuState, TriggerMenuApi>;

/**
 * Trigger menu parts on the kernel `triggerMenu` primitive. `Root` without an `editor` follows the
 * nearest TokenInput's editor; a `Group` without an `id` gets one of its own (`useId`).
 * @experimental
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createTriggerMenuParts<E extends TriggerMenuElements>(
  elements: E,
): TriggerMenuParts<E> {
  const { parts, raw } = createPartSet(triggerMenu, elements);
  const RootPart = raw.root;
  function Root(props: TriggerMenuOptions & PartInput) {
    const tokens = useNearest(tokenInput);
    if (!RootPart) throw new Error('No TriggerMenu root');
    return <RootPart {...props} editor={props.editor ?? tokens?.api.editor()} />;
  }
  Root.displayName = parts.Root.displayName;
  const GroupPart = rawPart(raw, 'Group');
  function Group(props: PartInput & { id?: string }) {
    const own = useId();
    return <GroupPart {...props} id={props.id ?? own} />;
  }
  Group.displayName = parts.Group.displayName;
  const listParts: ListParts = {
    Item: rawPart(raw, 'Item'),
    Group,
    GroupLabel: rawPart(raw, 'GroupLabel'),
    Separator: rawPart(raw, 'Separator'),
  };
  const ListPart = rawPart(raw, 'List');
  // Without children, the current level's data items.
  function List(props: PartInput & { itemProps?: ListItemProps }) {
    const items = parts.useRoot((_state, api) => api.listbox.visibleData()?.list);
    const { children, itemProps, ...rest } = props;
    return (
      <ListPart {...rest}>
        {children ??
          (items ? <ListItems items={items} parts={listParts} itemProps={itemProps} /> : null)}
      </ListPart>
    );
  }
  List.displayName = parts.List.displayName;
  const EmptyPart = rawPart(raw, 'Empty');
  // Its children show only while nothing matches; rendering it keeps the menu open.
  function Empty(props: PartInput) {
    const empty = parts.useRoot((state, api) => api.internal.isEmpty(state));
    const { children, ...rest } = props;
    return <EmptyPart {...rest}>{empty ? children : null}</EmptyPart>;
  }
  Empty.displayName = parts.Empty.displayName;
  const StatusPart = rawPart(raw, 'Status');
  // Without children, it says the count and the keys itself. Gaining or losing children renders
  // a new element, as Hint does, so the text the core wrote doesn't stay next to them.
  function Status(props: PartInput) {
    const text = props.children === undefined;
    return <StatusPart key={text ? 'text' : 'children'} {...props} text={text} />;
  }
  Status.displayName = parts.Status.displayName;
  const HintPart = rawPart(raw, 'Hint');
  // Without children, it shows the hints of the arguments still to type. Ours: gaining or losing
  // children renders a new element, since React doesn't know the text the core wrote in the old one.
  function Hint(props: PartInput) {
    const text = props.children === undefined;
    return <HintPart key={text ? 'text' : 'children'} {...props} text={text} />;
  }
  Hint.displayName = parts.Hint.displayName;
  const ContentPart = rawPart(raw, 'Content');
  // Nests its layer in the overlay it renders in, like a popover around the field.
  function Content(props: PartInput) {
    const parentLayer = useLayerParent();
    return <ContentPart {...props} parentLayer={parentLayer} />;
  }
  Content.displayName = parts.Content.displayName;
  return Object.assign({}, parts, {
    Content,
    Root,
    Group,
    List,
    Empty,
    Status,
    Hint,
  });
}

const parts = createTriggerMenuParts({
  root: null,
  input: 'textarea',
  content: 'div',
  list: 'div',
  item: 'div',
  'item-icon': 'span',
  group: 'div',
  'group-label': 'div',
  separator: 'div',
  empty: 'div',
  status: 'div',
  hint: 'span',
});

/**
 * Unstyled TriggerMenu parts on the behaviors kernel; published from `./react` as
 * `TriggerMenu<Part>`. Render an `Input` (a `<textarea>`, or an `<input>` through `asChild`), or
 * put the `Root` inside a TokenInput, or pass `editor`. Put `Content` in a `Portal` when it must
 * leave the page's flow.
 * @experimental
 */
export const {
  Root,
  Input,
  Content,
  List,
  Item,
  ItemIcon,
  Group,
  GroupLabel,
  Separator,
  Empty,
  Status,
  Hint,
} = parts;
/**
 * `select(state, api)` of the enclosing TriggerMenu Root (e.g. its `open` or `query`).
 * @experimental
 */
export const useTriggerMenuState = parts.useRoot;
