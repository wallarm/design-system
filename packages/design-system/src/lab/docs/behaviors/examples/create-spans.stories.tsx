import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createSpans,
  definePrimitive,
  paintStyle,
  type Span,
  type SpansDraft,
  type SpansReason,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The primitive of the "createSpans" page, as the page writes it: three days from 8:00 to 18:00,
// events on them that move, resize and are drawn, every place painted from the store so a drag
// renders nothing.

interface Meeting extends Span {
  title: string;
}

interface WeekState {
  events: Meeting[];
  /** The events as a pointer drags them, or `null`. */
  draft: SpansDraft<Meeting> | null;
}

interface WeekOptions {
  events: Meeting[];
  onEventsChange?: (value: Meeting[], details: ChangeDetails<SpansReason>) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed'];
const time = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
let made = 0;

// The day's column, added to the place `spanStyle` gives along it: one overlay holds every event,
// so an event dragged to another day follows the pointer there before it drops.
const placeOf = (spanStyle: string, track: string) =>
  `${spanStyle};inset-inline-start:${(DAYS.indexOf(track) * 100) / DAYS.length}%;width:${100 / DAYS.length}%`;

const week = definePrimitive({
  name: 'week',
  options: { events: 'value' },
  controlled: ['events'],
  state: (options: WeekOptions): WeekState => ({ events: options.events, draft: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      spans: createSpans<WeekState, Meeting>(ctx, {
        key: 'events',
        draft: 'draft',
        set: (value, details) => change('events', value, details),
        min: () => 8 * 60,
        max: () => 18 * 60,
        step: () => 15,
        size: () => 60,
        tracks: () => DAYS,
        overlap: false,
        create: span => ({ ...span, id: `new-${++made}`, title: 'New event' }),
        label: span => `${span.title}, ${span.track} ${time(span.start)} to ${time(span.end)}`,
      }),
    };
  },
  slots: {
    root: {},
    day: {
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, { api, props }) => api.spans.bindTrack(el, props.value),
      on: {
        pointerdown: (event, { api, props }) => api.spans.trackPointerdown(event, props.value),
      },
    },
    event: {
      role: 'button',
      focus: 'tab-stop',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => {
        const span = api.spans.spans(state).find(other => other.id === props.value);
        return {
          tabIndex: 0,
          'aria-label': span
            ? `${span.title}, ${span.track} ${time(span.start)} to ${time(span.end)}`
            : undefined,
          ...api.spans.spanAttrs(state, props.value),
        };
      },
      bind: (el, { api, props, store }) => {
        const unbind = api.spans.bindSpan(el, props.value);
        const unpaint = paintStyle(
          el,
          () => {
            const span = api.spans.spans(store.get()).find(other => other.id === props.value);
            return span && placeOf(api.spans.spanStyle(span), span.track);
          },
          store.subscribe,
        );
        return () => {
          unbind();
          unpaint();
        };
      },
      on: {
        pointerdown: (event, { api, props }) => api.spans.spanPointerdown(event, props.value),
        keydown: (event, { api, props }) => {
          api.spans.keydown(event, props.value);
        },
      },
    },
    // The event being drawn, which is only in the draft until the drop.
    ghost: {
      attrs: () => ({ 'aria-hidden': true }),
      bind: (el, { api, store }) =>
        paintStyle(
          el,
          () => {
            const draft = store.get().draft;
            const span =
              draft?.action === 'draw' && draft.spans.find(other => other.id === draft.id);
            return span ? placeOf(api.spans.spanStyle(span), span.track) : 'display:none';
          },
          store.subscribe,
        ),
    },
  },
});

const Week = createParts(week, {
  root: 'div',
  day: 'div',
  event: 'div',
  ghost: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/createSpans',
  component: Week.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Week.Root>;

export default meta;

const START: Meeting[] = [
  { id: 'standup', track: 'Mon', start: 9 * 60, end: 9 * 60 + 30, title: 'Standup' },
  { id: 'review', track: 'Tue', start: 11 * 60, end: 12 * 60 + 30, title: 'Review' },
  { id: 'planning', track: 'Wed', start: 14 * 60, end: 15 * 60, title: 'Planning' },
];

const grid = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'relative grid h-300 w-360 grid-cols-3 gap-0 overflow-hidden p-0',
);
const day = 'h-full border-e border-border-primary last:border-e-0';
const overlay = 'pointer-events-none absolute inset-0';
const event = cn(
  'pointer-events-auto box-border cursor-move touch-none overflow-hidden select-none',
  'rounded-4 border border-border-strong-primary bg-bg-surface-1 px-6 py-2 text-xs text-text-primary',
  'data-[dragging]:shadow-md data-[resizing]:shadow-md',
  focusRingClasses,
);
// The end edge, a strip along the event's bottom that resizes it.
const edge = 'absolute inset-x-0 bottom-0 h-6 cursor-ns-resize';
const ghost = 'rounded-4 border border-dashed border-border-strong-primary bg-bg-light-primary';
const head = 'grid w-360 grid-cols-3 text-center text-xs text-text-secondary';
const column = 'flex flex-col items-start gap-8';
const note = 'text-xs text-text-secondary';

/** Drag an event to move it, to another day too, or drag its bottom edge to resize it; it lands on a 15 minute grid and never overlaps another. Drag on an empty stretch to draw an event, or click there for an hour one. Tab to an event: Up and Down move it 15 minutes, Shift moves its end, Left and Right move it a day, Delete removes it. */
export const Basic: StoryFn<typeof meta> = () => {
  const [events, setEvents] = useState(START);
  const [reason, setReason] = useState('');
  const handleEventsChange = (value: Meeting[], details: ChangeDetails<SpansReason>) => {
    setEvents(value);
    setReason(details.reason);
  };
  return (
    <div className={column}>
      <div className={head} aria-hidden>
        {DAYS.map(name => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <Week.Root
        events={events}
        onEventsChange={handleEventsChange}
        className={grid}
        data-testid='spans-week'
      >
        {DAYS.map(name => (
          <Week.Day key={name} value={name} className={day} />
        ))}
        <div className={overlay}>
          <Week.Ghost className={ghost} />
          {events.map(meeting => (
            <Week.Event key={meeting.id} value={meeting.id} className={event}>
              {meeting.title}
              <span data-span-edge='end' className={edge} />
            </Week.Event>
          ))}
        </div>
      </Week.Root>
      <p className={note}>Last change: {reason || 'none yet'}</p>
    </div>
  );
};
