import { chart } from '../../../primitives/chart/chartPrimitive';
import { createParts } from '../../createParts';

/** The generated Chart parts; the hand-written ones render through them. */
export const chartParts = createParts(chart, {
  root: 'div',
  plot: 'div',
  'readout-row': 'div',
  readout: 'div',
  summary: 'span',
  help: 'span',
  series: 'g',
  point: 'g',
  cursor: 'div',
  tooltip: 'div',
  legend: 'div',
  'legend-item': 'button',
  empty: 'div',
});
