import type { WidgetResult } from './widgetResult';

/**
 * `WidgetResult` bodies in the shapes the stats endpoints return, with invented values: for the
 * contract's tests and for every implementation's.
 */
export const WIDGET_RESULT_FIXTURES = {
  /** One point with an empty key and label. */
  metric: {
    type: 'metric',
    displayName: 'Requests',
    data: [{ displayName: '', key: '', value: 128450 }],
  },
  /** Every bucket present, oldest first; the key is the bucket's UTC start. */
  lineChart: {
    type: 'line-chart',
    displayName: 'Requests per hour',
    data: [
      { displayName: '2026-12-01T00:00:00Z', key: '2026-12-01T00:00:00Z', value: 1240 },
      { displayName: '2026-12-01T01:00:00Z', key: '2026-12-01T01:00:00Z', value: 0 },
      { displayName: '2026-12-01T02:00:00Z', key: '2026-12-01T02:00:00Z', value: 3120 },
    ],
  },
  pieChart: {
    type: 'pie-chart',
    displayName: 'Response statuses',
    data: [
      { displayName: '2xx', key: '2xx', value: 900, percentage: 75 },
      { displayName: '4xx', key: '4xx', value: 240, percentage: 20 },
      { displayName: '5xx', key: '5xx', value: 60, percentage: 5 },
    ],
  },
  /** A limit of 3 cut the list: the percentages count the rows left out and do not add up to 100. */
  barList: {
    type: 'bar-list',
    displayName: 'Top rule types',
    data: [
      { displayName: 'Virtual patch', key: 'vpatch', value: 54, percentage: 42.2 },
      { displayName: 'Filtration mode', key: 'mode', value: 31, percentage: 24.2 },
      { displayName: 'Regex attack', key: 'regex', value: 20, percentage: 15.6 },
    ],
  },
  /** Two rows share a label; a row without a label of its own. */
  barListDuplicateLabels: {
    type: 'bar-list',
    displayName: 'Top hosts',
    data: [
      { displayName: 'api', key: 'api.example.com', value: 12, percentage: 60 },
      { displayName: 'api', key: 'api.example.org', value: 6, percentage: 30 },
      { displayName: '', key: 'shop.example.com', value: 2, percentage: 10 },
    ],
  },
  /** A former spelling, echoed to a client that sent it. */
  alias: {
    type: 'top-list',
    displayName: 'Top source IPs',
    data: [{ displayName: '203.0.113.7', key: '203.0.113.7', value: 9, percentage: 100 }],
  },
  empty: { type: 'pie-chart', displayName: 'Attack types', data: [] },
  /** A kind a newer backend may send; no displayName. */
  unknown: { type: 'area-chart', data: [{ key: '2026-12-01T00:00:00Z', value: 1 }] },
} as const satisfies Record<string, WidgetResult>;
