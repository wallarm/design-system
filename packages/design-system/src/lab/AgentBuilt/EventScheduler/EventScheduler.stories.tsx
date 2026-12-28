import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  EventScheduler,
  type EventSchedulerChangeDetails,
  EventSchedulerDay,
  EventSchedulerEvent,
  EventSchedulerResizeHandle,
  EventSchedulerTimeAxis,
  formatTime,
  type SchedulerEvent,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/EventScheduler',
  component: EventScheduler,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "A week of timed events, e.g. maintenance windows, pentests and on-call handovers. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own over `createDragSession` (`bindDrag`), `bindDragPreview`, `createAutoScroll` and `createRovingFocus`, with the feel of UI SDK's drag-and-drop. Events are one tab stop; arrows move focus between them. A drag past a few pixels lifts the event: a copy follows the pointer, keeping the point you pressed under it, while the event itself shows dashed where it would drop, snapped to `step` minutes, and its copy reads the times it would get. A drag near the edge of a scrolling scheduler scrolls it. The bottom edge resizes the event. Escape puts a drag back. From the keyboard, Space or Enter picks the focused event up; while it is up, Up and Down move it by `step`, Left and Right move it a day (swapped in right to left), Shift with Up or Down changes its end, Space or Enter drops it, and Escape or Tab puts it back. Alt and the arrows move it one step at once. Screen readers hear each step. `onValueChange` fires once per move, on the drop. The consumer composes the time axis, one `EventSchedulerDay` per day and one `EventSchedulerEvent` per event.",
      },
    },
  },
} satisfies Meta<typeof EventScheduler>;

export default meta;

const WEEK = [
  { value: 'mon', label: 'Mon 7' },
  { value: 'tue', label: 'Tue 8' },
  { value: 'wed', label: 'Wed 9' },
  { value: 'thu', label: 'Thu 10' },
  { value: 'fri', label: 'Fri 11' },
];

const at = (hour: number, minute = 0) => hour * 60 + minute;

const CHANGES: SchedulerEvent[] = [
  { id: 'deploy', title: 'Rule set deploy to api.acme.io', day: 'mon', start: at(10), end: at(11) },
  { id: 'pentest', title: 'Pentest: /api/v2/payments', day: 'tue', start: at(13), end: at(16) },
  {
    id: 'rotate',
    title: 'Rotate TLS certs on edge-eu-1',
    day: 'wed',
    start: at(9),
    end: at(9, 30),
  },
  { id: 'review', title: 'INC-2291 postmortem', day: 'thu', start: at(15), end: at(16) },
  { id: 'tune', title: 'Tune r-1077 rate limit', day: 'fri', start: at(11), end: at(12, 30) },
];

const describeChange = (value: SchedulerEvent[], details: EventSchedulerChangeDetails) => {
  const event = value.find(item => item.id === details.id);
  const day = WEEK.find(item => item.value === event?.day)?.label ?? event?.day;
  return event
    ? `${event.title} → ${day}, ${formatTime(event.start)}–${formatTime(event.end)} (${details.reason})`
    : '';
};

/** Use to plan a week of security changes: drag an event, or its bottom edge, to reschedule it; or focus it, press Space, move it with the arrows and press Space again. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(CHANGES);
  const [last, setLast] = useState('Nothing rescheduled yet');
  const handleValueChange = (next: SchedulerEvent[], details: EventSchedulerChangeDetails) => {
    setValue(next);
    setLast(describeChange(next, details));
  };
  const renderEvents = (events: SchedulerEvent[]) =>
    events.map(event => (
      <EventSchedulerEvent key={event.id} value={event.id}>
        {event.title}
        <EventSchedulerResizeHandle />
      </EventSchedulerEvent>
    ));
  return (
    <div className='flex max-w-[880px] flex-col gap-12'>
      <EventScheduler
        aria-label='Change calendar, week 50'
        value={value}
        onValueChange={handleValueChange}
        data-testid='scheduler'
      >
        <EventSchedulerTimeAxis />
        {WEEK.map(day => (
          <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
            {renderEvents}
          </EventSchedulerDay>
        ))}
      </EventScheduler>
      <p className='text-sm text-text-secondary' data-testid='scheduler--last'>
        {last}
      </p>
    </div>
  );
};

const NIGHTS = [
  { value: 'sat', label: 'Sat 12' },
  { value: 'sun', label: 'Sun 13' },
];

const WINDOWS: SchedulerEvent[] = [
  {
    id: 'node-upgrade',
    title: 'Upgrade filtering nodes us-east',
    day: 'sat',
    start: at(1),
    end: at(3),
  },
  { id: 'db-migrate', title: 'Migrate attack log storage', day: 'sun', start: at(2), end: at(5) },
];

/** `startHour`, `endHour` and `step`: an overnight maintenance range, snapped to half hours. */
export const MaintenanceWindows: StoryFn<typeof meta> = () => {
  const renderEvents = (events: SchedulerEvent[]) =>
    events.map(event => (
      <EventSchedulerEvent key={event.id} value={event.id}>
        {event.title}
        <EventSchedulerResizeHandle />
      </EventSchedulerEvent>
    ));
  return (
    <div className='max-w-[480px]'>
      <EventScheduler
        aria-label='Weekend maintenance windows'
        defaultValue={WINDOWS}
        startHour={0}
        endHour={6}
        step={30}
        data-testid='scheduler'
      >
        <EventSchedulerTimeAxis />
        {NIGHTS.map(day => (
          <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
            {renderEvents}
          </EventSchedulerDay>
        ))}
      </EventScheduler>
    </div>
  );
};

const LOCKED = new Set(['pentest']);

/** Controlled: the parent refuses to move the pentest, booked with the vendor, with `details.cancel()`; a drop puts it back and says so. */
export const LockedEvent: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(CHANGES);
  const [note, setNote] = useState('The pentest window is fixed by contract.');
  const handleValueChange = (next: SchedulerEvent[], details: EventSchedulerChangeDetails) => {
    if (LOCKED.has(details.id)) {
      // Refused: the event goes back and screen readers hear it.
      details.cancel();
      setNote('Pentest: /api/v2/payments is booked with the vendor and cannot move.');
      return;
    }
    setValue(next);
    setNote(describeChange(next, details));
  };
  const renderEvents = (events: SchedulerEvent[]) =>
    events.map(event => (
      <EventSchedulerEvent
        key={event.id}
        value={event.id}
        className={LOCKED.has(event.id) ? 'border-border-danger bg-bg-light-danger' : undefined}
      >
        {event.title}
        {LOCKED.has(event.id) ? null : <EventSchedulerResizeHandle />}
      </EventSchedulerEvent>
    ));
  return (
    <div className='flex max-w-[880px] flex-col gap-12'>
      <EventScheduler
        aria-label='Change calendar with a locked pentest'
        value={value}
        onValueChange={handleValueChange}
        data-testid='scheduler'
      >
        <EventSchedulerTimeAxis />
        {WEEK.map(day => (
          <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
            {renderEvents}
          </EventSchedulerDay>
        ))}
      </EventScheduler>
      <p className='text-sm text-text-secondary' data-testid='scheduler--note'>
        {note}
      </p>
    </div>
  );
};

/** Right to left: days run from the right, and Left and Right on a picked-up event (or with Alt) follow the reading direction. */
export const RightToLeft: StoryFn<typeof meta> = () => {
  const renderEvents = (events: SchedulerEvent[]) =>
    events.map(event => (
      <EventSchedulerEvent key={event.id} value={event.id}>
        {event.title}
        <EventSchedulerResizeHandle />
      </EventSchedulerEvent>
    ));
  return (
    <div dir='rtl' className='max-w-[880px]'>
      <EventScheduler aria-label='Change calendar' defaultValue={CHANGES} data-testid='scheduler'>
        <EventSchedulerTimeAxis />
        {WEEK.map(day => (
          <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
            {renderEvents}
          </EventSchedulerDay>
        ))}
      </EventScheduler>
    </div>
  );
};

const ROUND_THE_CLOCK: SchedulerEvent[] = [
  { id: 'handover-1', title: 'On-call handover EU → US', day: 'mon', start: at(7), end: at(7, 30) },
  { id: 'backup', title: 'Attack log backup', day: 'tue', start: at(2), end: at(3) },
  { id: 'handover-2', title: 'On-call handover US → APAC', day: 'wed', start: at(22), end: at(23) },
];

/** A scheduler that scrolls: a drag near its top or bottom edge scrolls it, so an event reaches any hour. */
export const AroundTheClock: StoryFn<typeof meta> = () => {
  const renderEvents = (events: SchedulerEvent[]) =>
    events.map(event => (
      <EventSchedulerEvent key={event.id} value={event.id}>
        {event.title}
        <EventSchedulerResizeHandle />
      </EventSchedulerEvent>
    ));
  return (
    <div className='max-w-[640px]'>
      <EventScheduler
        aria-label='On-call week'
        defaultValue={ROUND_THE_CLOCK}
        startHour={0}
        endHour={24}
        className='max-h-[360px] overflow-auto'
        data-testid='scheduler'
      >
        <EventSchedulerTimeAxis />
        {WEEK.slice(0, 3).map(day => (
          <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
            {renderEvents}
          </EventSchedulerDay>
        ))}
      </EventScheduler>
    </div>
  );
};
