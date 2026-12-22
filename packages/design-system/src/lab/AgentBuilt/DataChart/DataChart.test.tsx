import { afterAll, afterEach, beforeAll, describe, expect, it } from '@rstest/core';
import { act, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { renderStory } from '../../testing/labStory';
import * as stories from './DataChart.stories';

// jsdom lays nothing out: every plot measures 480 × 240 as soon as it's observed.
const original = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      this.callback(
        [{ target, contentRect: { width: 480, height: 240 } } as unknown as ResizeObserverEntry],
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
afterEach(cleanup);

const plotOf = (chart: string) => screen.getByTestId(`${chart}--plot`);
const readoutOf = (chart: string) => {
  const id = plotOf(chart).getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};
const tooltipRows = () =>
  [...document.querySelectorAll('[data-slot="data-chart-tooltip-row"]')].map(
    row => row.textContent,
  );
const settle = () => act(async () => undefined);

describe('DataChart: line', () => {
  it('is one tab stop; arrows walk the hours and the hover card says what the readout says', async () => {
    renderStory(stories.Line);
    await settle();
    expect(plotOf('line-chart')).toHaveAttribute('role', 'grid');
    expect(plotOf('line-chart')).toHaveAccessibleName('Attacks and blocks per hour');
    act(() => plotOf('line-chart').focus());
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(readoutOf('line-chart')).toBe('02:00: Attacks 193, Blocked 149');
    expect(tooltipRows()).toEqual(['02:00 · Attacks193', '02:00 · Blocked149']);
    expect(screen.getByTestId('line-chart--tooltip')).toHaveAttribute('aria-hidden', 'true');
    expect(plotOf('line-chart').style.getPropertyValue('--chart-x')).not.toBe('');
  });

  it('the legend hides a series and the hover card drops it', async () => {
    renderStory(stories.Line);
    await settle();
    await userEvent.click(screen.getByRole('button', { name: 'Blocked' }));
    expect(screen.getByRole('button', { name: 'Blocked' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    act(() => plotOf('line-chart').focus());
    await userEvent.keyboard('{End}');
    expect(readoutOf('line-chart')).toBe('23:00: Attacks 84');
    expect(tooltipRows()).toEqual(['23:00 · Attacks84']);
  });
});

describe('DataChart: stacked columns', () => {
  it('Up climbs the stack, and a hidden type leaves it', async () => {
    renderStory(stories.StackedColumns);
    await settle();
    act(() => plotOf('column-chart').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(readoutOf('column-chart')).toBe('SQL injection, Tue: 53');
    await userEvent.keyboard('{ArrowUp}');
    expect(readoutOf('column-chart')).toBe('XSS, Tue: 29');
    expect(document.querySelectorAll('[data-slot="chart-point"][data-active]')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'XSS' }));
    act(() => plotOf('column-chart').focus());
    await userEvent.keyboard('{ArrowUp}');
    expect(readoutOf('column-chart')).toBe('RCE, Tue: 11');
  });
});

describe('DataChart: heatmap', () => {
  it('walks hours and days; Ctrl+End reaches Sunday 23:00', async () => {
    renderStory(stories.Heatmap);
    await settle();
    expect(plotOf('heatmap')).toHaveAttribute('aria-rowcount', '7');
    expect(plotOf('heatmap')).toHaveAttribute('aria-colcount', '24');
    act(() => plotOf('heatmap').focus());
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(readoutOf('heatmap')).toBe('Tue 01:00: 102');
    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(readoutOf('heatmap')).toMatch(/^Sun 23:00: \d+$/);
    expect(tooltipRows()[0]).toMatch(/^Sun 23:00\d+$/);
  });
});

describe('DataChart: time series', () => {
  it('spaces the points by time, not by index', async () => {
    renderStory(stories.TimeSeries);
    await settle();
    act(() => plotOf('time-chart').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(readoutOf('time-chart')).toMatch(/^09:04: \d+$/);
    // 480px wide, 16px in from each end, 90 minutes across: minute 4 is at 16 + 4 / 90 × 448.
    const at = () => Number.parseFloat(plotOf('time-chart').style.getPropertyValue('--chart-x'));
    expect(at()).toBeCloseTo(16 + (4 / 90) * 448, 1);
    await userEvent.keyboard('{ArrowRight}');
    expect(at()).toBeCloseTo(16 + (9 / 90) * 448, 1);
    const ticks = [...document.querySelectorAll('[data-slot="data-chart-x-axis"] text')];
    expect(ticks.map(t => t.textContent)).toEqual([
      '09:00',
      '09:15',
      '09:30',
      '09:45',
      '10:00',
      '10:15',
      '10:30',
    ]);
  });
});

describe('DataChart: recharts', () => {
  it("anchors the cursor and the hover card on recharts' own scales", async () => {
    renderStory(stories.Recharts);
    await settle();
    await settle();
    act(() => plotOf('recharts-chart').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(readoutOf('recharts-chart')).toBe('Attacks, 01:00: 167');
    const x = Number.parseFloat(plotOf('recharts-chart').style.getPropertyValue('--chart-x'));
    // Recharts' x axis starts after the 40px y axis; hour 1 of 24 sits a step to the right of it.
    expect(x).toBeGreaterThan(40);
    expect(x).toBeLessThan(80);
    expect(tooltipRows()).toEqual(['01:00 · Attacks167']);
  });

  it('an agent reads the chart and shows a point over recharts', async () => {
    renderStory(stories.Recharts);
    await settle();
    const agent = createAgent();
    const [entry] = agent.snapshot().filter(c => c.component === 'chart');
    expect(entry).toMatchObject({
      label: 'Attacks and blocks per hour, drawn by recharts',
      columns: { count: 24, from: '00:00', to: '23:00' },
      series: [
        { label: 'Attacks', shown: true, points: 24 },
        { label: 'Blocked', shown: true, points: 24 },
      ],
    });
    expect(JSON.stringify(entry).length).toBeLessThan(2048);
    const shown = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showPoint', args: ['Blocked', '14:00'] }],
      }),
    );
    expect(shown.ok, shown.error?.message).toBe(true);
    expect(readoutOf('recharts-chart')).toMatch(/^Blocked, 14:00: \d+$/);
    expect(tooltipRows()).toHaveLength(1);
    const hide = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showSeries', args: ['Attacks', false] }],
      }),
    );
    expect(hide.ok, hide.error?.message).toBe(true);
    expect(screen.getByRole('button', { name: 'Attacks' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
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
