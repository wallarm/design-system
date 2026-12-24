// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import type { ComponentProps } from 'react';

import { formatGaugeValue } from '../../../behaviors/text-and-numbers/gauge';
import { progress } from '../../../primitives/progress/progressPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(progress, {
  root: 'div',
  track: 'div',
  indicator: 'div',
  label: 'span',
  value: 'span',
});

/**
 * Unstyled Progress parts on the behaviors kernel; published from `./react` as `ProgressRoot` (the
 * progressbar), `ProgressTrack` (the rail), `ProgressIndicator` (the fill, as wide as the value)
 * and `ProgressLabel` (names the bar).
 * @experimental
 */
export const { Root, Track, Indicator, Label } = parts;

/**
 * `select(state, api)` of the enclosing Progress Root.
 * @experimental
 */
export const useProgressState = parts.useRoot;

/**
 * The formatted value, like "40%" (empty while indeterminate); children replace it. Hidden from
 * screen readers, which read the root's `aria-valuetext`, unless `live`. Published as
 * `ProgressValue`.
 * @experimental
 */
export function Value({ children, ...props }: ComponentProps<typeof parts.Value>) {
  const text = parts.useRoot(state => formatGaugeValue(state.value, state));
  return <parts.Value {...props}>{children ?? text}</parts.Value>;
}
Value.displayName = 'ProgressValue';
