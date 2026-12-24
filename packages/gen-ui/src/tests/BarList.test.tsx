import { afterEach, beforeEach, describe, expect, it, rstest } from '@rstest/core';
import { cleanup, render, screen } from '@testing-library/react';

import {
  type A2uiMessage,
  A2uiSurfaces,
  createA2uiCatalog,
  WALLARM_A2UI_CATALOG_ID,
} from '../a2ui';
import { BarListComponent } from '../components/BarList';
import { createJsonRenderCatalog, JsonRenderSurface, specFromLines } from '../json-render';
import { createOpenUiLibrary, OpenUiSurface } from '../openui';
import { findPlaceholder } from './findPlaceholder';

const CATALOG = [BarListComponent];
const TITLE = 'Top endpoints';
/** The server's share counts the rows its limit cut: 60 of the 80 shown is 75%, of all rows 30%. */
const ITEMS = [
  { label: '/login', value: 60, percent: 30 },
  { label: '/search', value: 20, percent: 10.04 },
];
const COMPUTED = ITEMS.map(({ label, value }) => ({ label, value }));

const renderA2ui = (items: unknown, data?: unknown) => {
  const messages: A2uiMessage[] = [
    { version: '1.0', createSurface: { surfaceId: 's', catalogId: WALLARM_A2UI_CATALOG_ID } },
  ];
  if (data !== undefined) {
    messages.push({
      version: '1.0',
      updateDataModel: { surfaceId: 's', path: '/top', value: data },
    });
  }
  messages.push({
    version: '1.0',
    updateComponents: {
      surfaceId: 's',
      components: [{ id: 'root', component: 'BarList', title: TITLE, items }],
    },
  });
  return render(
    <A2uiSurfaces
      catalog={createA2uiCatalog(CATALOG)}
      messages={messages}
      actions={[]}
      onAction={rstest.fn()}
    />,
  );
};

const renderJsonRender = (items: unknown, state?: unknown) =>
  render(
    <JsonRenderSurface
      catalog={createJsonRenderCatalog(CATALOG, [])}
      spec={specFromLines([
        ...(state === undefined
          ? []
          : [{ op: 'add' as const, path: '/state', value: { top: state } }]),
        { op: 'add', path: '/root', value: 'root' },
        {
          op: 'add',
          path: '/elements/root',
          value: { type: 'BarList', props: { title: TITLE, items }, children: [] },
        },
      ])}
      onAction={rstest.fn()}
    />,
  );

const renderOpenUi = (items: string, data?: Record<string, unknown>) =>
  render(
    <OpenUiSurface
      library={createOpenUiLibrary(CATALOG, [])}
      program={`root = BarList("${TITLE}", null, ${items})`}
      data={data}
      onAction={rstest.fn()}
      onError={rstest.fn()}
    />,
  );

/** The number and its sign are two nodes: each row's percent is found by its number. */
const expectPercents = async (percents: string[]) => {
  expect(await screen.findByText(TITLE)).toBeTruthy();
  expect(screen.getByText('/login')).toBeTruthy();
  for (const percent of percents) expect(screen.getByText(percent).textContent).toBe(`${percent}%`);
};

describe('BarList', () => {
  let warn: ReturnType<typeof rstest.spyOn>;
  beforeEach(() => {
    warn = rstest.spyOn(console, 'warn');
  });
  afterEach(() => {
    cleanup();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('shows the percent an item carries, in every format', async () => {
    renderA2ui(ITEMS);
    await expectPercents(['30', '10']);
    cleanup();
    renderJsonRender(ITEMS);
    await expectPercents(['30', '10']);
    cleanup();
    renderOpenUi(JSON.stringify(ITEMS));
    await expectPercents(['30', '10']);
  });

  it('shows a bound percent, in every format', async () => {
    renderA2ui({ '@path': '/top' }, ITEMS);
    await expectPercents(['30', '10']);
    cleanup();
    renderJsonRender({ $state: '/top' }, ITEMS);
    await expectPercents(['30', '10']);
    cleanup();
    renderOpenUi('$top', { top: ITEMS });
    await expectPercents(['30', '10']);
  });

  it('computes the percent of the rows shown for an item without one', async () => {
    renderA2ui(COMPUTED);
    await expectPercents(['75', '25']);
    cleanup();
    renderJsonRender(COMPUTED);
    await expectPercents(['75', '25']);
    cleanup();
    renderOpenUi(JSON.stringify(COMPUTED));
    await expectPercents(['75', '25']);
  });

  it('styles the percent sign of a passed percent like the computed one', async () => {
    const symbol = () => screen.getAllByText('%')[0]?.getAttribute('class');
    renderJsonRender(COMPUTED);
    await expectPercents(['75', '25']);
    const computed = symbol();
    cleanup();
    renderJsonRender(ITEMS);
    await expectPercents(['30', '10']);
    expect(computed).toBeTruthy();
    expect(symbol()).toBe(computed);
  });

  it('says "No data" for an empty list, in every format', async () => {
    renderA2ui([]);
    expect(await screen.findByText('No data')).toBeTruthy();
    cleanup();
    renderJsonRender([]);
    expect(await screen.findByText('No data')).toBeTruthy();
    cleanup();
    renderOpenUi('[]');
    expect(await screen.findByText('No data')).toBeTruthy();
  });

  it('holds a placeholder for a percent outside 0-100 and while a binding has not resolved', async () => {
    renderJsonRender([{ label: '/login', value: 60, percent: 130 }]);
    expect(await findPlaceholder('BarList')).toBeTruthy();
    cleanup();
    renderA2ui({ '@path': '/top' });
    expect(await findPlaceholder('BarList')).toBeTruthy();
    cleanup();
    renderOpenUi('$top');
    expect(await findPlaceholder('BarList')).toBeTruthy();
  });
});
