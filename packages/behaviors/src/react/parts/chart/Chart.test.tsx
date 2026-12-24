import { useState } from 'react';

import { afterAll, afterEach, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createAgent } from '../../../agent/index';
import { offPage } from '../../../agent/registry';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import { rowsToSeries } from '../../../collections/chartData';
import type { ChartAddress, ChartModel } from '../../../collections/chartModel';
import { chartActions } from '../../../primitives/chart/chartAgent';
import { cartesianLayout } from '../../../primitives/chart/chartLayout';
import { chart } from '../../../primitives/chart/chartPrimitive';
import { checkComponent } from '../../../testing/checkComponent';
import { FIXTURES } from '../../../tests/fixtures';
import {
  ChartCells,
  ChartCursor,
  ChartLegend,
  ChartLine,
  ChartPlot,
  ChartPoint,
  ChartRects,
  ChartRoot,
  ChartRows,
  ChartSurface,
  ChartTooltip,
  ChartTooltipItems,
} from './index';

// jsdom lays nothing out: the plot measures 400 × 200 as soon as it's observed, at the page's corner.
const original = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = class implements ResizeObserver {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      const box = [{ inlineSize: 400, blockSize: 200 }];
      const contentRect = { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: 200 };
      const rect = { ...contentRect, width: 400, height: 200, toJSON: () => rect };
      this.callback(
        [
          {
            target,
            contentRect: rect,
            borderBoxSize: box,
            contentBoxSize: box,
            devicePixelContentBoxSize: box,
          },
        ],
        this,
      );
    }
    unobserve() {
      // Nothing to stop: it reported once.
    }
    disconnect() {
      // Nothing to stop: it reported once.
    }
  };
});
afterAll(() => {
  globalThis.ResizeObserver = original;
});
afterEach(() => {
  cleanup();
  offPage.clear();
  setAnnouncer(undefined);
});

const DATA = [
  { day: 1, a: 10, b: 4 },
  { day: 2, a: 30, b: null },
  { day: 3, a: 20, b: 8 },
  { day: 4, a: 50, b: 6 },
  { day: 5, a: 40, b: 2 },
];
const SERIES = { a: 'Attacks', b: { label: 'Blocked', tone: 'green' } };
// Columns at x 0, 100 … 400; values 0..50 over 200px, 4px a unit: no gutters, no rounding.
const LAYOUT = (
  model: ChartModel,
  size: { width: number; height: number },
  rows: readonly number[],
) => cartesianLayout(model, size, rows, { x: { scale: 'point' }, y: { nice: false }, margin: 0 });

function Line({
  data = DATA,
  onActiveChange,
  onHiddenChange,
  readout,
  ...rest
}: {
  'data-analytics-id'?: string;
  data?: typeof DATA;
  onActiveChange?: (active: ChartAddress | null) => void;
  onHiddenChange?: (hidden: string[]) => void;
  readout?: 'point' | 'column';
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const model = rowsToSeries(data, { x: 'day', formatX: x => `Day ${String(x)}`, series: SERIES });
  const handleHiddenChange = (next: string[]) => {
    setHidden(next);
    onHiddenChange?.(next);
  };
  return (
    <ChartRoot
      model={model}
      label='Attack volume'
      readout={readout}
      hidden={hidden}
      onHiddenChange={handleHiddenChange}
      onActiveChange={onActiveChange}
      data-testid='chart'
      {...rest}
    >
      <ChartLegend />
      <ChartPlot layout={LAYOUT}>
        <ChartSurface data-testid='chart--svg'>
          <ChartRows>{row => <ChartLine key={row.key} row={row.key} />}</ChartRows>
          <ChartCursor />
        </ChartSurface>
      </ChartPlot>
      <ChartTooltip>
        <ChartTooltipItems>
          {point => (
            <div key={point.pointKey} data-testid='tooltip-row'>
              {point.rowLabel}: {point.valueText}
            </div>
          )}
        </ChartTooltipItems>
      </ChartTooltip>
    </ChartRoot>
  );
}

const plot = () => screen.getByTestId('chart--plot');
const readout = () => {
  const id = plot().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
};
const tooltipRows = () => screen.queryAllByTestId('tooltip-row').map(el => el.textContent);

describe('Chart', () => {
  it('is one tab stop: a grid named and described, over an aria-hidden drawing', () => {
    render(<Line />);
    expect(plot()).toHaveAttribute('role', 'grid');
    expect(plot()).toHaveAttribute('aria-roledescription', 'chart');
    expect(plot()).toHaveAttribute('tabindex', '0');
    expect(plot()).toHaveAccessibleName('Attack volume');
    expect(plot()).toHaveAccessibleDescription(
      '2 series, 9 points, values 2 to 50. Left and Right move along a row, Up and Down across rows, Home and End to the ends.',
    );
    expect(screen.getByTestId('chart--svg')).toHaveAttribute('aria-hidden', 'true');
    expect(plot()).not.toHaveAttribute('aria-activedescendant');
    // The legend's toggles are the only other tab stops.
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Attacks', 'Blocked']);
  });

  it('Tab lands on the first point; arrows walk and cross, skipping missing values', async () => {
    const onActiveChange = rs.fn();
    render(<Line onActiveChange={onActiveChange} />);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(plot()).toHaveFocus();
    expect(readout()).toHaveTextContent('Attacks, Day 1: 10');
    expect(readout()).toHaveAttribute('role', 'gridcell');
    expect(readout()?.parentElement).toHaveAttribute('role', 'row');
    await userEvent.keyboard('{ArrowRight}');
    expect(readout()).toHaveTextContent('Attacks, Day 2: 30');
    expect(readout()).toHaveAttribute('aria-colindex', '2');
    // Blocked has no value on day 2: Down lands on its nearest day, 1 (a tie goes earlier).
    await userEvent.keyboard('{ArrowDown}');
    expect(readout()).toHaveTextContent('Blocked, Day 1: 4');
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(readout()).toHaveTextContent('Blocked, Day 3: 8');
    expect(readout()?.parentElement).toHaveAttribute('aria-rowindex', '2');
    await userEvent.keyboard('{End}');
    expect(readout()).toHaveTextContent('Blocked, Day 5: 2');
    expect(onActiveChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'list-navigation' });
  });

  it('shows the tooltip on the active point, saying what the readout says; Escape hides it', async () => {
    render(<Line />);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}');
    const tooltip = screen.getByTestId('chart--tooltip');
    expect(tooltip).toHaveAttribute('aria-hidden', 'true');
    expect(tooltipRows()).toEqual(['Attacks: 30']);
    expect(readout()?.textContent).toContain(tooltipRows()[0]?.split(': ')[1]);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByTestId('chart--tooltip')).toBeNull();
    // The point stays active; the next move shows the tooltip again.
    expect(readout()).toHaveTextContent('Attacks, Day 2: 30');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('chart--tooltip')).toBeInTheDocument();
  });

  it('reads a whole column with readout="column", and a point when crossing rows', async () => {
    render(<Line readout='column' />);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(readout()).toHaveTextContent('Day 3: Attacks 20, Blocked 8');
    expect(tooltipRows()).toEqual(['Attacks: 20', 'Blocked: 8']);
    await userEvent.keyboard('{ArrowDown}');
    expect(readout()).toHaveTextContent('Blocked, Day 3: 8');
  });

  it('follows the pointer through the layout, without focus, and clears on leave', () => {
    render(<Line />);
    const at = (clientX: number, clientY: number) =>
      fireEvent.pointerMove(plot(), { clientX, clientY });
    // Columns at x 0, 100, 200, 300, 400; Attacks at day 3 is y 200 - 20 × 4 = 120.
    at(190, 125);
    expect(plot()).toHaveAttribute('data-source', 'pointer');
    expect(readout()).toHaveTextContent('Attacks, Day 3: 20');
    expect(screen.getByTestId('chart--plot').style.getPropertyValue('--chart-x')).toBe('200px');
    expect(screen.getByTestId('chart--cursor')).toBeInTheDocument();
    // Lower down, Blocked (y 168) is nearer.
    at(205, 170);
    expect(readout()).toHaveTextContent('Blocked, Day 3: 8');
    fireEvent.pointerLeave(plot());
    expect(plot()).not.toHaveAttribute('aria-activedescendant');
    expect(screen.queryByTestId('chart--cursor')).toBeNull();
  });

  it('the legend hides a series, says so, and the keys skip it', async () => {
    const announced: string[] = [];
    setAnnouncer(text => announced.push(text));
    const onHiddenChange = rs.fn();
    render(<Line onHiddenChange={onHiddenChange} />);
    const blocked = screen.getByRole('button', { name: 'Blocked' });
    expect(blocked).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(blocked);
    expect(blocked).toHaveAttribute('aria-pressed', 'false');
    expect(onHiddenChange).toHaveBeenCalledWith(['b']);
    expect(announced).toEqual(['Blocked hidden']);
    expect(screen.getAllByTestId(/^chart--line-/)).toHaveLength(1);
    expect(plot()).toHaveAttribute('aria-rowcount', '1');
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(readout()).toHaveTextContent('Attacks, Day 1: 10');
  });

  it("hiding the keys' series keeps their column: the next key moves from there", async () => {
    render(<Line />);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(readout()).toHaveTextContent('Blocked, Day 3: 8');
    await userEvent.click(screen.getByRole('button', { name: 'Blocked' }));
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(readout()).toHaveTextContent('Attacks, Day 4: 50');
  });

  it('a legend item under the pointer dims the other series', () => {
    render(<Line />);
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Attacks' }));
    const series = screen.getAllByTestId(/^chart--line-/);
    expect(series[0]).toHaveAttribute('data-emphasized', '');
    expect(series[1]).toHaveAttribute('data-dimmed', '');
  });

  it('keeps the active point on its key when the data refreshes', async () => {
    const onActiveChange = rs.fn();
    const { rerender } = render(<Line onActiveChange={onActiveChange} />);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(readout()).toHaveTextContent('Attacks, Day 2: 30');
    // A new day in front: the same point is now the third column.
    rerender(<Line data={[{ day: 0, a: 1, b: 1 }, ...DATA]} onActiveChange={onActiveChange} />);
    await act(async () => undefined);
    expect(readout()).toHaveTextContent('Attacks, Day 2: 30');
    expect(readout()).toHaveAttribute('aria-colindex', '3');
    expect(onActiveChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'item-removed' });
  });

  it('gives the readout a new id at each move, so a screen reader announces it', async () => {
    render(<Line />);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}');
    const first = plot().getAttribute('aria-activedescendant');
    await userEvent.keyboard('{ArrowRight}');
    const second = plot().getAttribute('aria-activedescendant');
    expect(first).toBeTruthy();
    expect(second).not.toBe(first);
    expect(readout()).toHaveTextContent('Attacks, Day 3: 20');
  });

  it('a key press recomputes the two points it changes, not all 500', async () => {
    const days = Array.from({ length: 100 }, (_, day) => ({ day }));
    const keys = ['a', 'b', 'c', 'd', 'e'];
    const model = rowsToSeries(days, {
      x: 'day',
      series: Object.fromEntries(keys.map(key => [key, { value: 'day' as const }])),
    });
    const point = chart.config.slots.point;
    const attrs = point.attrs;
    if (!attrs) throw new Error('The point slot has no attrs.');
    let calls = 0;
    point.attrs = (...args) => {
      calls++;
      return attrs(...args);
    };
    try {
      render(
        <ChartRoot model={model} label='Many'>
          <ChartPlot data-testid='chart--plot'>
            <svg aria-hidden='true'>
              <ChartRows>
                {row => (
                  <ChartCells key={row.key}>
                    {cell => (
                      <ChartPoint
                        key={cell.pointKey}
                        row={row.key}
                        column={cell.address.column}
                        asChild
                      >
                        <circle />
                      </ChartPoint>
                    )}
                  </ChartCells>
                )}
              </ChartRows>
            </svg>
          </ChartPlot>
        </ChartRoot>,
      );
      act(() => plot().focus());
      await userEvent.keyboard('{ArrowRight}');
      calls = 0;
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
      // Two points a move (the one left and the one reached), each computed in render and commit.
      expect(calls).toBeLessThanOrEqual(5 * 2 * 2);
      expect(document.querySelectorAll('[data-active]').length).toBeGreaterThan(0);
    } finally {
      point.attrs = attrs;
    }
  });

  it('is an image saying "No data" with nothing to draw', () => {
    render(<Line data={[]} />);
    expect(plot()).toHaveAttribute('role', 'img');
    expect(plot()).toHaveAccessibleName('Attack volume. No data');
    expect(plot()).not.toHaveAttribute('tabindex');
  });

  it("fills the legend and the tooltip by itself, in the readout's words", async () => {
    render(
      <ChartRoot
        model={rowsToSeries(DATA, { x: 'day', formatX: x => `Day ${String(x)}`, series: SERIES })}
      >
        <ChartLegend data-testid='legend' />
        <ChartPlot data-testid='chart--plot' layout={LAYOUT} />
        <ChartTooltip data-testid='tip' />
      </ChartRoot>,
    );
    expect(screen.getByTestId('legend')).toHaveAccessibleName('Series');
    expect(screen.getAllByRole('button').map(b => [b.textContent, b.dataset.tone])).toEqual([
      ['Attacks', undefined],
      ['Blocked', 'green'],
    ]);
    act(() => plot().focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('tip')).toHaveTextContent('Attacks, Day 2: 30');
  });

  it('draws marks from the plot geometry, one rect active a move', async () => {
    render(
      <ChartRoot model={rowsToSeries(DATA, { x: 'day', series: SERIES })} data-testid='bars'>
        <ChartPlot layout={(m, size, rows) => cartesianLayout(m, size, rows, { stacked: true })}>
          <ChartSurface>
            <ChartRects row='a' />
            <ChartRects row='b' />
          </ChartSurface>
        </ChartPlot>
      </ChartRoot>,
    );
    expect(screen.getByTestId('bars--rects-b')).toHaveAttribute('data-tone', 'green');
    // Blocked misses day 2: no rect there.
    expect(screen.getByTestId('bars--rects-b').querySelectorAll('rect')).toHaveLength(4);
    act(() => screen.getByTestId('bars--plot').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(document.querySelectorAll('rect[data-active]')).toHaveLength(1);
    expect(screen.getByTestId('bars--rect-a-2')).toHaveAttribute('data-active', '');
  });

  it('a mark outside a plot is a development error', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <ChartRoot model={rowsToSeries(DATA, { x: 'day', series: SERIES })}>
          <ChartLine row='a' />
        </ChartRoot>,
      ),
    ).toThrow(/inside <ChartPlot>/);
    error.mockRestore();
  });

  it('takes a geometry from elsewhere: keys, pointer and tooltip run on the root layout', async () => {
    const layout = {
      locate: ({ column }: ChartAddress) => ({ x: column * 10, y: 5 }),
      pick: (x: number) => ({ row: 0, column: Math.round(x / 10) }),
    };
    render(
      <ChartRoot
        model={rowsToSeries(DATA, { x: 'day', series: SERIES })}
        layout={layout}
        data-testid='chart'
      >
        <ChartPlot />
        <ChartTooltip data-testid='tip' />
      </ChartRoot>,
    );
    fireEvent.pointerMove(plot(), { clientX: 21, clientY: 0 });
    expect(readout()).toHaveTextContent('Attacks, 3: 20');
    expect(plot().style.getPropertyValue('--chart-x')).toBe('20px');
    expect(screen.getByTestId('tip')).toHaveTextContent('Attacks, 3: 20');
  });

  it('the svg parts carry attributes only: no handlers, no bind', () => {
    const { slots } = chart.config;
    for (const slot of [slots.series, slots.point]) {
      expect('on' in slot ? slot.on : undefined).toBeUndefined();
      expect('bind' in slot ? slot.bind : undefined).toBeUndefined();
    }
  });
});

describe('agent', () => {
  it('reads a bounded summary and shows a point without moving focus', async () => {
    render(<Line />);
    await act(async () => undefined);
    const agent = createAgent();
    const [entry] = agent.snapshot().filter(c => c.component === 'chart');
    expect(entry).toMatchObject({
      label: 'Attack volume',
      shape: 'series',
      columns: { count: 5, from: 'Day 1', to: 'Day 5' },
      series: [
        { label: 'Attacks', shown: true, points: 5, missing: 0, min: '10', max: '50', last: '40' },
        { label: 'Blocked', shown: true, points: 4, missing: 1, min: '2', max: '8', last: '2' },
      ],
      active: null,
    });
    expect(entry?.actions).toEqual(['readPoints', 'showPoint', 'showSeries']);
    const shown = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showPoint', args: ['Blocked', 'Day 4'] }],
      }),
    );
    expect(shown.ok, shown.error?.message).toBe(true);
    expect(readout()).toHaveTextContent('Blocked, Day 4: 6');
    expect(plot()).not.toHaveFocus();
    expect(tooltipRows()).toEqual(['Blocked: 6']);
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showPoint', args: ['Blocked', 'Day 2'] }],
      }),
    );
    expect(refused.ok).toBe(false);
    expect(readout()).toHaveTextContent('Blocked, Day 4: 6');
  });

  it('forwards every chart action to the agent', () => {
    expect(Object.keys(chart.config.agent?.actions ?? {})).toEqual(Object.keys(chartActions));
  });

  it("pages points with readPoints, in the readout's words", () => {
    const created = chart.create(
      { model: rowsToSeries(DATA, { x: 'day', formatX: x => `Day ${String(x)}`, series: SERIES }) },
      'c',
    );
    // The primitive's surface forwards to `chartActions`; there an action's arguments are typed.
    const page = chartActions.readPoints(created.api, { from: 3, limit: 3 });
    expect(page).toEqual({
      rows: [
        { series: 'Attacks', x: 'Day 4', value: '50' },
        { series: 'Attacks', x: 'Day 5', value: '40' },
        { series: 'Blocked', x: 'Day 1', value: '4' },
      ],
      total: 10,
      nextFrom: 6,
    });
  });
});

describe('checkComponent', () => {
  it('names, test ids, analytics, conventions, server and direction hold', async () => {
    const report = await checkComponent(
      extra => {
        render(<Line {...extra} />);
        return screen.getByTestId('chart');
      },
      // Series and legend items repeat their test ids (a consumer keys them), and the root holds
      // several controls (the plot and the legend), so its analytics id stays on it.
      {
        name: 'Chart',
        primitive: FIXTURES.chart,
        act,
        exempt: ['add the key to each repeated part', '(wrapper)'],
      },
    );
    expect(report.problems).toEqual([]);
  });
});
