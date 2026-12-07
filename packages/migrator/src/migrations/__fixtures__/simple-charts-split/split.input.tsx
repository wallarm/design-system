import { Button } from '@wallarm-org/design-system';
import {
  Chart,
  ChartHeader,
  LineChart,
  LineChartBody,
  type LineChartDatum,
  Metric as KPI,
  useChartTimeFormatters,
} from '@wallarm-org/design-system/SimpleCharts';
import type { PieChartDatum, ChartColor as Color } from "@wallarm-org/design-system/SimpleCharts";
import { Metric } from './Metric';

export { BarList, type BarListProps } from '@wallarm-org/design-system/SimpleCharts';
export type { FunnelProps } from '@wallarm-org/design-system/SimpleCharts';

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
