import { type FC, useEffect } from 'react';

import { type WidgetInput, widgetInput } from '@wallarm-org/ui-contract';

import { BarListComponent } from '../components/BarList';
import { EmptyStateComponent } from '../components/EmptyState';
import { LineChartComponent } from '../components/LineChart';
import { MetricComponent } from '../components/Metric';
import { PieChartComponent } from '../components/PieChart';
import { warn } from '../render/warn';
import { toWidgetProps } from './toWidgetProps';

/** The chart entries fire no events and have no bindable props: a View outside a format gets these. */
const HANDLERS = { emit: () => {}, set: () => {}, checkForm: () => true };

/**
 * Draws one `WidgetResult` as the REST API returns it, with the catalog entry its kind names:
 * `<Widget result={item} />`. A kind this version does not know, or a body that is not a
 * `WidgetResult`, shows "Unsupported widget" and warns; it never throws.
 */
export const Widget: FC<WidgetInput> = input => {
  const parsed = widgetInput.safeParse(input);
  const mapped = parsed.success ? toWidgetProps(parsed.data) : undefined;
  const problem = parsed.success
    ? mapped
      ? undefined
      : `Widget: unknown type "${parsed.data.result.type}"`
    : `Widget: not a WidgetResult (${parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')})`;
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
    default:
      return (
        <EmptyStateComponent.View
          props={{ title: 'Unsupported widget', type: 'no-results' }}
          {...HANDLERS}
        />
      );
  }
};
