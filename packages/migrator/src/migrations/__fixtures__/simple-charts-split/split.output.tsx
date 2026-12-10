import { Button } from '@wallarm-org/design-system';
import { Chart, ChartHeader, useChartTimeFormatters } from '@wallarm-org/design-system/Chart';
import { LineChart, LineChartBody, type LineChartDatum } from '@wallarm-org/design-system/LineChart';
import { Metric as KPI } from '@wallarm-org/design-system/Metric';
import type { PieChartDatum } from "@wallarm-org/design-system/PieChart";
import type { ChartColor as Color } from "@wallarm-org/design-system/Chart";
import { Metric } from './Metric';

export { BarList, type BarListProps } from '@wallarm-org/design-system/BarList';
export type { FunnelProps } from '@wallarm-org/design-system/Funnel';

const data: LineChartDatum[] = [];
const slices: PieChartDatum[] = [];
const color: Color = 'blue';

export const Dashboard = () => {
  const formatters = useChartTimeFormatters();
  return (
    <Chart>
      <ChartHeader />
      <LineChart data={data} formatters={formatters}>
        <LineChartBody />
      </LineChart>
      <KPI />
      <Metric slices={slices} color={color} />
      <Button />
    </Chart>
  );
};
