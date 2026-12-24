// The DS Timeline suite (components/Timeline/Timeline.test.tsx) on the lab twin, plus the DS
// oracle: look parity on every DS story, the static list the twin keeps on the interactive
// `timeline` primitive (`interactive={false}`), the read indicator number, export and type parity.
import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Timeline';
import * as DsStories from '../../../components/Timeline/Timeline.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from './index';
import * as LabStories from './Timeline.stories';

const renderTimeline = () =>
  render(
    <Timeline data-testid='tl'>
      <TimelineItem>
        <TimelineConnector>
          <TimelineIndicator>1</TimelineIndicator>
          <TimelineSeparator />
        </TimelineConnector>
        <TimelineContent>
          <TimelineTitle>Step one</TimelineTitle>
          <TimelineDescription>First description</TimelineDescription>
        </TimelineContent>
      </TimelineItem>
    </Timeline>,
  );

describe('Timeline data-testid cascade', () => {
  it('derives every sub-component testid from the root, one level below the item', () => {
    renderTimeline();

    expect(screen.getByTestId('tl')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--connector')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--indicator')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--separator')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--content')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--title')).toBeInTheDocument();
    expect(screen.getByTestId('tl--item--description')).toBeInTheDocument();
  });

  it('renders no data-testid attributes when the root has none', () => {
    render(
      <Timeline>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>1</TimelineIndicator>
          </TimelineConnector>
        </TimelineItem>
      </Timeline>,
    );

    expect(document.querySelector('[data-testid]')).toBeNull();
  });
});

describe('Timeline semantics', () => {
  it('exposes list/listitem roles', () => {
    renderTimeline();
    expect(screen.getByRole('list')).toBe(screen.getByTestId('tl'));
    expect(screen.getByRole('listitem')).toBe(screen.getByTestId('tl--item'));
  });
});

describe('Timeline fixed variants', () => {
  it('always renders TimelineIndicator with data-type="outline"', () => {
    renderTimeline();
    expect(screen.getByTestId('tl--item--indicator')).toHaveAttribute('data-type', 'outline');
  });

  it('always renders TimelineSeparator with a vertical aria-orientation when non-decorative', () => {
    render(
      <Timeline data-testid='tl'>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>1</TimelineIndicator>
            <TimelineSeparator decorative={false} />
          </TimelineConnector>
        </TimelineItem>
      </Timeline>,
    );
    expect(screen.getByTestId('tl--item--separator')).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
  });
});

describe('Timeline data-slot', () => {
  it('sets the expected data-slot on every sub-component root element', () => {
    renderTimeline();

    expect(screen.getByTestId('tl')).toHaveAttribute('data-slot', 'timeline');
    expect(screen.getByTestId('tl--item')).toHaveAttribute('data-slot', 'timeline-item');
    expect(screen.getByTestId('tl--item--connector')).toHaveAttribute(
      'data-slot',
      'timeline-connector',
    );
    expect(screen.getByTestId('tl--item--indicator')).toHaveAttribute(
      'data-slot',
      'timeline-indicator',
    );
    expect(screen.getByTestId('tl--item--separator')).toHaveAttribute(
      'data-slot',
      'timeline-separator',
    );
    expect(screen.getByTestId('tl--item--content')).toHaveAttribute(
      'data-slot',
      'timeline-content',
    );
    expect(screen.getByTestId('tl--item--title')).toHaveAttribute('data-slot', 'timeline-title');
    expect(screen.getByTestId('tl--item--description')).toHaveAttribute(
      'data-slot',
      'timeline-description',
    );
  });
});

describe('Timeline with multiple items', () => {
  const renderMultipleItems = () =>
    render(
      <Timeline data-testid='tl'>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>1</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>2</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>3</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
        </TimelineItem>
      </Timeline>,
    );

  it('renders one <li> per item, all sharing the same flat testid', () => {
    renderMultipleItems();
    expect(screen.getAllByTestId('tl--item')).toHaveLength(3);
  });

  it('marks only the actual last item as :last-child', () => {
    renderMultipleItems();
    const items = screen.getAllByTestId('tl--item');
    // last-child is a real DOM/CSS relationship, not something jsdom computes for us here;
    // assert on the DOM structure instead: only the final <li> element is the last element child of its parent <ol>.
    const list = screen.getByRole('list');
    expect(list.lastElementChild).toBe(items[items.length - 1]);
  });
});

describe('Timeline on the behaviors primitive', () => {
  it('no event takes focus or answers keys (interactive={false}, the DS static list)', async () => {
    renderTimeline();
    await act(async () => undefined);
    const item = screen.getByTestId('tl--item');
    expect(item).not.toHaveAttribute('tabindex');
    expect(screen.getByTestId('tl')).toHaveAttribute('role', 'list');
    expect(item).toHaveAttribute('data-first', '');
    expect(item).toHaveAttribute('data-last', '');
  });

  it('reads the indicator number (a marker with decorative={false})', () => {
    renderTimeline();
    const indicator = screen.getByTestId('tl--item--indicator');
    expect(indicator).not.toHaveAttribute('aria-hidden');
    expect(indicator).toHaveTextContent('1');
  });

  it('leaves the events unnamed after binding, as in DS', async () => {
    renderTimeline();
    await act(async () => undefined);
    expect(screen.getByTestId('tl--item')).not.toHaveAttribute('aria-labelledby');
  });

  it('forwards consumer props to the list and items', () => {
    render(
      <Timeline data-testid='tl' data-analytics-id='history' id='history'>
        <TimelineItem data-analytics-id='step'>
          <TimelineContent>
            <TimelineTitle>One</TimelineTitle>
          </TimelineContent>
        </TimelineItem>
      </Timeline>,
    );
    expect(screen.getByTestId('tl')).toHaveAttribute('data-analytics-id', 'history');
    expect(screen.getByTestId('tl')).toHaveAttribute('id', 'history');
    expect(screen.getByTestId('tl--item')).toHaveAttribute('data-analytics-id', 'step');
    expect(screen.getByTestId('tl').tagName).toBe('OL');
    expect(screen.getByTestId('tl--item').tagName).toBe('LI');
  });
});

describe('look parity with components/Timeline', () => {
  const opts = {
    labOnlyAttrs: {
      timeline: ['data-orientation'],
      'timeline-item': ['data-orientation'],
      'timeline-indicator': ['data-orientation'],
    },
  };
  for (const name of ['Basic', 'WithContent', 'WithAgent', 'WithoutConnector'] as const) {
    it(name, async () => {
      const Ds = storyComponent(DsStories, name);
      expect(await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />, opts)).toBe('');
    });
  }
});

describe('Public API', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS prop types', () => {
    const pins: [
      Equals<LabIndex.TimelineProps, DsIndex.TimelineProps>,
      Equals<LabIndex.TimelineItemProps, DsIndex.TimelineItemProps>,
      Equals<LabIndex.TimelineIndicatorProps, DsIndex.TimelineIndicatorProps>,
      Equals<LabIndex.TimelineSeparatorProps, DsIndex.TimelineSeparatorProps>,
    ] = [true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });
});
