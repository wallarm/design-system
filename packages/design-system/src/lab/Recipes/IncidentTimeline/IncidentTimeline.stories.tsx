import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { announce } from '@wallarm-org/behaviors';
// The story is named after the component, so the root comes in under another name.
import {
  IncidentTimelineBar,
  IncidentTimelineBars,
  IncidentTimelineBrush,
  IncidentTimelineCount,
  IncidentTimelineHeader,
  IncidentTimelineItem,
  IncidentTimelineItemTitle,
  IncidentTimelineList,
  IncidentTimeline as IncidentTimelineRoot,
  IncidentTimelineScale,
  IncidentTimelineSeverity,
  IncidentTimelineThumb,
  IncidentTimelineThumbs,
  IncidentTimelineTime,
  IncidentTimelineTitle,
} from './index';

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
} satisfies Meta<typeof IncidentTimelineRoot>;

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
    <IncidentTimelineRoot data-testid='incident-timeline'>
      <IncidentTimelineHeader>
        <IncidentTimelineTitle>Incidents</IncidentTimelineTitle>
        <IncidentTimelineCount>{countText(range)}</IncidentTimelineCount>
      </IncidentTimelineHeader>
      <IncidentTimelineBrush
        value={range}
        max={DAY}
        minStepsBetweenThumbs={1}
        largeStep={4}
        getAriaValueText={formatHour}
        onValueChange={handleRangeChange}
        onValueCommit={handleRangeCommit}
      >
        <IncidentTimelineBars>
          {HOURS.map(({ hour, share }) => (
            <IncidentTimelineBar
              key={hour}
              value={hour}
              share={share}
              active={hour >= (range[0] ?? 0) && hour < (range[1] ?? DAY)}
            />
          ))}
        </IncidentTimelineBars>
        <IncidentTimelineThumbs>
          <IncidentTimelineThumb
            index={0}
            aria-label='From'
            data-analytics-id='incident-timeline-from'
          />
          <IncidentTimelineThumb
            index={1}
            aria-label='To'
            data-analytics-id='incident-timeline-to'
          />
        </IncidentTimelineThumbs>
      </IncidentTimelineBrush>
      <IncidentTimelineScale>
        <span>{formatHour(range[0] ?? 0)}</span>
        <span>{formatHour(range[1] ?? DAY)}</span>
      </IncidentTimelineScale>
      <IncidentTimelineList>
        {within(range).map(({ hour, title, severity }) => (
          <IncidentTimelineItem key={hour} value={hour}>
            <IncidentTimelineTime>{formatHour(hour)}</IncidentTimelineTime>
            <IncidentTimelineItemTitle>{title}</IncidentTimelineItemTitle>
            <IncidentTimelineSeverity severity={severity}>{severity}</IncidentTimelineSeverity>
          </IncidentTimelineItem>
        ))}
      </IncidentTimelineList>
    </IncidentTimelineRoot>
  );
};
