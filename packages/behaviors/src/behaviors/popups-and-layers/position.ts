// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Places a floating element (the positioner) next to its reference, with the
// same middleware, options and output as Ark's (Zag's) popper, so DS classes
// that read `data-side`, `data-placement`, `--transform-origin` or `--available-*` work as is.
// Only `onAnchorHidden` and its rendered check are UI SDK's (`foundation/platform/position.ts`).

import {
  arrow,
  autoUpdate,
  computePosition,
  flip,
  limitShift,
  offset,
  shift,
  size,
} from '@floating-ui/dom';

/** @experimental */
export type Side = 'top' | 'right' | 'bottom' | 'left';
/** @experimental */
export type Placement = Side | `${Side}-start` | `${Side}-end`;

/**
 * The side where a line of text starts or ends: left and right, swapped right to left.
 * @experimental
 */
export type InlineSide = 'inline-start' | 'inline-end';

/**
 * The placement on screen: an inline side becomes left or right.
 * @experimental
 */
export const resolvePlacement = (
  placement: NonNullable<PositionOptions['placement']>,
  rtl: boolean,
): Placement => (isInline(placement) ? INLINE[placement][rtl ? 1 : 0] : placement);

// Each inline placement, left to right and right to left.
const INLINE = {
  'inline-start': ['left', 'right'],
  'inline-end': ['right', 'left'],
  'inline-start-start': ['left-start', 'right-start'],
  'inline-start-end': ['left-end', 'right-end'],
  'inline-end-start': ['right-start', 'left-start'],
  'inline-end-end': ['right-end', 'left-end'],
} as const satisfies Record<
  InlineSide | `${InlineSide}-start` | `${InlineSide}-end`,
  readonly [Placement, Placement]
>;
const isInline = (placement: string): placement is keyof typeof INLINE =>
  Object.hasOwn(INLINE, placement);

/** @stable */
export interface PositionOptions {
  /** Default `'bottom'`. An inline side follows the floating element's direction. */
  placement?: Placement | InlineSide | `${InlineSide}-start` | `${InlineSide}-end`;
  /** The gap to the reference. Default 8. */
  gutter?: number;
  /** `mainAxis` replaces `gutter` when given, as in Ark. */
  offset?: { mainAxis?: number; crossAxis?: number };
  /** Flip to the opposite side when there is no room. Default true. */
  flip?: boolean;
  /** The distance kept from the viewport edge when flipping, shifting and sizing. Default 8. */
  overflowPadding?: number;
  /** Make the floating element as wide as the reference. Default false. */
  sameWidth?: boolean;
  /** Default `'absolute'`. */
  strategy?: 'absolute' | 'fixed';
  /** Called after each compute with the placement and floating-ui's reference rect (Tour spotlight). */
  onUpdate?: (info: { placement: Placement; reference: ReferenceRect }) => void;
  /**
   * Called once each time a reference element still in the page stops rendering, like a trigger a
   * breakpoint hides (UI SDK's `onAnchorHidden`); overlays close with reason `anchor-hidden`. The
   * floating element stays where it was meanwhile.
   */
  onAnchorHidden?: () => void;
}

// UI SDK `renderedRect`: whether an element renders a box (a `display: contents` one, its children).
function renders(el: Element) {
  if (el.getClientRects().length) return true;
  if (getComputedStyle(el).display !== 'contents') return false;
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  return range.getClientRects().length > 0;
}

/**
 * floating-ui's `rects.reference`: relative to the floating element's offset parent.
 * @experimental
 */
export type ReferenceRect = { x: number; y: number; width: number; height: number };

const ORIGIN = {
  top: (x: number, _y: number, gap: number) => `${x}px calc(100% + ${gap}px)`,
  bottom: (x: number, _y: number, gap: number) => `${x}px ${-gap}px`,
  left: (_x: number, y: number, gap: number) => `calc(100% + ${gap}px) ${y}px`,
  right: (_x: number, y: number, gap: number) => `${-gap}px ${y}px`,
} satisfies Record<Side, (x: number, y: number, gap: number) => string>;
const isSide = (side: string): side is Side => Object.hasOwn(ORIGIN, side);

/**
 * A reference with no element of its own, like a point: what `autoPosition` reads of an element.
 * @experimental
 */
export interface VirtualReference {
  getBoundingClientRect(): Pick<
    DOMRect,
    'x' | 'y' | 'width' | 'height' | 'top' | 'left' | 'right' | 'bottom'
  >;
  /** The element whose scroll parents it follows. */
  contextElement?: Element;
}

/**
 * Positions `floating` against `reference` and follows scroll and resize until the returned stop() runs.
 * Writes `data-side`, `data-align` and `data-placement` on `floating` and on each child with
 * `data-floating-content`: give the panel inside it that attribute, so its slide-in knows the side.
 * @experimental
 */
export function autoPosition(
  reference: Element | VirtualReference,
  floating: HTMLElement,
  options: PositionOptions = {},
): () => void {
  const {
    placement = 'bottom',
    gutter = 8,
    flip: flips = true,
    overflowPadding: padding = 8,
    sameWidth = false,
    strategy = 'absolute',
  } = options;
  const gap = options.offset?.mainAxis ?? gutter;
  // Zag runs the arrow middleware on a detached element when there is no arrow:
  // its x/y point at the reference's center, which is where the content scales from.
  const pointer = floating.ownerDocument.createElement('div');

  Object.assign(floating.style, {
    position: strategy,
    isolation: 'isolate',
    minWidth: sameWidth ? '' : 'max-content',
    width: sameWidth ? 'var(--reference-width)' : '',
    top: '0px',
    left: '0px',
    // Ours: the `translate` property, not `transform`. A content that is its own floating element
    // (no positioner part) runs an open animation on `transform`; it composes with `translate`,
    // where it would replace a `transform` and fly the content in from the corner.
    translate: 'var(--x) var(--y)',
    zIndex: 'var(--z-index)',
  });

  let stopped = false;
  // Whether the reference element was seen rendering, and whether it renders now. Only one seen
  // rendering counts, since jsdom renders nothing; then a hidden one keeps the floating element
  // where it was, and `onAnchorHidden` runs once each time it hides, so a canceled close isn't
  // asked again.
  let seen = false;
  let showing = false;
  const update = async () => {
    // Any realm's element, as one in an iframe; a virtual reference has no node.
    if ('nodeType' in reference) {
      const now = renders(reference);
      if (now) seen = true;
      const hid = showing && !now;
      showing = now;
      if (seen && !now) {
        if (hid && reference.isConnected) options.onAnchorHidden?.();
        return;
      }
    }
    let rect: ReferenceRect = { x: 0, y: 0, width: 0, height: 0 };
    const result = await computePosition(reference, floating, {
      placement: resolvePlacement(placement, getComputedStyle(floating).direction === 'rtl'),
      strategy,
      middleware: [
        offset({ mainAxis: gap, crossAxis: options.offset?.crossAxis }),
        flips && flip({ padding }),
        shift({ padding, limiter: limitShift() }),
        arrow({ element: pointer, padding: 4 }),
        size({
          padding,
          apply({ rects, availableWidth, availableHeight }) {
            rect = rects.reference;
            const style = floating.style;
            style.setProperty('--reference-width', `${Math.round(rects.reference.width)}px`);
            style.setProperty('--reference-height', `${Math.round(rects.reference.height)}px`);
            style.setProperty('--available-width', `${Math.floor(availableWidth)}px`);
            style.setProperty('--available-height', `${Math.floor(availableHeight)}px`);
          },
        }),
      ],
    });
    if (stopped) return;
    const dpr = window.devicePixelRatio || 1;
    const [word = '', align = 'center'] = result.placement.split('-');
    // floating-ui's placements are ours, so the first word is always a side.
    const side: Side = isSide(word) ? word : 'bottom';
    const { x = 0, y = 0 } = result.middlewareData.arrow ?? {};
    const style = floating.style;
    style.setProperty('--x', `${Math.round(result.x * dpr) / dpr}px`);
    style.setProperty('--y', `${Math.round(result.y * dpr) / dpr}px`);
    style.setProperty('--transform-origin', ORIGIN[side](x, y, gap));
    // Its children, not a selector walk of everything inside it, like a long list's options.
    const content = [...floating.children].filter(el => el.hasAttribute('data-floating-content'));
    for (const el of [floating, ...content]) {
      el.setAttribute('data-side', side);
      el.setAttribute('data-align', align);
      el.setAttribute('data-placement', result.placement);
    }
    // The positioner is a stacking context, so it carries the content's z-index, as in Zag.
    const first = floating.firstElementChild;
    if (first) style.setProperty('--z-index', getComputedStyle(first).zIndex);
    const { x: rx, y: ry, width, height } = rect;
    options.onUpdate?.({ placement: result.placement, reference: { x: rx, y: ry, width, height } });
  };

  const cleanup = autoUpdate(reference, floating, update);
  return () => {
    stopped = true;
    cleanup();
  };
}
