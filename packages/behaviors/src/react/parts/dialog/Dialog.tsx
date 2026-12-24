import type { JSX, ReactElement } from 'react';

import type { Layer } from '../../../behaviors/popups-and-layers/layers';
import {
  type DialogApi,
  type DialogOptions,
  type DialogState,
  dialog,
} from '../../../primitives/dialog/dialogPrimitive';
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

type DialogSlots = (typeof dialog)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type DialogElements = { root: null } & {
  [K in Exclude<keyof DialogSlots, 'root'>]: PartSpec;
};

type Base<E extends DialogElements> = Parts<DialogOptions, E, DialogSlots, DialogApi>;

type ContentTag<E extends DialogElements> = (E['content'] extends { as: infer A }
  ? A
  : E['content']) &
  keyof JSX.IntrinsicElements;

/** @experimental */
export type DialogContentPropsOf<E extends DialogElements> = PartProps<ContentTag<E>>;

/** @experimental */
export type DialogParts<E extends DialogElements> = Omit<Base<E>, 'Content'> &
  PartsRoot<DialogState, DialogApi> & {
    /** The dialog. An overlay opened inside it nests in its layer. */
    Content: ((props: DialogContentPropsOf<E>) => ReactElement) & { displayName?: string };
  };

const ownLayer = (_state: unknown, api: { layer: () => Layer | null }) => api.layer;

/**
 * Dialog parts on the kernel `dialog` primitive. Only the `Content` wrapper provides the layer to
 * what renders inside it; the Root provides nothing, so an overlay beside the content is no child.
 * @stable
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createDialogParts<E extends DialogElements>(
  elements: E,
): DialogParts<E> {
  const { parts, raw } = createPartSet(dialog, elements);
  const Inner = rawPart(raw, 'Content');
  function Content({ ref, ...props }: DialogContentPropsOf<E>) {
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
  Content.displayName = 'DialogContent';
  return Object.assign({}, parts, { Content });
}

const parts = createDialogParts({
  root: null,
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  description: 'div',
  close: 'button',
});

/**
 * Unstyled Dialog parts on the behaviors kernel; published from `./react` as `Dialog<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Backdrop` and `Positioner` in a `Portal`.
 * @stable
 */
export const { Root, Trigger, Backdrop, Positioner, Content, Title, Description, Close } = parts;
/**
 * `select(state, api)` of the enclosing dialog Root (e.g. its `open`).
 * @experimental
 */
export const useDialogState = parts.useRoot;
/**
 * The default parts' content props.
 * @experimental
 */
export type ContentProps = PartProps<'div'>;
