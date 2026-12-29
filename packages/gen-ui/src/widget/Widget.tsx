import { type FC, useEffect } from 'react';

import { Chart, ChartEmpty, ChartHeader, ChartTitle } from '@wallarm-org/design-system/Chart';
import {
  toWidgetType,
  WIDGET_TYPES,
  type WidgetInput,
  widgetInput,
} from '@wallarm-org/ui-contract';
import type * as z from 'zod';

import { BarListComponent } from '../components/BarList';
import { LineChartComponent } from '../components/LineChart';
import { MetricComponent } from '../components/Metric';
import { PieChartComponent } from '../components/PieChart';
import { isRecord } from '../core/guards';
import { warn } from '../render/warn';
import { toWidgetProps } from './toWidgetProps';

/** The chart entries fire no events and have no bindable props: a View outside a format gets these. */
const HANDLERS = { emit: () => {}, set: () => {}, checkForm: () => true };

const issues = (error: z.ZodError) =>
  error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ');

/**
 * Draws one `WidgetResult` as the REST API returns it, with the catalog entry its kind names:
 * `<Widget result={item} />`. A kind this version does not know, or a body that is not a
 * `WidgetResult`, shows a card saying "Unsupported widget" and warns; it never throws. Data that
 * does not fit its kind (a metric with two points, a line chart keyed by something that is not a
 * time) is still drawn as far as it goes, with a warning.
 */
export const Widget: FC<WidgetInput> = input => {
  const parsed = widgetInput.safeParse(input);
  const mapped = parsed.success ? toWidgetProps(parsed.data) : undefined;
  const kind = parsed.success ? toWidgetType(parsed.data.result.type) : undefined;
  const data =
    parsed.success && kind ? WIDGET_TYPES[kind].data.safeParse(parsed.data.result.data) : undefined;
  let problem: string | undefined;
  if (!parsed.success) problem = `Widget: not a WidgetResult (${issues(parsed.error)})`;
  else if (!mapped) problem = `Widget: unknown type "${parsed.data.result.type}"`;
  else if (data && !data.success) {
    problem = `Widget: the data does not fit "${kind}" (${issues(data.error)})`;
  }
  useEffect(() => {
    if (problem) warn(problem);
  }, [problem]);

  switch (mapped?.component) {
    case 'Metric':
      return <MetricComponent.View props={mapped.props} {...HANDLERS} />;
    case 'LineChart':
      return <LineChartComponent.View props={mapped.props} {...HANDLERS} />;
    case 'PieChart':
      return <PieChartComponent.View props={mapped.props} {...HANDLERS} />;
    case 'BarList':
      return <BarListComponent.View props={mapped.props} {...HANDLERS} />;
    default: {
      // The input may have failed the schema: its title is read as untrusted data.
      const result: unknown = input.result;
      const name =
        isRecord(result) && typeof result.displayName === 'string' ? result.displayName : '';
      return (
        <Chart className='h-full'>
          <ChartHeader>
            <ChartTitle>{typeof input.title === 'string' ? input.title : name}</ChartTitle>
          </ChartHeader>
          <ChartEmpty>Unsupported widget</ChartEmpty>
        </Chart>
      );
    }
  }
};
