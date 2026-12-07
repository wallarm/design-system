import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ActivityHeatmap,
  ActivityHeatmapBlank,
  ActivityHeatmapCell,
  ActivityHeatmapRow,
  ActivityHeatmapTooltip,
  heatmapRows,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ActivityHeatmap',
  component: ActivityHeatmap,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A calendar heatmap of daily counts, e.g. attacks blocked on a host. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own: an APG grid with weekday rows and week columns and one tab stop. Arrows move focus (a week across, a day down), Home/End go to the ends of a row and Ctrl+Home/End to the corners; Enter, Space or a click selects a day. One shared tooltip names the hovered or focused day; Escape hides it. `maxCount` sets the count that fills a cell with the darkest color. The consumer composes one `ActivityHeatmapRow` per weekday, an `ActivityHeatmapCell` per day in range and an `ActivityHeatmapBlank` for the days that only pad the first and last week; `heatmapRows(from, to)` lays them out.',
      },
    },
  },
} satisfies Meta<typeof ActivityHeatmap>;

export default meta;

// Deterministic "attacks blocked per day": quiet weekends, a few campaigns.
const attacksOn = (date: string) => {
  const day = Date.parse(`${date}T00:00:00Z`) / 86_400_000;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const noise = Math.abs(Math.sin(day * 12.9898) * 43_758.5453) % 1;
  const campaign = date >= '2026-03-09' && date <= '2026-03-15' ? 30 : 0;
  const base = weekday === 0 || weekday === 6 ? 2 : 9;
  return (noise < 0.18 ? 0 : Math.round(base * noise * 2)) + campaign;
};

const YEAR = heatmapRows('2026-01-01', '2026-12-31');
const QUARTER = heatmapRows('2026-01-01', '2026-03-31');
const MONTH = heatmapRows('2026-03-01', '2026-03-31');

/** A year of blocked attacks on api.acme.io; a selected day shows its summary below. */
export const Basic: StoryFn<typeof meta> = () => {
  const [day, setDay] = useState<string | null>(null);
  const handleValueChange = (next: string | null) => setDay(next);
  return (
    <div className='flex flex-col gap-12 rounded-12 border border-border-primary p-16'>
      <div className='flex flex-col gap-4'>
        <p className='text-sm font-medium text-text-primary'>
          api.acme.io: attacks blocked per day
        </p>
        <p className='text-sm text-text-secondary'>
          SQLi, XSS and path traversal stopped by the filtering node in 2026
        </p>
      </div>
      <div className='overflow-x-auto pb-4'>
        <ActivityHeatmap
          aria-label='Attacks blocked on api.acme.io in 2026'
          maxCount={30}
          value={day}
          onValueChange={handleValueChange}
          data-testid='activity-heatmap'
        >
          {YEAR.map(row => (
            <ActivityHeatmapRow key={row.weekday} value={String(row.weekday)}>
              {row.days.map(cell =>
                cell.inRange ? (
                  <ActivityHeatmapCell
                    key={cell.date}
                    value={cell.date}
                    count={attacksOn(cell.date)}
                  />
                ) : (
                  <ActivityHeatmapBlank key={cell.date} value={cell.date} />
                ),
              )}
            </ActivityHeatmapRow>
          ))}
          <ActivityHeatmapTooltip />
        </ActivityHeatmap>
      </div>
      <p className='text-sm text-text-secondary' data-testid='activity-heatmap--summary'>
        {day
          ? `${day}: ${attacksOn(day)} attacks blocked, open the incidents for that day`
          : 'Select a day to see its incidents'}
      </p>
    </div>
  );
};

/** Controlled with a preselected day: the March campaign peak on the first quarter. */
export const Selected: StoryFn<typeof meta> = () => (
  <ActivityHeatmap
    aria-label='Attacks blocked on api.acme.io in Q1 2026'
    maxCount={30}
    defaultValue='2026-03-11'
    data-testid='activity-heatmap'
  >
    {QUARTER.map(row => (
      <ActivityHeatmapRow key={row.weekday} value={String(row.weekday)}>
        {row.days.map(cell =>
          cell.inRange ? (
            <ActivityHeatmapCell key={cell.date} value={cell.date} count={attacksOn(cell.date)} />
          ) : (
            <ActivityHeatmapBlank key={cell.date} value={cell.date} />
          ),
        )}
      </ActivityHeatmapRow>
    ))}
    <ActivityHeatmapTooltip />
  </ActivityHeatmap>
);

/** A lower `maxCount` saturates sooner, for a quiet host like admin.acme.io. */
export const MaxCount: StoryFn<typeof meta> = () => (
  <ActivityHeatmap
    aria-label='Incidents on admin.acme.io in March 2026'
    maxCount={4}
    data-testid='activity-heatmap'
  >
    {MONTH.map(row => (
      <ActivityHeatmapRow key={row.weekday} value={String(row.weekday)}>
        {row.days.map(cell =>
          cell.inRange ? (
            <ActivityHeatmapCell
              key={cell.date}
              value={cell.date}
              count={Math.round(attacksOn(cell.date) / 6)}
            />
          ) : (
            <ActivityHeatmapBlank key={cell.date} value={cell.date} />
          ),
        )}
      </ActivityHeatmapRow>
    ))}
    <ActivityHeatmapTooltip />
  </ActivityHeatmap>
);

/** Right to left: weeks run from the right, and ArrowLeft moves to the next week. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <ActivityHeatmap
      aria-label='Attacks blocked on api.acme.io in March 2026'
      maxCount={30}
      data-testid='activity-heatmap'
    >
      {MONTH.map(row => (
        <ActivityHeatmapRow key={row.weekday} value={String(row.weekday)}>
          {row.days.map(cell =>
            cell.inRange ? (
              <ActivityHeatmapCell key={cell.date} value={cell.date} count={attacksOn(cell.date)} />
            ) : (
              <ActivityHeatmapBlank key={cell.date} value={cell.date} />
            ),
          )}
        </ActivityHeatmapRow>
      ))}
      <ActivityHeatmapTooltip />
    </ActivityHeatmap>
  </div>
);
