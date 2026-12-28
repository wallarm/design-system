import { useState } from 'react';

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
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

const meta = {
  title: 'Behaviors/Primitives/Timeline',
  component: TimelineRoot,
} satisfies Meta<typeof TimelineRoot>;

export default meta;

const steps = ['Order placed', 'Order confirmed', 'Order shipped'];

/** A static list: `interactive={false}`, no event takes focus. The numbers are read (`decorative={false}`). */
export const Basic: StoryFn<typeof meta> = () => (
  <TimelineRoot interactive={false} asChild>
    <ol data-testid='timeline-basic' aria-label='Order history'>
      {steps.map((name, index) => (
        <TimelineItem key={name} asChild>
          <li>
            <TimelineMarker decorative={false}>{index + 1}</TimelineMarker>
            <TimelineConnector />
            <TimelineTitle>{name}</TimelineTitle>
          </li>
        </TimelineItem>
      ))}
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

/** Tab into the list: focus lands on In review, the current step (`aria-current="step"`). Up and Down Arrow move between events; each is named by its title and described by its time and description. */
export const Status: StoryFn<typeof meta> = () => (
  <TimelineRoot data-testid='timeline-status' aria-label='Rule lifecycle'>
    {process.map(step => (
      <TimelineItem key={step.value} value={step.value} status={step.status}>
        <TimelineMarker />
        <TimelineConnector />
        <TimelineTitle>{step.label}</TimelineTitle>
        <TimelineTime dateTime={step.iso || undefined}>{step.when}</TimelineTime>
        <TimelineDescription>Requested by Trim.</TimelineDescription>
      </TimelineItem>
    ))}
  </TimelineRoot>
);

/** `orientation='horizontal'` with `loop={false}`: Tab in, then Right and Left Arrow move between events, and stop at the ends. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <TimelineRoot
    data-testid='timeline-horizontal'
    aria-label='Rule lifecycle'
    orientation='horizontal'
    loop={false}
  >
    {process.map(step => (
      <TimelineItem key={step.value} value={step.value} status={step.status}>
        <TimelineMarker />
        <TimelineConnector />
        <TimelineTitle>{step.label}</TimelineTitle>
        <TimelineTime dateTime={step.iso || undefined}>{step.when}</TimelineTime>
        <TimelineDescription>Requested by Trim.</TimelineDescription>
      </TimelineItem>
    ))}
  </TimelineRoot>
);

const controller = createTimelineController();
const handleJump = () => controller.focus('review');

/** Press Jump to current: focus moves to In review through the controller's `focus()`. */
export const Controller: StoryFn<typeof meta> = () => (
  <>
    <button type='button' onClick={handleJump}>
      Jump to current
    </button>
    <TimelineRoot
      controller={controller}
      data-testid='timeline-controller'
      aria-label='Rule lifecycle'
    >
      {process.map(step => (
        <TimelineItem key={step.value} value={step.value} status={step.status}>
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>{step.label}</TimelineTitle>
          <TimelineTime dateTime={step.iso || undefined}>{step.when}</TimelineTime>
          <TimelineDescription>Requested by Trim.</TimelineDescription>
        </TimelineItem>
      ))}
    </TimelineRoot>
  </>
);

const events = ['Attack blocked on api.example.com', 'Rule updated by Ada', 'Node synced'];

/** A feed of articles: focus Open in the first event and press Page Down, focus moves to the next event. Each says where it sits ("2 of 3"). */
export const Feed: StoryFn<typeof meta> = () => (
  <TimelineRoot feed data-testid='timeline-feed' aria-label='Activity'>
    {events.map(name => (
      <TimelineItem key={name}>
        <TimelineMarker />
        <TimelineConnector />
        <TimelineTitle>{name}</TimelineTitle>
        <button type='button'>Open</button>
      </TimelineItem>
    ))}
  </TimelineRoot>
);

/** Press Load more: for a second the feed is `busy` (`aria-busy`, so screen readers wait), then three more events come in. */
export const BusyFeed: StoryFn<typeof meta> = () => {
  const [items, setItems] = useState(events);
  const [busy, setBusy] = useState(false);

  const handleLoadMore = () => {
    setBusy(true);
    setTimeout(() => {
      setItems(current => [
        ...current,
        ...events.map(name => `${name} (${current.length / events.length + 1})`),
      ]);
      setBusy(false);
    }, 1000);
  };

  return (
    <>
      <TimelineRoot feed busy={busy} data-testid='timeline-busy' aria-label='Activity'>
        {items.map(name => (
          <TimelineItem key={name}>
            <TimelineMarker />
            <TimelineConnector />
            <TimelineTitle>{name}</TimelineTitle>
            <button type='button'>Open</button>
          </TimelineItem>
        ))}
      </TimelineRoot>
      <button type='button' onClick={handleLoadMore} disabled={busy}>
        {busy ? 'Loading…' : 'Load more'}
      </button>
    </>
  );
};
