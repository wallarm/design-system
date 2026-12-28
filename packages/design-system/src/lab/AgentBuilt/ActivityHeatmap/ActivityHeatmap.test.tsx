import type { ReactNode } from 'react';

import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  click,
  fixture,
  formatReport,
  hover,
  keys,
  mount,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import { activityHeatmap } from './activityHeatmapPrimitive';
import {
  ActivityHeatmap,
  ActivityHeatmapBlank,
  ActivityHeatmapCell,
  type ActivityHeatmapProps,
  ActivityHeatmapRow,
  ActivityHeatmapTooltip,
  heatmapRows,
} from './index';

// January 2026 starts on a Thursday and ends on a Saturday.
const COUNTS: Record<string, number> = { '2026-01-05': 3, '2026-01-06': 12, '2026-01-12': 1 };
const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'the root');
const cell = (day: string) => screen.getByTestId(`activity-heatmap--cell-${day}`);
const tick = () => act(() => settle());

function Heatmap({ children, ...props }: Partial<ActivityHeatmapProps> & { children?: ReactNode }) {
  return (
    <ActivityHeatmap
      aria-label='Activity in January 2026'
      data-testid='activity-heatmap'
      {...props}
    >
      {heatmapRows('2026-01-01', '2026-01-31').map(row => (
        <ActivityHeatmapRow key={row.weekday} value={String(row.weekday)}>
          {row.days.map(day =>
            day.inRange ? (
              <ActivityHeatmapCell key={day.date} value={day.date} count={COUNTS[day.date] ?? 0} />
            ) : (
              <ActivityHeatmapBlank key={day.date} value={day.date} />
            ),
          )}
        </ActivityHeatmapRow>
      ))}
      <ActivityHeatmapTooltip />
      {children}
    </ActivityHeatmap>
  );
}

const markup = `<root aria-label="Activity">
  <row value="0"><cell value="2026-01-04" count="0"></cell><cell value="2026-01-11" count="2"></cell></row>
  <row value="1"><cell value="2026-01-05" count="1"></cell><cell value="2026-01-12" count="0"></cell></row>
</root>`;

it('ActivityHeatmap passes checkComponent', async () => {
  const report = await checkComponent(
    extra => root(render(<Heatmap defaultValue='2026-01-05' {...extra} />)),
    {
      name: 'ActivityHeatmap',
      pattern: 'grid',
      act,
      parts: {
        ActivityHeatmapRow: (extra, part) =>
          root(
            render(
              <ActivityHeatmap aria-label='Activity' {...extra}>
                <ActivityHeatmapRow value='0' {...part}>
                  <ActivityHeatmapCell value='2026-01-04' count={1} />
                </ActivityHeatmapRow>
              </ActivityHeatmap>,
            ),
          ),
        ActivityHeatmapCell: (extra, part) =>
          root(
            render(
              <ActivityHeatmap aria-label='Activity' {...extra}>
                <ActivityHeatmapRow value='0'>
                  <ActivityHeatmapCell value='2026-01-04' count={1} {...part} />
                </ActivityHeatmapRow>
              </ActivityHeatmap>,
            ),
          ),
        ActivityHeatmapBlank: (extra, part) =>
          root(
            render(
              <ActivityHeatmap aria-label='Activity' {...extra}>
                <ActivityHeatmapRow value='0'>
                  <ActivityHeatmapBlank value='2026-01-03' {...part} />
                  <ActivityHeatmapCell value='2026-01-04' count={1} />
                </ActivityHeatmapRow>
              </ActivityHeatmap>,
            ),
          ),
        ActivityHeatmapTooltip: (extra, part) =>
          root(
            render(
              <ActivityHeatmap aria-label='Activity' {...extra}>
                <ActivityHeatmapRow value='0'>
                  <ActivityHeatmapCell value='2026-01-04' count={1} />
                </ActivityHeatmapRow>
                <ActivityHeatmapTooltip {...part} />
              </ActivityHeatmap>,
            ),
          ),
      },
      primitive: fixture(activityHeatmap, { defaultValue: '2026-01-05' }, markup, [
        'ArrowRight',
        'ArrowLeft',
      ]),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('names every day and colors it by count', () => {
  render(<Heatmap />);
  expect(screen.getAllByRole('gridcell')).toHaveLength(31);
  expect(screen.getAllByRole('row')).toHaveLength(7);
  expect(cell('2026-01-06').getAttribute('aria-label')).toBe(
    '12 events on Tuesday, January 6, 2026',
  );
  expect(cell('2026-01-12').getAttribute('aria-label')).toBe('1 event on Monday, January 12, 2026');
  expect(cell('2026-01-06').getAttribute('data-level')).toBe('4');
  expect(cell('2026-01-05').getAttribute('data-level')).toBe('2');
  expect(cell('2026-01-07').getAttribute('data-level')).toBe('0');
  expect(screen.getByTestId('activity-heatmap--blank-2025-12-28').getAttribute('aria-hidden')).toBe(
    'true',
  );
});

it('is one tab stop, on the selected day', async () => {
  render(<Heatmap defaultValue='2026-01-12' />);
  await tick();
  const stops = screen.getAllByRole('gridcell').filter(el => el.tabIndex === 0);
  expect(stops).toEqual([cell('2026-01-12')]);
});

it('arrows move a week across and a day down, and stop at the edges', async () => {
  render(<Heatmap defaultValue='2026-01-01' />);
  await tick();
  cell('2026-01-01').focus();
  let prevented: boolean[] = [];
  document.addEventListener('keydown', event => prevented.push(event.defaultPrevented));
  // Every arrow is handled, at an edge too, so the page never scrolls under the grid.
  const press = async (key: string, at: string) => {
    prevented = [];
    await act(() => keys(document, [key]));
    expect(document.activeElement).toBe(cell(at));
    expect(prevented).toEqual([true]);
  };
  await press('ArrowUp', '2026-01-01'); // Thursday, but no Wednesday in range above it
  await press('ArrowRight', '2026-01-08');
  await press('ArrowDown', '2026-01-09');
  await press('ArrowLeft', '2026-01-02');
  await press('ArrowLeft', '2026-01-02'); // no week before
  await press('ArrowUp', '2026-01-01');
  await press('ArrowDown', '2026-01-02');
  await press('ArrowDown', '2026-01-03');
  await press('ArrowDown', '2026-01-03'); // Saturday is the last row
  await press('End', '2026-01-31');
  await press('Home', '2026-01-03');
  await press('Control+End', '2026-01-31');
  await press('Control+Home', '2026-01-04'); // the first cell of the first row
  await press('ArrowUp', '2026-01-04'); // Sunday is the first row
});

it('arrows only move focus; Enter, Space and a click select', async () => {
  const onValueChange = rstest.fn();
  render(<Heatmap onValueChange={onValueChange} />);
  await tick();
  cell('2026-01-05').focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(onValueChange).not.toHaveBeenCalled();
  await act(() => keys(document, ['Enter']));
  expect(onValueChange).toHaveBeenLastCalledWith(
    '2026-01-12',
    expect.objectContaining({ reason: 'item-press', source: 'keyboard' }),
  );
  expect(cell('2026-01-12').getAttribute('aria-selected')).toBe('true');
  await act(() => keys(document, ['ArrowDown', 'Space']));
  expect(onValueChange).toHaveBeenLastCalledWith('2026-01-13', expect.anything());
  await act(() => click(cell('2026-01-20')));
  expect(onValueChange).toHaveBeenLastCalledWith(
    '2026-01-20',
    expect.objectContaining({ reason: 'item-press', source: 'mouse' }),
  );
  expect(cell('2026-01-13').getAttribute('aria-selected')).toBe('false');
  expect(cell('2026-01-20').getAttribute('aria-selected')).toBe('true');
});

it('a controlled value stays until the parent takes it', async () => {
  const onValueChange = rstest.fn();
  const { rerender } = render(<Heatmap value='2026-01-05' onValueChange={onValueChange} />);
  await tick();
  await act(() => click(cell('2026-01-06')));
  expect(onValueChange).toHaveBeenCalledWith('2026-01-06', expect.anything());
  expect(cell('2026-01-05').getAttribute('aria-selected')).toBe('true');
  rerender(<Heatmap value='2026-01-06' onValueChange={onValueChange} />);
  expect(cell('2026-01-06').getAttribute('aria-selected')).toBe('true');
});

it('the tooltip names the focused or hovered day and hides on Escape and leaving', async () => {
  render(<Heatmap />);
  await tick();
  const tooltip = screen.getByTestId('activity-heatmap--tooltip');
  expect(tooltip.hidden).toBe(true);
  expect(tooltip.getAttribute('aria-hidden')).toBe('true');

  act(() => cell('2026-01-06').focus());
  expect(tooltip.hidden).toBe(false);
  expect(tooltip.textContent).toBe('12 events on Tuesday, January 6, 2026');
  await act(() => keys(document, ['ArrowRight']));
  expect(tooltip.textContent).toBe('0 events on Tuesday, January 13, 2026');
  await act(() => keys(document, ['Escape']));
  expect(tooltip.hidden).toBe(true);
  act(() => cell('2026-01-06').focus());
  expect(tooltip.hidden).toBe(false);
  act(() => cell('2026-01-06').blur());
  expect(tooltip.hidden).toBe(true);

  await act(() => hover(cell('2026-01-12')));
  expect(tooltip.textContent).toBe('1 event on Monday, January 12, 2026');
  await act(() => hover(document.body));
  expect(tooltip.hidden).toBe(true);
});

it('right to left, ArrowLeft moves to the next week', async () => {
  const view = mount(activityHeatmap, {}, markup.replace('<root ', '<root dir="rtl" '));
  try {
    await view.keys('Tab');
    expect(document.activeElement).toBe(view.part('cell', '2026-01-04'));
    await view.keys('ArrowLeft');
    expect(document.activeElement).toBe(view.part('cell', '2026-01-11'));
  } finally {
    view.unmount();
  }
});

it('an agent can find the heatmap and select a day, but not one outside it', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(<Heatmap onValueChange={onValueChange} />);
  await tick();
  const entries = agent.snapshot().filter(entry => !entry.offPage && entry.component !== 'more');
  expect(entries.map(entry => entry.label)).toContain('Activity in January 2026');

  const ok = await agent.act({
    steps: [{ ref: 'Activity in January 2026', action: 'setValue', args: ['2026-01-06'] }],
  });
  expect(ok.ok, ok.error?.message).toBe(true);
  expect(onValueChange).toHaveBeenLastCalledWith(
    '2026-01-06',
    expect.objectContaining({ source: 'agent' }),
  );
  expect(cell('2026-01-06').getAttribute('aria-selected')).toBe('true');

  const outside = await agent.act({
    steps: [{ ref: 'Activity in January 2026', action: 'setValue', args: ['2026-02-01'] }],
  });
  expect(outside.ok).toBe(false);
}, 10_000);

it('lays out a whole year', () => {
  const rows = heatmapRows('2026-01-01', '2026-12-31');
  expect(rows).toHaveLength(7);
  expect(rows.every(row => row.days.length === 53)).toBe(true);
  expect(rows.flatMap(row => row.days).filter(day => day.inRange)).toHaveLength(365);
  expect(rows[0]?.days[0]).toEqual({ date: '2025-12-28', inRange: false });
});
