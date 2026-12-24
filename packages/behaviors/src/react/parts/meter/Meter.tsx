// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import type { ComponentProps } from 'react';

import { formatGaugeValue } from '../../../behaviors/text-and-numbers/gauge';
import { meter } from '../../../primitives/meter/meterPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(meter, {
  root: 'div',
  track: 'div',
  indicator: 'div',
  label: 'span',
  value: 'span',
});

/**
 * Unstyled Meter parts on the behaviors kernel; published from `./react` as `MeterRoot` (the
 * meter), `MeterTrack` (the rail), `MeterIndicator` (the fill, as wide as the value) and
 * `MeterLabel` (names the meter).
 * @experimental
 */
export const { Root, Track, Indicator, Label } = parts;

/**
 * `select(state, api)` of the enclosing Meter Root.
 * @experimental
 */
export const useMeterState = parts.useRoot;

/**
 * The formatted value, like "40%"; children replace it. Hidden from screen readers, which read
 * the root's `aria-valuetext`. Published as `MeterValue`.
 * @experimental
 */
export function Value({ children, ...props }: ComponentProps<typeof parts.Value>) {
  const text = parts.useRoot(state => formatGaugeValue(state.value, state));
  return <parts.Value {...props}>{children ?? text}</parts.Value>;
}
Value.displayName = 'MeterValue';
