import { afterAll, afterEach, beforeAll, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rowsToSeries } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, formatReport } from '@wallarm-org/behaviors/testing';

import { chartSeriesColor } from '../../../recipes';
import { renderStory } from '../../testing/labStory';
import * as stories from './DataChart.stories';
import {
  DataChart,
  DataChartBars,
  DataChartLegend,
  DataChartLine,
  DataChartPlot,
  DataChartTooltip,
  DataChartXAxis,
} from './index';

// jsdom lays nothing out: every plot measures 480 × 240 as soon as it's observed.
const original = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = class implements ResizeObserver {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      const size = [{ inlineSize: 480, blockSize: 240 }];
      const contentRect = {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 480,
        bottom: 240,
        width: 480,
        height: 240,
        toJSON: () => ({}),
      };
      this.callback(
        [
          {
            target,
            contentRect,
            borderBoxSize: size,
            contentBoxSize: size,
            devicePixelContentBoxSize: size,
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
afterEach(cleanup);

const plotOf = (chart: string) => screen.getByTestId(`${chart}--plot`);
const readoutOf = (chart: string) => {
  const id = plotOf(chart).getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};
const textOf = (chart: string, id: string) => screen.queryByTestId(`${chart}--${id}`)?.textContent;
const ticks = (chart: string, side: 'bottom' | 'left') =>
  [...screen.getByTestId(`${chart}--axis-${side}`).querySelectorAll('text')].map(t => ({
    label: t.textContent,
    y: Number(t.getAttribute('y')),
  }));
const settle = () => act(async () => undefined);
const focus = async (chart: string, keys: string) => {
  act(() => plotOf(chart).focus());
  await userEvent.keyboard(keys);
};

describe('DataChart: line', () => {
  it('is one tab stop; arrows walk the hours and the hover card says what the readout says', async () => {
    renderStory(stories.Line);
    await settle();
    expect(plotOf('line-chart')).toHaveAttribute('role', 'grid');
    expect(plotOf('line-chart')).toHaveAccessibleName('Attacks and blocks per hour');
    await focus('line-chart', '{ArrowRight}{ArrowRight}');
    expect(readoutOf('line-chart')).toBe('02:00: Attacks 193, Blocked 149');
    expect(textOf('line-chart', 'tooltip-title')).toBe('02:00');
    expect(textOf('line-chart', 'tooltip-row-attacks')).toBe('Attacks193');
    expect(textOf('line-chart', 'tooltip-row-blocked')).toBe('Blocked149');
    expect(screen.getByTestId('line-chart--tooltip')).toHaveAttribute('aria-hidden', 'true');
    expect(plotOf('line-chart').style.getPropertyValue('--chart-x')).not.toBe('');
  });

  it('fills the legend from the series and hides one on a press', async () => {
    renderStory(stories.Line);
    await settle();
    expect(screen.getByRole('group', { name: 'Series' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Blocked' }));
    expect(screen.getByRole('button', { name: 'Blocked' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await focus('line-chart', '{End}');
    expect(readoutOf('line-chart')).toBe('23:00: Attacks 84');
    expect(textOf('line-chart', 'tooltip-row-blocked')).toBeUndefined();
  });

  it('keeps every value label inside the chart, below the legend, and labels the hours', async () => {
    renderStory(stories.Line);
    await settle();
    const left = ticks('line-chart', 'left');
    expect(left.map(t => t.label)).toEqual(['0', '100', '200', '300']);
    for (const tick of left) expect(tick.y).toBeGreaterThanOrEqual(5);
    expect(ticks('line-chart', 'bottom')[1]?.label).toBe('03:00');
  });

  it('draws only kit parts: every mark in the svg is a chart slot', async () => {
    renderStory(stories.Line);
    await settle();
    const surface = screen.getByTestId('line-chart--surface');
    expect(surface).toHaveAttribute('aria-hidden', 'true');
    const slots = [...surface.children].map(child => child.getAttribute('data-slot'));
    expect(slots).toEqual([
      'chart-grid',
      'chart-axis',
      'chart-axis',
      'chart-series',
      'chart-series',
    ]);
  });
});

describe('DataChart: stacked columns', () => {
  it('reads the day, Up climbs the stack, and a hidden type leaves it', async () => {
    renderStory(stories.StackedColumns);
    await settle();
    await focus('column-chart', '{ArrowRight}');
    expect(readoutOf('column-chart')).toBe('Tue: SQL injection 53, XSS 29, RCE 11');
    await userEvent.keyboard('{ArrowUp}');
    expect(readoutOf('column-chart')).toBe('XSS, Tue: 29');
    expect(screen.getByTestId('column-chart--rect-xss-Tue')).toHaveAttribute('data-active', '');
    expect(document.querySelectorAll('rect[data-active]')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'XSS' }));
    await focus('column-chart', '{ArrowDown}{ArrowUp}');
    expect(readoutOf('column-chart')).toBe('RCE, Tue: 11');
  });
});

describe('DataChart: heatmap', () => {
  it('walks hours and days, names the cell and labels the hours', async () => {
    renderStory(stories.Heatmap);
    await settle();
    expect(plotOf('heatmap')).toHaveAttribute('aria-rowcount', '7');
    expect(plotOf('heatmap')).toHaveAttribute('aria-colcount', '24');
    const hours = ticks('heatmap', 'bottom').map(t => t.label);
    expect(hours[0]).toBe('00:00');
    expect(hours.length).toBeGreaterThan(3);
    expect(ticks('heatmap', 'left').map(t => t.label)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    await focus('heatmap', '{ArrowRight}{ArrowDown}');
    expect(readoutOf('heatmap')).toBe('Tue 01:00: 102');
    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(readoutOf('heatmap')).toMatch(/^Sun 23:00: \d+$/);
    expect(textOf('heatmap', 'tooltip-title')).toBe('Sun · 23:00');
    expect(textOf('heatmap', 'tooltip-row-Sun')).toMatch(/^Attacks\d+$/);
  });
});

describe('DataChart: time series from raw events', () => {
  it('buckets the log into 5 minutes, quiet ones reading 0, on a time axis', async () => {
    renderStory(stories.TimeSeries);
    await settle();
    expect(plotOf('time-chart')).toHaveAttribute('role', 'listbox');
    await focus('time-chart', '{ArrowRight}');
    expect(readoutOf('time-chart')).toMatch(/^09:05: \d+$/);
    await focus('time-chart', '{Home}{PageDown}{PageDown}{PageDown}{PageDown}');
    expect(readoutOf('time-chart')).toBe('09:40: 0');
    expect(ticks('time-chart', 'bottom').every(t => /^\d\d:\d\d$/.test(t.label ?? ''))).toBe(true);
  });
});

describe('DataChart: mixed and top types', () => {
  it('lays bars and a line on the same column centers', async () => {
    renderStory(stories.Mixed);
    await settle();
    const bar = screen.getByTestId('mixed-chart--rect-attacks-14');
    const center = Number(bar.getAttribute('x')) + Number(bar.getAttribute('width')) / 2;
    await focus('mixed-chart', '{ArrowRight}'.repeat(14));
    expect(readoutOf('mixed-chart')).toMatch(/^14:00: /);
    expect(
      Number.parseFloat(plotOf('mixed-chart').style.getPropertyValue('--chart-x')),
    ).toBeCloseTo(center, 3);
  });

  it('stands bars of two series side by side, each on its own slice', async () => {
    const data = rowsToSeries(
      [
        { d: 'Mon', a: 100, b: 10 },
        { d: 'Tue', a: 50, b: 40 },
      ],
      { x: 'd', series: ['a', 'b'] },
    );
    render(
      <DataChart data={data} label='Grouped' data-testid='grouped'>
        <DataChartPlot>
          <DataChartBars />
        </DataChartPlot>
      </DataChart>,
    );
    await settle();
    const [a, b] = ['a', 'b'].map(key => screen.getByTestId(`grouped--rect-${key}-Mon`));
    const x = (rect?: Element) => Number(rect?.getAttribute('x'));
    const width = (rect?: Element) => Number(rect?.getAttribute('width'));
    expect(width(a)).toBeCloseTo(width(b), 6);
    expect(x(b)).toBeCloseTo(x(a) + width(a), 6);
  });

  it('colors an unknown tone from the palette, not slate', () => {
    expect(chartSeriesColor({ index: 0, tone: 'bleu' })).toBe(chartSeriesColor({ index: 0 }));
    expect(chartSeriesColor({ index: 0, tone: 'green' })).toBe('text-green-500');
  });

  it('counts the log by type and folds the rest into Other', async () => {
    renderStory(stories.TopTypes);
    await settle();
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual([
      'sqli',
      'xss',
      'rce',
      'Other',
    ]);
  });
});

describe('DataChart: agent', () => {
  it('reads the chart and shows a point in the words of the readout and the hover card', async () => {
    renderStory(stories.Line);
    await settle();
    const agent = createAgent();
    const [entry] = agent.snapshot().filter(c => c.component === 'chart');
    expect(entry).toMatchObject({
      label: 'Attacks and blocks per hour',
      columns: { count: 24, from: '00:00', to: '23:00' },
      series: [
        { label: 'Attacks', shown: true, points: 24 },
        { label: 'Blocked', shown: true, points: 24 },
      ],
    });
    const shown = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showPoint', args: ['Blocked', '14:00'] }],
      }),
    );
    expect(shown.ok, shown.error?.message).toBe(true);
    expect(readoutOf('line-chart')).toMatch(/^14:00: Attacks \d+, Blocked (\d+)$/);
    const value = readoutOf('line-chart')?.split('Blocked ')[1];
    expect(textOf('line-chart', 'tooltip-row-blocked')).toBe(`Blocked${value}`);
  });
});

describe('DataChart: checkComponent', () => {
  it('names, test ids, analytics, conventions and server hold', async () => {
    const data = rowsToSeries(
      [
        { day: 'Mon', a: 1, b: 2 },
        { day: 'Tue', a: 3, b: 1 },
      ],
      { x: 'day', series: { a: 'Attacks', b: 'Blocked' } },
    );
    const report = await checkComponent(
      extra => {
        const root = render(
          <DataChart data={data} label='Attacks' {...extra}>
            <DataChartLegend />
            <DataChartPlot>
              <DataChartXAxis />
              <DataChartLine />
            </DataChartPlot>
            <DataChartTooltip />
          </DataChart>,
        ).container.firstElementChild;
        if (!root) throw new Error('Nothing rendered');
        return root;
      },
      // The root holds the plot and the legend, so its analytics id stays on it; series colors are
      // the DS chart palette (`chartSeriesColor`), palette colors by design.
      {
        name: 'DataChart',
        act,
        exempt: ['add the key to each repeated part', '(wrapper)', 'not a palette color'],
      },
    );
    expect(formatReport(report)).not.toMatch(/^FAIL/m);
  });
});

describe('DataChart: loading', () => {
  it('is an image saying it loads, with a status', async () => {
    renderStory(stories.Loading);
    await settle();
    expect(plotOf('loading-chart')).toHaveAttribute('role', 'img');
    expect(plotOf('loading-chart')).toHaveAccessibleName('Attacks per hour. Loading');
    expect(screen.getByTestId('loading-chart--empty')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('loading-chart--empty')).toHaveTextContent('Loading attacks…');
  });
});
