import { describe, expect, it, rstest } from '@rstest/core';
import { cleanup, render, screen } from '@testing-library/react';

import {
  type A2uiMessage,
  A2uiSurfaces,
  createA2uiCatalog,
  WALLARM_A2UI_CATALOG_ID,
} from '../a2ui';
import { PieChartComponent } from '../components/PieChart';
import { createJsonRenderCatalog, JsonRenderSurface, specFromLines } from '../json-render';
import { createOpenUiLibrary, OpenUiSurface } from '../openui';
import { findPlaceholder } from './findPlaceholder';

const ITEMS = [
  { label: '4XX', value: 700, color: 'amber' },
  { label: '2XX', value: 540, color: 'green' },
];
const PROPS = { title: 'Status codes', centerLabel: 'requests' };
const a2ui = createA2uiCatalog([PieChartComponent]);
const jsonRender = createJsonRenderCatalog([PieChartComponent], []);

const renderA2ui = (items: unknown, data?: unknown) => {
  const messages: A2uiMessage[] = [
    { version: '1.0', createSurface: { surfaceId: 's', catalogId: WALLARM_A2UI_CATALOG_ID } },
  ];
  if (data !== undefined) {
    messages.push({
      version: '1.0',
      updateDataModel: { surfaceId: 's', path: '/codes', value: data },
    });
  }
  messages.push({
    version: '1.0',
    updateComponents: {
      surfaceId: 's',
      components: [{ id: 'root', component: 'PieChart', ...PROPS, items }],
    },
  });
  return render(
    <A2uiSurfaces catalog={a2ui} messages={messages} actions={[]} onAction={rstest.fn()} />,
  );
};

const renderJsonRender = (items: unknown, state?: unknown) =>
  render(
    <JsonRenderSurface
      catalog={jsonRender}
      spec={specFromLines([
        ...(state === undefined
          ? []
          : [{ op: 'add' as const, path: '/state', value: { codes: state } }]),
        { op: 'add', path: '/root', value: 'root' },
        {
          op: 'add',
          path: '/elements/root',
          value: { type: 'PieChart', props: { ...PROPS, items }, children: [] },
        },
      ])}
      onAction={rstest.fn()}
    />,
  );

const renderOpenUi = (items: unknown) =>
  render(
    <OpenUiSurface
      library={createOpenUiLibrary([PieChartComponent], [])}
      program={`root = PieChart("Status codes", null, "requests", ${JSON.stringify(items)})`}
      onAction={rstest.fn()}
      onError={rstest.fn()}
    />,
  );

/** A legend row's label is a Badge in its slice's colour; one without a colour is slate. */
const expectMarkers = async () => {
  const marker = async (label: string) => {
    const badge = await screen.findByText(label);
    return `${badge.className} ${badge.parentElement?.className ?? ''}`;
  };
  expect(await marker('4XX')).toContain('amber');
  expect(await marker('2XX')).toContain('green');
  expect(await marker('1XX')).toContain('slate');
  expect(await marker('4XX')).not.toContain('slate');
};

const expectChart = async () => {
  expect(await screen.findByText('Status codes')).toBeTruthy();
  expect(screen.getByText('4XX')).toBeTruthy();
  expect(screen.getByText('700')).toBeTruthy();
  expect(screen.getByText('1,240')).toBeTruthy(); // centre total
  expect(screen.getByText('requests')).toBeTruthy();
};

describe('PieChart', () => {
  it('renders literal props in A2UI', async () => {
    renderA2ui(ITEMS);
    await expectChart();
  });

  it('renders bound data in A2UI', async () => {
    renderA2ui({ '@path': '/codes' }, ITEMS);
    await expectChart();
  });

  it('renders literal props in json-render', async () => {
    renderJsonRender(ITEMS);
    await expectChart();
  });

  it('renders bound state in json-render', async () => {
    renderJsonRender({ $state: '/codes' }, ITEMS);
    await expectChart();
  });

  it('holds a placeholder while a binding has not resolved yet', async () => {
    const view = renderA2ui({ '@path': '/codes' });
    expect(await findPlaceholder('PieChart')).toBeTruthy();
    view.unmount();
    renderJsonRender({ $state: '/codes' });
    expect(await findPlaceholder('PieChart')).toBeTruthy();
  });

  it("marks every legend row with its slice's colour, in every format", async () => {
    const items = [...ITEMS, { label: '1XX', value: 10 }];
    renderA2ui(items);
    await expectMarkers();
    cleanup();
    renderJsonRender(items);
    await expectMarkers();
    cleanup();
    renderOpenUi(items);
    await expectMarkers();
  });
});
