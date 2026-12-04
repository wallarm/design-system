import { type CSSProperties, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { announce } from '@wallarm-org/behaviors';
import {
  SliderControl,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from '@wallarm-org/behaviors/react';
import { badgeRecipe, cardRecipe, cn } from '../../../recipes';

const meta = {
  title: 'Behaviors Lab/Recipes/IncidentTimeline',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A day of incidents under a bar per hour. A range `slider` over the bars is the brush: its thumbs take arrows and Page keys, and the list shows the hours between them.',
      },
    },
  },
} satisfies Meta;

export default meta;

const DAY = 24;
/** Attacks in each hour, as a share of the busiest. */
const HOURS = [
  8, 6, 5, 4, 12, 18, 30, 42, 64, 80, 100, 72, 55, 48, 60, 76, 58, 40, 34, 28, 22, 16, 12, 10,
].map((share, hour) => ({ hour, share }));

const INCIDENTS = [
  { hour: 1, title: 'New admin token used from two countries', severity: 'medium' },
  { hour: 6, title: 'Credential stuffing on login.example.com', severity: 'high' },
  { hour: 9, title: 'SQL injection on /api/v1/orders', severity: 'high' },
  { hour: 10, title: 'Path traversal on cdn.example.com', severity: 'medium' },
  { hour: 15, title: 'Request limit reached on api.example.com', severity: 'medium' },
  { hour: 22, title: 'Scanner blocked: 203.0.113.0/24', severity: 'medium' },
] as const;

const badge = { type: 'secondary', size: 'medium', textVariant: 'default', muted: false } as const;
const severityClasses = {
  high: badgeRecipe({ ...badge, color: 'red' }),
  medium: badgeRecipe({ ...badge, color: 'amber' }),
};
const thumbClasses = cn(
  'absolute left-[var(--slider-thumb-position)] h-32 w-12 -translate-x-1/2 cursor-grab rounded-4 border-2 border-bg-fill-brand bg-bg-surface-3 shadow-sm',
  'outline-none focus-visible:z-1 focus-visible:ring-3 focus-visible:ring-focus-brand data-dragging:cursor-grabbing',
);

const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
const within = ([from = 0, to = DAY]: number[]) =>
  INCIDENTS.filter(({ hour }) => hour >= from && hour < to);
const countText = (range: number[]) => `${within(range).length} of ${INCIDENTS.length} incidents`;

/** Use to narrow events by time on a picture of when they happened. */
export const IncidentTimeline: StoryFn<typeof meta> = () => {
  const [range, setRange] = useState([0, DAY]);
  const handleRangeChange = (next: number[]) => setRange(next);
  // Once a drag or a key settles, so a drag isn't read out at every step.
  const handleRangeCommit = (next: number[]) => announce(countText(next));

  return (
    <div
      data-slot='incident-timeline'
      data-testid='incident-timeline'
      className={cn(cardRecipe(), 'h-auto max-w-640 gap-12 px-16')}
    >
      <div className='flex items-center justify-between'>
        <span className='font-medium text-text-primary'>Incidents</span>
        <span data-testid='incident-timeline--count' className='text-text-secondary'>
          {countText(range)}
        </span>
      </div>
      <SliderRoot
        value={range}
        max={DAY}
        minStepsBetweenThumbs={1}
        largeStep={4}
        getAriaValueText={formatHour}
        onValueChange={handleRangeChange}
        onValueCommit={handleRangeCommit}
        data-testid='incident-timeline--range'
      >
        {/* Everything sits half a thumb in, where the slider maps the pointer. */}
        <SliderControl className='relative flex h-64 cursor-pointer touch-none items-center select-none'>
          <SliderTrack className='absolute inset-x-6 inset-y-0 rounded-4 bg-bg-light-primary'>
            <SliderRange className='absolute inset-y-0 left-[var(--slider-range-start)] right-[calc(100%-var(--slider-range-end))] bg-bg-light-brand' />
          </SliderTrack>
          <div className='absolute inset-x-6 inset-y-0 flex items-end'>
            {HOURS.map(({ hour, share }) => (
              <div
                key={hour}
                className={cn(
                  'mx-1 h-[var(--share)] flex-1 rounded-t-2',
                  hour >= (range[0] ?? 0) && hour < (range[1] ?? DAY)
                    ? 'bg-bg-fill-brand'
                    : 'bg-bg-strong-primary',
                )}
                style={{ '--share': `${share}%` } as CSSProperties}
              />
            ))}
          </div>
          <div className='absolute inset-x-6 inset-y-0 flex items-center'>
            <SliderThumb
              index={0}
              aria-label='From'
              data-testid='incident-timeline--from'
              data-analytics-id='incident-timeline-from'
              className={thumbClasses}
            />
            <SliderThumb
              index={1}
              aria-label='To'
              data-testid='incident-timeline--to'
              data-analytics-id='incident-timeline-to'
              className={thumbClasses}
            />
          </div>
        </SliderControl>
      </SliderRoot>
      <div className='flex justify-between text-xs text-text-secondary'>
        <span>{formatHour(range[0] ?? 0)}</span>
        <span>{formatHour(range[1] ?? DAY)}</span>
      </div>
      <ul className='flex flex-col'>
        {within(range).map(({ hour, title, severity }) => (
          <li
            key={hour}
            className='flex items-center gap-12 border-t border-border-primary-light py-8 text-text-primary'
          >
            <span className='font-mono text-xs text-text-secondary'>{formatHour(hour)}</span>
            <span className='min-w-0 flex-1'>{title}</span>
            <span className={severityClasses[severity]}>{severity}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
