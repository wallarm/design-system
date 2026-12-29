import { afterEach, beforeEach, describe, expect, it, rstest } from '@rstest/core';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { WIDGET_RESULT_FIXTURES } from '@wallarm-org/ui-contract/fixtures';

import {
  type A2uiMessage,
  A2uiSurfaces,
  createA2uiCatalog,
  WALLARM_A2UI_CATALOG_ID,
} from '../a2ui';
import { createJsonRenderCatalog, JsonRenderSurface, specFromLines } from '../json-render';
import { createOpenUiLibrary, OpenUiSurface } from '../openui';
import * as warnModule from '../render/warn';
import { Widget } from '../widget/Widget';
import { WidgetComponent } from '../widget/WidgetComponent';

type Props = Record<string, unknown>;

const CATALOG = [WidgetComponent];

const renderA2ui = (props: Props) => {
  const messages: A2uiMessage[] = [
    { version: '1.0', createSurface: { surfaceId: 's', catalogId: WALLARM_A2UI_CATALOG_ID } },
    {
      version: '1.0',
      updateComponents: {
        surfaceId: 's',
        components: [{ id: 'root', component: 'Widget', ...props }],
      },
    },
  ];
  return render(
    <A2uiSurfaces
      catalog={createA2uiCatalog(CATALOG)}
      messages={messages}
      actions={[]}
      onAction={rstest.fn()}
    />,
  );
};

const renderJsonRender = (props: Props) =>
  render(
    <JsonRenderSurface
      catalog={createJsonRenderCatalog(CATALOG, [])}
      spec={specFromLines([
        { op: 'add', path: '/root', value: 'root' },
        { op: 'add', path: '/elements/root', value: { type: 'Widget', props, children: [] } },
      ])}
      onAction={rstest.fn()}
    />,
  );

/** The props in their order, the result as the object a tool returned it. */
const renderOpenUi = ({ result, title, format, timeFormat }: Props) =>
  render(
    <OpenUiSurface
      library={createOpenUiLibrary(CATALOG, [])}
      program={`root = Widget(${[result, title, format, timeFormat]
        .map(arg => JSON.stringify(arg ?? null))
        .join(', ')})`}
      onAction={rstest.fn()}
      onError={rstest.fn()}
    />,
  );

const renderPlain = (props: Props) => render(<Widget result={{ type: '', data: [] }} {...props} />);

const RENDERERS = {
  A2UI: renderA2ui,
  'json-render': renderJsonRender,
  OpenUI: renderOpenUi,
  '<Widget>': renderPlain,
};

const { metric, lineChart, pieChart, barList, barListDuplicateLabels, alias, empty, unknown } =
  WIDGET_RESULT_FIXTURES;

describe('Widget', () => {
  let error: ReturnType<typeof rstest.spyOn>;
  let consoleWarn: ReturnType<typeof rstest.spyOn>;
  let warn: ReturnType<typeof rstest.spyOn>;
  beforeEach(() => {
    error = rstest.spyOn(console, 'error');
    consoleWarn = rstest.spyOn(console, 'warn');
    warn = rstest.spyOn(warnModule, 'warn').mockImplementation(() => {});
  });
  // Nothing the design system complains about (duplicate names, a zero max) on any path.
  afterEach(() => {
    cleanup();
    expect(error).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
    error.mockRestore();
    consoleWarn.mockRestore();
    warn.mockRestore();
  });

  for (const [format, renderWidget] of Object.entries(RENDERERS)) {
    describe(`through ${format}`, () => {
      it('renders a metric', async () => {
        renderWidget({ result: metric, format: 'compact' });
        expect(await screen.findByText('Requests')).toBeTruthy();
        expect(screen.getByText('128.5K')).toBeTruthy();
      });

      it('renders a line chart', async () => {
        renderWidget({ result: lineChart, title: 'Traffic', timeFormat: 'time' });
        expect(await screen.findByText('Traffic')).toBeTruthy();
        expect(screen.queryByText('No data')).toBeNull();
        expect(screen.queryByText('Unsupported widget')).toBeNull();
        expect(warn).not.toHaveBeenCalled();
      });

      it('renders a pie chart', async () => {
        renderWidget({ result: pieChart });
        expect(await screen.findByText('Response statuses')).toBeTruthy();
        expect(screen.getByText('4xx')).toBeTruthy();
        expect(screen.getByText('240')).toBeTruthy();
        expect(screen.getByText('1,200')).toBeTruthy(); // centre total
      });

      it("renders a bar list with the server's percent", async () => {
        renderWidget({ result: barList });
        expect(await screen.findByText('Top rule types')).toBeTruthy();
        expect(screen.getByText('Virtual patch')).toBeTruthy();
        // 54 of the 105 shown is 51%; the server counted the rows its limit cut. The number and
        // its sign are two nodes.
        for (const percent of ['42.2', '24.2', '15.6']) {
          expect(screen.getByText(percent).textContent).toBe(`${percent}%`);
        }
        expect(warn).not.toHaveBeenCalled();
      });

      it('renders a former spelling like its kind', async () => {
        renderWidget({ result: alias });
        expect(await screen.findByText('203.0.113.7')).toBeTruthy();
        expect(screen.getByText('100').textContent).toBe('100%');
        expect(warn).not.toHaveBeenCalled();
      });

      it('keeps rows that share a label apart', async () => {
        renderWidget({ result: barListDuplicateLabels });
        expect(await screen.findByText('api (api.example.com)')).toBeTruthy();
        expect(screen.getByText('api (api.example.org)')).toBeTruthy();
        expect(screen.getByText('shop.example.com')).toBeTruthy();
      });

      it("shows the chart's empty state for empty data", async () => {
        renderWidget({ result: empty });
        expect(await screen.findByText('Attack types')).toBeTruthy();
        expect(screen.getByText('No data')).toBeTruthy();
        expect(warn).not.toHaveBeenCalled();
      });

      it('prints an em dash for a metric with no point', async () => {
        renderWidget({ result: { type: 'metric', displayName: 'Requests', data: [] } });
        expect(await screen.findByText('Requests')).toBeTruthy();
        expect(screen.getByText('—')).toBeTruthy();
      });

      it('says an unknown kind is unsupported, and warns instead of throwing', async () => {
        renderWidget({ result: unknown, title: 'Traffic by zone' });
        expect(await screen.findByText('Unsupported widget')).toBeTruthy();
        expect(screen.getByText('Traffic by zone')).toBeTruthy(); // a card with its title
        await waitFor(() => expect(warn).toHaveBeenCalledWith('Widget: unknown type "area-chart"'));
      });
    });
  }

  it('draws data that does not fit its kind as far as it goes, and warns', async () => {
    const two = { type: 'metric', displayName: 'Requests', data: [{ value: 7 }, { value: 9 }] };
    renderPlain({ result: two });
    expect(await screen.findByText('7')).toBeTruthy();
    expect(screen.queryByText('Unsupported widget')).toBeNull();
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Widget: the data does not fit "metric" ('),
      ),
    );
    cleanup();
    const keyed = { type: 'timeseries', displayName: 'Hosts', data: [{ key: 'api', value: 1 }] };
    renderPlain({ result: keyed });
    expect(await screen.findByText('Hosts')).toBeTruthy();
    expect(screen.queryByText('Unsupported widget')).toBeNull();
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Widget: the data does not fit "line-chart" (0.key'),
      ),
    );
  });

  it('reads a null in an optional field as the field left out', async () => {
    const nulls = {
      type: 'bar-list',
      displayName: null,
      data: [{ displayName: null, key: 'api.example.com', value: 3, percentage: null }],
    };
    renderPlain({ result: nulls, title: 'Hosts' });
    expect(await screen.findByText('api.example.com')).toBeTruthy();
    expect(screen.queryByText('Unsupported widget')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('says a body that is not a WidgetResult is unsupported, and warns instead of throwing', async () => {
    renderPlain({ result: { type: 'metric', displayName: 'Requests', data: [{ value: 'many' }] } });
    expect(await screen.findByText('Unsupported widget')).toBeTruthy();
    expect(screen.getByText('Requests')).toBeTruthy();
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Widget: not a WidgetResult (result.data.0.value'),
      ),
    );
    cleanup();
    renderPlain({ result: undefined });
    expect(await screen.findByText('Unsupported widget')).toBeTruthy();
  });

  it('renders a result the app sent to a bound path, in every format', async () => {
    const messages: A2uiMessage[] = [
      { version: '1.0', createSurface: { surfaceId: 's', catalogId: WALLARM_A2UI_CATALOG_ID } },
      { version: '1.0', updateDataModel: { surfaceId: 's', path: '/stats', value: barList } },
      {
        version: '1.0',
        updateComponents: {
          surfaceId: 's',
          components: [{ id: 'root', component: 'Widget', result: { '@path': '/stats' } }],
        },
      },
    ];
    render(
      <A2uiSurfaces
        catalog={createA2uiCatalog(CATALOG)}
        messages={messages}
        actions={[]}
        onAction={rstest.fn()}
      />,
    );
    expect(await screen.findByText('Virtual patch')).toBeTruthy();
    cleanup();
    render(
      <JsonRenderSurface
        catalog={createJsonRenderCatalog(CATALOG, [])}
        spec={specFromLines([
          { op: 'add', path: '/state', value: { stats: barList } },
          { op: 'add', path: '/root', value: 'root' },
          {
            op: 'add',
            path: '/elements/root',
            value: { type: 'Widget', props: { result: { $state: '/stats' } }, children: [] },
          },
        ])}
        onAction={rstest.fn()}
      />,
    );
    expect(await screen.findByText('Virtual patch')).toBeTruthy();
    cleanup();
    render(
      <OpenUiSurface
        library={createOpenUiLibrary(CATALOG, [])}
        program='root = Widget($stats)'
        data={{ stats: barList }}
        onAction={rstest.fn()}
        onError={rstest.fn()}
      />,
    );
    expect(await screen.findByText('Virtual patch')).toBeTruthy();
  });

  it('holds a placeholder in a format while the result is not a WidgetResult yet', async () => {
    const view = renderJsonRender({ result: { type: 'metric' }, title: 'Requests' });
    await waitFor(() =>
      expect(view.container.querySelector('[data-gen-ui-placeholder="Widget"]')).not.toBeNull(),
    );
    expect(screen.getByText('Requests')).toBeTruthy();
  });
});
