import { createContext, type JSX, type ReactElement, useContext } from 'react';
import {
  type ScrollAreaApi,
  type ScrollAreaOptions,
  type ScrollAreaOrientation,
  type ScrollAreaState,
  scrollArea,
} from '../../../primitives/scrollArea/scrollAreaPrimitive';
import {
  createParts,
  type PartProps,
  type PartSpec,
  type Parts,
  type PartsRoot,
} from '../../createParts';

type ScrollAreaSlots = (typeof scrollArea)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`. The
 * `scroll-to-end` button defaults to a `button`.
 * @experimental
 */
export type ScrollAreaElements = {
  [K in Exclude<keyof ScrollAreaSlots, 'scroll-to-end'>]: PartSpec;
} & { 'scroll-to-end'?: PartSpec };

type Tag<S> = (S extends { as: infer A } ? A : S) & keyof JSX.IntrinsicElements;

/** @experimental */
export type ScrollAreaParts<E extends ScrollAreaElements> = Omit<
  Parts<ScrollAreaOptions, E, ScrollAreaSlots, ScrollAreaApi>,
  'Thumb'
> &
  PartsRoot<ScrollAreaState, ScrollAreaApi> & {
    /** The thumb of the scrollbar around it: it takes that bar's orientation. */
    Thumb: ((props: PartProps<Tag<E['thumb']>>) => ReactElement) & { displayName?: string };
  };

/**
 * ScrollArea parts on the kernel `scrollArea` primitive. `Scrollbar` tells the `Thumb` inside it
 * its orientation (UI SDK's React adapter).
 * @stable
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createScrollAreaParts<E extends ScrollAreaElements>(
  elements: E,
): ScrollAreaParts<E> {
  const parts = createParts(scrollArea, { 'scroll-to-end': 'button', ...elements });
  const OrientationContext = createContext<ScrollAreaOrientation>('vertical');
  const InnerBar = parts.Scrollbar as unknown as (props: Record<string, unknown>) => ReactElement;
  const InnerThumb = parts.Thumb as unknown as (props: Record<string, unknown>) => ReactElement;
  function Scrollbar(props: Record<string, unknown> & { orientation?: ScrollAreaOrientation }) {
    return (
      <OrientationContext value={props.orientation ?? 'vertical'}>
        <InnerBar {...props} />
      </OrientationContext>
    );
  }
  Scrollbar.displayName = parts.Scrollbar.displayName;
  function Thumb(props: Record<string, unknown>) {
    const orientation = useContext(OrientationContext);
    return <InnerThumb {...props} orientation={orientation} />;
  }
  Thumb.displayName = parts.Thumb.displayName;
  return Object.assign({}, parts, { Scrollbar, Thumb }) as unknown as ScrollAreaParts<E>;
}

const parts = createScrollAreaParts({
  root: 'div',
  viewport: 'div',
  content: 'div',
  scrollbar: 'div',
  thumb: 'div',
  corner: 'div',
  'scroll-to-end': 'button',
});

/**
 * Unstyled ScrollArea parts on the behaviors kernel; published from `./react` as
 * `ScrollArea<Part>`. Place the scrollbars yourself (the primitive writes no layout).
 * @stable
 */
export const { Root, Viewport, Content, Scrollbar, Thumb, Corner, ScrollToEnd } = parts;
/**
 * `select(state, api)` of the enclosing ScrollArea Root (its `overflowX` / `overflowY`, and
 * `atEnd` / `sticking`).
 * @experimental
 */
export const useScrollAreaState = parts.useRoot;
