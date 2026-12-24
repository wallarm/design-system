import { createContext, type JSX, type ReactElement, useContext } from 'react';

import {
  type ScrollAreaApi,
  type ScrollAreaOptions,
  type ScrollAreaOrientation,
  type ScrollAreaState,
  scrollArea,
} from '../../../primitives/scrollArea/scrollAreaPrimitive';
import {
  createPartSet,
  type PartInput,
  type PartProps,
  type PartSpec,
  type Parts,
  type PartsRoot,
  rawPart,
} from '../../createParts';
import { useMergedRefOf } from '../../mergeProps';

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

// The elements the parts get: `scroll-to-end` is a `button` unless `E` names one.
type WithEnd<E extends ScrollAreaElements> = E & {
  'scroll-to-end': NonNullable<E['scroll-to-end']> | 'button';
};

/** @experimental */
export type ScrollAreaParts<E extends ScrollAreaElements> = Omit<
  Parts<ScrollAreaOptions, WithEnd<E>, ScrollAreaSlots, ScrollAreaApi>,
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
  const { parts, raw } = createPartSet(scrollArea, {
    ...elements,
    'scroll-to-end': elements['scroll-to-end'] ?? 'button',
  });
  const OrientationContext = createContext<ScrollAreaOrientation>('vertical');
  const InnerBar = rawPart(raw, 'Scrollbar');
  const InnerThumb = rawPart(raw, 'Thumb');
  function Scrollbar(props: PartInput & { orientation?: ScrollAreaOrientation }) {
    return (
      <OrientationContext value={props.orientation ?? 'vertical'}>
        <InnerBar {...props} />
      </OrientationContext>
    );
  }
  Scrollbar.displayName = parts.Scrollbar.displayName;
  function Thumb({ ref, ...props }: PartProps<Tag<E['thumb']>>) {
    const orientation = useContext(OrientationContext);
    // The thumb's tag may be any element's: `PartInput` types its ref for an HTML element.
    const merged = useMergedRefOf(ref, undefined);
    return <InnerThumb {...props} ref={merged} orientation={orientation} />;
  }
  Thumb.displayName = parts.Thumb.displayName;
  return Object.assign({}, parts, { Scrollbar, Thumb });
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
