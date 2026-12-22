import { useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '../../../agent/index';
import { offPage } from '../../../agent/registry';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import { type ChartAddress, seriesModel } from '../../../collections/chartModel';
import { pointScale } from '../../../geometry/bandScale';
import { extent, linearScale } from '../../../geometry/linearScale';
import { linePath } from '../../../geometry/linePath';
import { cartesian } from '../../../primitives/chart/chartLayout';
import { chart } from '../../../primitives/chart/chartPrimitive';
import { checkComponent } from '../../../testing/checkComponent';
import { FIXTURES } from '../../../tests/fixtures';
import {
  ChartCells,
  ChartCursor,
  ChartLegend,
  ChartLegendItem,
  ChartPlot,
  ChartPoint,
  ChartRoot,
  ChartRows,
  ChartSeries,
  ChartTooltip,
  ChartTooltipItems,
} from './index';

// jsdom lays nothing out: the plot measures 400 × 200 as soon as it's observed, at the page's corner.
const original = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      this.callback(
        [{ target, contentRect: { width: 400, height: 200 } } as unknown as ResizeObserverEntry],
        this as unknown as ResizeObserver,
      );
    }
    unobserve() {
      // Nothing to stop: it reported once.
    }
    disconnect() {
      // Nothing to stop: it reported once.
    }
  } as unknown as typeof ResizeObserver;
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
const SERIES = [
  { key: 'a', label: 'Attacks', value: (d: (typeof DATA)[number]) => d.a },
  { key: 'b', label: 'Blocked', value: (d: (typeof DATA)[number]) => d.b },
];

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
  const model = seriesModel(data, { x: d => d.day, formatX: x => `Day ${x}`, series: SERIES });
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
      <ChartLegend aria-label='Series'>
        <ChartRows all>
          {row => (
            <ChartLegendItem key={row.key} row={row.key}>
              {row.label}
            </ChartLegendItem>
          )}
        </ChartRows>
      </ChartLegend>
      <ChartPlot
        layout={({ width, height }, m, rows) => {
          const x = pointScale(m.columns.length, [0, width]);
          const values = rows.flatMap(r => m.columns.map((_, c) => m.value(r, c)));
          const y = linearScale(extent(values) ?? [0, 1], [height, 0], { zero: true });
          return Object.assign(cartesian(m, { x: x.center, y, visibleRows: rows }), { x, y });
        }}
      >
        {({ width, height, layout }) => (
          <>
            <svg width={width} height={height} aria-hidden='true' data-testid='chart--svg'>
              <ChartRows>
                {row => (
                  <ChartSeries key={row.key} row={row.key} asChild>
                    <path
                      d={linePath(
                        model.columns.map((_, c) => {
                          const v = model.value(row.index, c);
                          return v === null ? null : [layout.x.center(c), layout.y(v)];
                        }),
                      )}
                    />
                  </ChartSeries>
                )}
              </ChartRows>
            </svg>
            <ChartCursor />
          </>
        )}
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
    // Blocked has no value on day 2: Down stays.
    await userEvent.keyboard('{ArrowDown}');
    expect(readout()).toHaveTextContent('Attacks, Day 2: 30');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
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
    expect(document.querySelectorAll('[data-slot="chart-series"]')).toHaveLength(1);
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
    const series = document.querySelectorAll('[data-slot="chart-series"]');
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
    const model = seriesModel(days, {
      x: d => d.day,
      series: keys.map(key => ({ key, label: key, value: d => d.day })),
    });
    const point = chart.config.slots.point as { attrs: (...args: never[]) => unknown };
    const attrs = point.attrs;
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

  it('the svg parts carry attributes only: no handlers, no bind', () => {
    const { slots } = chart.config;
    for (const slot of [slots.series, slots.point] as { on?: object; bind?: unknown }[]) {
      expect(slot.on).toBeUndefined();
      expect(slot.bind).toBeUndefined();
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

  it("pages points with readPoints, in the readout's words", () => {
    const created = chart.create(
      { model: seriesModel(DATA, { x: d => d.day, formatX: x => `Day ${x}`, series: SERIES }) },
      'c',
    );
    const page = chart.config.agent?.actions?.readPoints?.(created.api, {
      from: 3,
      limit: 3,
    } as never);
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
