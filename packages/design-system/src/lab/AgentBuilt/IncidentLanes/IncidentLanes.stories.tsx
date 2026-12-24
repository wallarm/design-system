import { rowsToMatrix } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  IncidentLanes,
  IncidentLanesAxis,
  IncidentLanesBars,
  IncidentLanesGrid,
  IncidentLanesPlot,
  IncidentLanesTooltip,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/IncidentLanes',
  component: IncidentLanes,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "A chart kind DS has no component for, built the way the `wallarm-ui` skill says: one data utility (`rowsToMatrix`: a lane a service, a cell an incident starting at its x and lasting its value), one layout of its own (`rangeLayout`, built from `chartGutters`, `formatTimeTicks`, `fitTicks` and the scales) and the behaviors Chart parts, styled with the DS chart recipes. Nothing in behaviors changed for it: the keys, the readout, the tooltip and the agent are the Chart primitive's. A cell is a service and a start, so two incidents of one service starting at the same minute read as one, their durations summed.",
      },
    },
  },
} satisfies Meta<typeof IncidentLanes>;

export default meta;

const DAY = Date.UTC(2026, 2, 8);
const at = (hour: number, minute = 0) => new Date(DAY + (hour * 60 + minute) * 60_000);
const INCIDENTS = [
  { service: 'Payments API', start: at(8, 10), end: at(8, 55) },
  { service: 'Payments API', start: at(14, 2), end: at(14, 20) },
  { service: 'Payments API', start: at(19, 30), end: at(21, 5) },
  { service: 'Auth', start: at(9, 40), end: at(10, 5) },
  { service: 'Auth', start: at(13, 15), end: at(15, 0) },
  { service: 'Search', start: at(11, 0), end: at(11, 25) },
  { service: 'Search', start: at(16, 45), end: at(17, 30) },
  { service: 'Gateway', start: at(7, 0), end: at(8, 20) },
  { service: 'Gateway', start: at(18, 10), end: at(18, 40) },
];
const formatDuration = (ms: number) => {
  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

/** Incidents by service over a day. Focus the plot: Right Arrow walks a service's incidents in time, Down Arrow moves to the next service's nearest one, and a screen reader hears "Payments API 14:02: 18 min". */
export const Incidents: StoryFn<typeof meta> = () => {
  const incidents = rowsToMatrix(INCIDENTS, {
    x: 'start',
    y: 'service',
    value: incident => incident.end.getTime() - incident.start.getTime(),
    formatValue: formatDuration,
    valueLabel: 'Duration',
    utc: true,
  });
  return (
    <IncidentLanes data={incidents} label='Incidents by service' data-testid='incidents'>
      <IncidentLanesPlot>
        <IncidentLanesGrid />
        <IncidentLanesAxis side='bottom' />
        <IncidentLanesAxis side='left' />
        <IncidentLanesBars />
      </IncidentLanesPlot>
      <IncidentLanesTooltip />
    </IncidentLanes>
  );
};
