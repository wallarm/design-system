import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { useTestId } from '../../utils/testId';
import { ChartHoverCardRow } from '../Chart/internal/ChartHoverCard';
import type { ChartColor } from '../Chart/types';
import type { LineChartSeries } from './LineChartContext';

export interface LineChartHoverPopoverRowProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  /** Series whose colour and label feed the row. */
  series: LineChartSeries;
  /** Raw datum value at the active index. `null`/`undefined` renders an em-dash. */
  value?: number | string | null;
  /** Optional value formatter. Defaults to the shared locale formatting. */
  formatValue?: (value: number | string | null | undefined) => ReactNode;
  /** Dot colour override. Defaults to `series.color` (`'slate'` when unset). */
  color?: ChartColor | (string & {});
}

/**
 * A hover popover row for one series — the shared `ChartHoverCardRow`, fed from a
 * `LineChartSeries` and keyed by `series.key`.
 */
export const LineChartHoverPopoverRow: FC<LineChartHoverPopoverRowProps> = ({
  series,
  value,
  formatValue,
  color,
  children,
  ref,
  ...props
}) => {
  const testId = useTestId('hover-popover-row');
  return (
    <ChartHoverCardRow
      ref={ref}
      data-testid={testId}
      data-key={series.key}
      color={color ?? series.color ?? 'slate'}
      label={series.label}
      value={value}
      formatValue={formatValue}
      {...props}
    >
      {children}
    </ChartHoverCardRow>
  );
};

LineChartHoverPopoverRow.displayName = 'LineChartHoverPopoverRow';
