import type { JSX, ReactElement } from 'react';

import type { Layer } from '../../../behaviors/popups-and-layers/layers';
import {
  type DrawerApi,
  type DrawerOptions,
  type DrawerState,
  drawer,
} from '../../../primitives/drawer/drawerPrimitive';
import {
  createPartSet,
  type PartProps,
  type PartSpec,
  type Parts,
  type PartsRoot,
  rawPart,
} from '../../createParts';
import { LayerParentContext, useLayerParent } from '../../LayerParentContext';
import { useMergedRefOf } from '../../mergeProps';

type DrawerSlots = (typeof drawer)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type DrawerElements = { root: null } & {
  [K in Exclude<keyof DrawerSlots, 'root'>]: PartSpec;
};

type Base<E extends DrawerElements> = Parts<DrawerOptions, E, DrawerSlots, DrawerApi>;

type ContentTag<E extends DrawerElements> = (E['content'] extends { as: infer A }
  ? A
  : E['content']) &
  keyof JSX.IntrinsicElements;

/** @experimental */
export type DrawerParts<E extends DrawerElements> = Omit<Base<E>, 'Content'> &
  PartsRoot<DrawerState, DrawerApi> & {
    /** The sheet. An overlay opened inside it nests in its layer. */
    Content: ((props: PartProps<ContentTag<E>>) => ReactElement) & { displayName?: string };
  };

const ownLayer = (_state: unknown, api: { layer: () => Layer | null }) => api.layer;

/**
 * Drawer parts on the kernel `drawer` primitive, as `createDialogParts` makes a dialog's: only the
 * `Content` wrapper provides the layer to what renders inside it.
 * @experimental
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createDrawerParts<E extends DrawerElements>(
  elements: E,
): DrawerParts<E> {
  const { parts, raw } = createPartSet(drawer, elements);
  const Inner = rawPart(raw, 'Content');
  /**
   * The sheet: a dialog's content that the drawer moves. Size it, give it a surface, and leave its
   * `translate` to the drawer. An overlay opened inside it nests in its layer.
   */
  function Content({ ref, ...props }: PartProps<ContentTag<E>>) {
    const parent = useLayerParent();
    const layer = parts.useRoot(ownLayer);
    // The content's tag may be any element's: `PartInput` types its ref for an HTML element.
    const merged = useMergedRefOf(ref, undefined);
    return (
      <LayerParentContext value={layer ?? parent}>
        <Inner {...props} ref={merged} parentLayer={parent} />
      </LayerParentContext>
    );
  }
  Content.displayName = 'DrawerContent';
  return Object.assign({}, parts, { Content });
}

const parts = createDrawerParts({
  root: null,
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  description: 'div',
  close: 'button',
  handle: 'button',
  'resize-handle': 'div',
});

/**
 * Unstyled Drawer parts on the behaviors kernel; published from `./react` as `Drawer<Part>`.
 * `Root` renders no element; put `Backdrop` and `Positioner` (the full-screen box the sheet sits
 * in) in a `Portal`, and `Content` (the sheet) in the `Positioner`. `Handle` steps the snap
 * points; `ResizeHandle` drags the size.
 * @stable
 */
export const {
  Root,
  Trigger,
  Backdrop,
  Positioner,
  Content,
  Title,
  Description,
  Close,
  Handle,
  ResizeHandle,
} = parts;

/**
 * `select(state, api)` of the enclosing drawer Root (e.g. its `snapPoint`).
 * @experimental
 */
export const useDrawerState = parts.useRoot;
