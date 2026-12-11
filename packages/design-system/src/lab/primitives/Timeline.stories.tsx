import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createTimelineController } from '@wallarm-org/behaviors';
import {
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineRoot,
  TimelineTime,
  TimelineTitle,
} from '@wallarm-org/behaviors/react';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  numericBadgeRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Timeline',
  component: TimelineRoot,
} satisfies Meta<typeof TimelineRoot>;

export default meta;

// The DS Timeline look (`components/Timeline/classes.ts`, no recipe): a two-column grid per event,
// the marker and the line in the first column, the text in the second; the last event drops its
// line and bottom padding.
const list = 'flex w-360 list-none flex-col';
const item = cn(
  'grid grid-cols-[auto_1fr] gap-x-8 rounded-8',
  '[&:last-child_[data-slot=timeline-connector]]:hidden [&:last-child_[data-slot=timeline-text]]:pb-0',
  focusRingClasses,
);
const rail = 'col-start-1 flex h-full flex-col items-center';
const marker = numericBadgeRecipe({ type: 'outline' });
const dot = cn(
  'mt-4 size-12 rounded-full border-2 border-border-strong-primary',
  'data-complete:border-border-strong-brand data-complete:bg-bg-fill-brand data-current:border-border-strong-brand',
);
const line = 'min-h-16 w-1 flex-1 bg-border-primary';
const text = 'col-start-2 flex min-w-0 flex-col gap-4 pb-16';
const title = 'text-sm font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const time = 'text-xs text-text-secondary';
const button = cn(
  buttonBaseRecipe({ size: 'small' }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

const steps = ['Order placed', 'Order confirmed', 'Order shipped'];

const renderStep = (name: string, index: number) => (
  <TimelineItem key={name} className={item}>
    <div className={rail}>
      <TimelineMarker decorative={false} className={marker}>
        {index + 1}
      </TimelineMarker>
      <TimelineConnector className={line} />
    </div>
    <div data-slot='timeline-text' className={text}>
      <TimelineTitle className={title}>{name}</TimelineTitle>
    </div>
  </TimelineItem>
);

/** A static list, as the DS Timeline: `interactive={false}`, no event takes focus. The numbers are read (`decorative={false}`). */
export const Basic: StoryFn<typeof meta> = () => (
  <TimelineRoot interactive={false} asChild>
    <ol data-testid='timeline-basic' aria-label='Order history' className={list}>
      {steps.map(renderStep)}
    </ol>
  </TimelineRoot>
);

const process = [
  {
    value: 'proposed',
    label: 'Rule proposed',
    when: 'Dec 2',
    iso: '2026-12-02',
    status: 'complete',
  },
  { value: 'review', label: 'In review', when: 'Dec 4', iso: '2026-12-04', status: 'current' },
  { value: 'applied', label: 'Applied to nodes', when: 'Pending', iso: '', status: 'upcoming' },
] as const;

const renderProcessStep = (step: (typeof process)[number]) => (
  <TimelineItem key={step.value} value={step.value} status={step.status} className={item}>
    <div className={rail}>
      <TimelineMarker className={dot} />
      <TimelineConnector className={line} />
    </div>
    <div data-slot='timeline-text' className={text}>
      <TimelineTitle className={title}>{step.label}</TimelineTitle>
      <TimelineTime dateTime={step.iso || undefined} className={time}>
        {step.when}
      </TimelineTime>
      <TimelineDescription className={description}>Requested by Trim.</TimelineDescription>
    </div>
  </TimelineItem>
);

/** Tab into the list: focus lands on In review, the current step (`aria-current="step"`). Up and Down Arrow move between events; each is named by its title and described by its time and description. */
export const Status: StoryFn<typeof meta> = () => (
  <TimelineRoot data-testid='timeline-status' aria-label='Rule lifecycle' className={list}>
    {process.map(renderProcessStep)}
  </TimelineRoot>
);

const controller = createTimelineController();

/** Press Jump to current: focus moves to In review through the controller's `focus()`. */
export const Controller: StoryFn<typeof meta> = () => {
  const [jumps, setJumps] = useState(0);
  const handleJump = () => {
    controller.focus('review');
    setJumps(count => count + 1);
  };
  return (
    <div className='flex flex-col items-start gap-12'>
      <button type='button' className={button} onClick={handleJump} data-jumps={jumps}>
        Jump to current
      </button>
      <TimelineRoot
        controller={controller}
        data-testid='timeline-controller'
        aria-label='Rule lifecycle'
        className={list}
      >
        {process.map(renderProcessStep)}
      </TimelineRoot>
    </div>
  );
};

const events = ['Attack blocked on api.example.com', 'Rule updated by Ada', 'Node synced'];

const renderEvent = (name: string) => (
  <TimelineItem key={name} className={item}>
    <div className={rail}>
      <TimelineMarker className={dot} />
      <TimelineConnector className={line} />
    </div>
    <div data-slot='timeline-text' className={text}>
      <TimelineTitle className={title}>{name}</TimelineTitle>
      <button type='button' className={cn(button, 'self-start')}>
        Open
      </button>
    </div>
  </TimelineItem>
);

/** A feed of articles: focus Open in the first event and press Page Down, focus moves to the next event. Each says where it sits ("2 of 3"). */
export const Feed: StoryFn<typeof meta> = () => (
  <TimelineRoot feed data-testid='timeline-feed' aria-label='Activity' className={list}>
    {events.map(renderEvent)}
  </TimelineRoot>
);
