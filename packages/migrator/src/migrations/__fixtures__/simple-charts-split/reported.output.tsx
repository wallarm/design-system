import * as Charts from '@wallarm-org/design-system/SimpleCharts';
import { LineChart, NotAChartExport } from '@wallarm-org/design-system/SimpleCharts';
import '@wallarm-org/design-system/SimpleCharts';

export * from '@wallarm-org/design-system/SimpleCharts';

export const Dashboard = () => (
  <Charts.Chart>
    <LineChart data={[]} />
  </Charts.Chart>
);
