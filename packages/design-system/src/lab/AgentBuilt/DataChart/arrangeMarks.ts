import type { CartesianOptions } from '@wallarm-org/behaviors';

import type { DataChartMark, DataChartOptions } from './DataChartContext';

/** The series of some marks, by key: undefined (every series) when one draws them all. */
const seriesOf = (marks: readonly DataChartMark[]) =>
  marks.some(mark => !mark.series) ? undefined : marks.flatMap(mark => mark.series ?? []);

/**
 * How the plot arranges its series: a stack takes the bar and area series (every series when
 * there are none: stacked lines); without a stack the bar series stand side by side. A line keeps
 * its own value either way.
 */
export function arrangeMarks(
  stacked: DataChartOptions['stacked'],
  marks: Readonly<Record<string, DataChartMark>>,
): CartesianOptions {
  const all = Object.values(marks);
  const bars = all.filter(mark => mark.kind === 'bars');
  return stacked
    ? { stacked, only: all.length ? seriesOf(all) : undefined }
    : { grouped: bars.length > 0, only: seriesOf(bars) };
}
