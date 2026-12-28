// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { definePrimitive } from '../../kernel/definePrimitive';

/**
 * Which way the line runs.
 * @stable
 */
export type SeparatorOrientation = 'horizontal' | 'vertical';

/**
 * The options `separator` takes. A component takes them as props.
 * @stable
 */
export interface SeparatorOptions {
  /** Which way the line runs; a vertical separator divides items in a row. Defaults to horizontal. */
  orientation?: SeparatorOrientation;
  /**
   * Hides the separator from assistive technology with `role="none"`, for a line that's only
   * visual. Leave it off when the separator divides content a screen reader should hear as
   * separate, like groups of menu items. Defaults to `false` (UI SDK); the DS Separator's is
   * `true`, so its twin passes it explicitly.
   */
  decorative?: boolean;
}

/**
 * What the root's attributes and a state reader receive.
 * @stable
 */
export interface SeparatorState {
  /** Which way the line runs. */
  orientation: SeparatorOrientation;
  /** Whether it is hidden from assistive technology (`role="none"`). */
  decorative: boolean;
}

// Every key follows the options. A custom element passes `orientation` as written, so anything but
// "vertical" is the default rather than an invalid ARIA value.
function settings(options: SeparatorOptions): SeparatorState {
  const orientation: SeparatorOrientation =
    options.orientation === 'vertical' ? 'vertical' : 'horizontal';
  return { orientation, decorative: !!options.decorative };
}

/**
 * The root's attributes for a state: the role (`none` when decorative), `aria-orientation` unless
 * decorative, and `data-orientation`. For a component that renders its own element, like a root
 * that must keep a consumer's `data-slot`.
 * @stable
 */
export function separatorAttrs(state: SeparatorState) {
  return {
    role: state.decorative ? 'none' : 'separator',
    'aria-orientation': state.decorative ? undefined : state.orientation,
    'data-orientation': state.orientation,
  } as const;
}

/**
 * A line between groups of content (WAI-ARIA `separator`): `role="separator"` with
 * `aria-orientation`, or `role="none"` and no orientation when `decorative`; `data-orientation`
 * either way, for styling. Never focusable: one that resizes panels is a splitter, another part.
 * Agents never list it. Differs from UI SDK: `decorative` is in the state (our slots read state
 * only), there is no `render` prop (use `asChild`), and `separatorAttrs` is ours.
 * @stable
 */
export const separator = definePrimitive({
  name: 'separator',
  state: settings,
  sync: settings,
  options: { orientation: 'string', decorative: 'boolean' },
  api: () => ({}),
  slots: {
    root: { attrs: separatorAttrs },
  },
  // It has nothing to read or change.
  agent: { shown: () => false },
});
