import { widgetInput } from '@wallarm-org/ui-contract';

import { defineComponent } from '../core/define';
import { ChartSkeleton } from '../render/ChartSkeleton';
import { Widget } from './Widget';

export const WidgetComponent = defineComponent({
  name: 'Widget',
  description:
    'Draws one widget of a stats API response (a WidgetResult) as is: pass the item a stats tool ' +
    'returned as result, unchanged. result.type picks the chart: metric (one number), line-chart ' +
    '(a value per time bucket), pie-chart (shares of a whole), bar-list (a ranked top-N with the ' +
    "server's percent). Use Metric, LineChart, PieChart or BarList instead for data you shape " +
    'yourself. format says how values print, timeFormat how the time axis of a line-chart prints.',
  props: widgetInput,
  Skeleton: ({ title }) => <ChartSkeleton title={title} />,
  View: ({ props }) => <Widget {...props} />,
});
