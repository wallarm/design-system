import { describe, expect, it } from '@rstest/core';
import { WIDGET_RESULT_FIXTURES } from '@wallarm-org/ui-contract/fixtures';

import { BarListComponent } from '../components/BarList';
import { LineChartComponent } from '../components/LineChart';
import { MetricComponent } from '../components/Metric';
import { PieChartComponent } from '../components/PieChart';
import { toWidgetProps, type WidgetProps } from '../widget/toWidgetProps';

const ENTRIES = {
  Metric: MetricComponent,
  LineChart: LineChartComponent,
  PieChart: PieChartComponent,
  BarList: BarListComponent,
};

/** What every fixture of the contract maps to. A new fixture fails typecheck until it has a row. */
const EXPECTED = {
  metric: { component: 'Metric', props: { title: 'Requests', format: 'number', value: 128450 } },
  lineChart: {
    component: 'LineChart',
    props: {
      title: 'Requests per hour',
      series: [{ key: 'value', label: 'Requests per hour' }],
      points: LineChartComponent.props.shape.points.parse([
        { x: '2026-12-01T00:00:00Z', value: 1240 },
        { x: '2026-12-01T01:00:00Z', value: 0 },
        { x: '2026-12-01T02:00:00Z', value: 3120 },
      ]),
      xFormat: 'datetime',
      yFormat: 'number',
    },
  },
  pieChart: {
    component: 'PieChart',
    props: {
      title: 'Response statuses',
      format: 'number',
      items: [
        { label: '2xx', value: 900, color: 'blue' },
        { label: '4xx', value: 240, color: 'green' },
        { label: '5xx', value: 60, color: 'amber' },
      ],
    },
  },
  barList: {
    component: 'BarList',
    props: {
      title: 'Top rule types',
      format: 'number',
      items: [
        { label: 'Virtual patch', value: 54, percent: 42.2 },
        { label: 'Filtration mode', value: 31, percent: 24.2 },
        { label: 'Regex attack', value: 20, percent: 15.6 },
      ],
    },
  },
  barListDuplicateLabels: {
    component: 'BarList',
    props: {
      title: 'Top hosts',
      format: 'number',
      items: [
        { label: 'api (api.example.com)', value: 12, percent: 60 },
        { label: 'api (api.example.org)', value: 6, percent: 30 },
        { label: 'shop.example.com', value: 2, percent: 10 },
      ],
    },
  },
  alias: {
    component: 'BarList',
    props: {
      title: 'Top source IPs',
      format: 'number',
      items: [{ label: '203.0.113.7', value: 9, percent: 100 }],
    },
  },
  empty: { component: 'PieChart', props: { title: 'Attack types', format: 'number', items: [] } },
  unknown: undefined,
} satisfies Record<keyof typeof WIDGET_RESULT_FIXTURES, WidgetProps | undefined>;
const expected: Record<string, WidgetProps | undefined> = EXPECTED;

describe('toWidgetProps', () => {
  for (const [name, result] of Object.entries(WIDGET_RESULT_FIXTURES)) {
    it(`maps the "${name}" fixture to props its entry accepts`, () => {
      const mapped = toWidgetProps({ result });
      expect(mapped).toEqual(expected[name]);
      if (mapped) {
        expect(ENTRIES[mapped.component].props.safeParse(mapped.props).success).toBe(true);
      }
    });
  }

  it('takes the title, the format and the time format from the caller', () => {
    const { lineChart, barList } = WIDGET_RESULT_FIXTURES;
    expect(
      toWidgetProps({ result: lineChart, title: 'Traffic', format: 'compact', timeFormat: 'time' }),
    ).toMatchObject({
      props: {
        title: 'Traffic',
        series: [{ key: 'value', label: 'Traffic' }],
        xFormat: 'time',
        yFormat: 'compact',
      },
    });
    expect(toWidgetProps({ result: barList, format: 'bytes' })).toMatchObject({
      props: { title: 'Top rule types', format: 'bytes' },
    });
  });

  it('gives a widget without a name an empty title', () => {
    const mapped = toWidgetProps({ result: { type: 'pie-chart', data: [] } });
    expect(mapped?.props.title).toBe('');
  });

  it('maps a metric with no point to a value that prints an em dash', () => {
    const mapped = toWidgetProps({ result: { type: 'single-value', data: [] } });
    expect(mapped).toEqual({
      component: 'Metric',
      props: { title: '', format: 'number', value: Number.NaN },
    });
  });

  it('gives every slice of a pie chart a colour, and starts over past the last', () => {
    const data = Array.from({ length: 9 }, (_, i) => ({ key: `k${i}`, value: i + 1 }));
    const mapped = toWidgetProps({ result: { type: 'pie-chart', data } });
    const colors = mapped?.component === 'PieChart' ? mapped.props.items.map(i => i.color) : [];
    expect(colors).toEqual([
      'blue',
      'green',
      'amber',
      'purple',
      'red',
      'slate',
      'brand',
      'blue',
      'green',
    ]);
    const bars = toWidgetProps({ result: { type: 'bar-list', data } });
    expect(bars?.component === 'BarList' && bars.props.items.some(i => i.color)).toBe(false);
  });

  it('keeps labels unique when points share a label and a key, or have neither', () => {
    const point = { displayName: 'api', key: 'api.example.com', value: 1 };
    const mapped = toWidgetProps({
      result: { type: 'pie-chart', data: [point, point, { value: 2 }, { value: 3 }] },
    });
    expect(mapped?.component === 'PieChart' && mapped.props.items.map(i => i.label)).toEqual([
      'api (api.example.com)',
      'api (api.example.com) (2)',
      '',
      ' (2)',
    ]);
    expect(PieChartComponent.props.safeParse(mapped?.props).success).toBe(true);
  });
});
