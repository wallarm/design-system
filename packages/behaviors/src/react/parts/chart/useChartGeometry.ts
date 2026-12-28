import { use } from 'react';

import { devError } from '#dev';

import type { ChartGeometry } from '../../../primitives/chart/chartLayout';
import { ChartGeometryContext } from './ChartGeometryContext';

/**
 * The geometry of the enclosing `ChartPlot`, built in the same render from its `layout`: null
 * until the plot is measured. A mark of your own draws from it, and narrows it to its layout's
 * geometry by checking the fields it reads.
 * @experimental
 */
export function useChartGeometry(): ChartGeometry | null {
  const geometry = use(ChartGeometryContext);
  if (geometry === undefined) {
    throw devError('WDS-B026', '[behaviors] Chart marks must be inside <ChartPlot>.');
  }
  return geometry;
}
