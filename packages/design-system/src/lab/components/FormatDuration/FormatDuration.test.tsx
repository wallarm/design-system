// The lab FormatDuration against DS FormatDuration: every components/FormatDuration/FormatDuration.test.tsx
// case (the tooltip asserted by hovering, not by Ark's `data-part='trigger'`), the e2e hover check,
// DOM equal to DS, attribute pass-through, the public API and lookParity against the DS stories.
import type { FC, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  FormatDuration as DsFormatDuration,
  type FormatDurationProps as DsFormatDurationProps,
} from '../../../components/FormatDuration';
import * as DsStories from '../../../components/FormatDuration/FormatDuration.stories';
import { toDurationMs } from '../../../utils/formatDuration';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabStories from './FormatDuration.stories';
import * as LabIndex from './index';
import { FormatDuration, type FormatDurationProps, formatDuration } from './index';

describe('formatDuration (DS FormatDuration.test.tsx:6-46)', () => {
  it('writes the two largest units', () => {
    expect(formatDuration(5_400_000)).toBe('1h 30m');
    expect(formatDuration(1_823_000)).toBe('30m 23s');
    expect(formatDuration(45_000)).toBe('45s');
    expect(formatDuration(3_870_000)).toBe('1h 4m');
    expect(formatDuration(184_500_000)).toBe('2d 3h');
  });

  it('leaves out a zero second unit', () => {
    expect(formatDuration(3_600_000)).toBe('1h');
    expect(formatDuration(3_605_000)).toBe('1h');
    expect(formatDuration(180_000)).toBe('3m');
  });

  it('rounds to the second', () => {
    expect(formatDuration(41_600)).toBe('42s');
    expect(formatDuration(59_500)).toBe('1m');
  });

  it('marks zero and sub-second durations', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(300)).toBe('<1s');
  });

  it('reads ISO 8601 durations', () => {
    expect(formatDuration('PT2M13S')).toBe('2m 13s');
    expect(formatDuration('P1DT2H')).toBe('1d 2h');
    expect(toDurationMs('PT41.2S')).toBe(41_200);
  });

  it('is a dash for what is not a duration', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(-1)).toBe('—');
    expect(formatDuration(Number.NaN)).toBe('—');
    expect(formatDuration('P')).toBe('—');
    expect(formatDuration('PT')).toBe('—');
    expect(formatDuration('2 minutes')).toBe('—');
  });
});

describe('FormatDuration (DS :48-82)', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  // Replaces DS `toHaveAttribute('data-part', 'trigger')` (Ark markup): hover and read the tooltip.
  const hover = (el: HTMLElement) => {
    fireEvent.pointerMove(el, { pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(400));
  };

  it('renders a time element with an ISO duration', () => {
    render(<FormatDuration value={1_823_000} data-testid='d' />);
    const el = screen.getByTestId('d');
    expect(el.tagName).toBe('TIME');
    expect(el).toHaveAttribute('dateTime', 'PT30M23S');
    expect(el).toHaveTextContent('30m 23s');
  });

  it('adds a tooltip only when units were dropped', () => {
    render(<FormatDuration value={3_870_000} data-testid='cut' />);
    render(<FormatDuration value={5_400_000} data-testid='whole' />);
    hover(screen.getByTestId('whole'));
    expect(screen.queryByRole('tooltip')).toBe(null);
    hover(screen.getByTestId('cut'));
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('1h 4m 30s');
    expect(screen.getByTestId('cut')).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('drops the tooltip with tooltip={false}', () => {
    render(<FormatDuration value={3_870_000} tooltip={false} data-testid='d' />);
    hover(screen.getByTestId('d'));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  it('renders an em dash with a tooltip for null', () => {
    render(<FormatDuration value={null} data-testid='d' />);
    expect(screen.getByTestId('d')).toHaveTextContent('—');
    hover(screen.getByTestId('d'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('No data');
  });

  it('renders a bare em dash for an invalid value', () => {
    render(<FormatDuration value={-5} data-testid='d' />);
    expect(screen.getByTestId('d')).toHaveTextContent('—');
    expect(screen.getByTestId('d')).not.toHaveAttribute('dateTime');
    hover(screen.getByTestId('d'));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  // FormatDuration.e2e.ts 'Should show the exact duration on hover' (a screenshot test), as text.
  it('Truncated story: hover shows the exact duration', () => {
    renderStory(LabStories.Truncated);
    hover(screen.getByTestId('lab-duration-truncated'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('1h 4m 30s');
  });
});

describe('DOM equal to DS', () => {
  const cases: [string, FormatDurationProps][] = [
    ['whole', { value: 5_400_000 }],
    ['truncated', { value: 3_870_000 }],
    ['tooltip off', { value: 3_870_000, tooltip: false }],
    ['iso', { value: 'PT41.6S' }],
    ['null', { value: null }],
    ['invalid', { value: '2 minutes' }],
    ['inherit', { value: 3_870_000, typography: 'inherit' }],
    ['inherit null', { value: undefined, typography: 'inherit' }],
  ];
  // Tag, attributes, classes and text; Ark ids, data-part / data-scope / data-ownedby are Zag markup.
  const shape = (el: Element): string =>
    `<${el.tagName.toLowerCase()} ${[...el.attributes]
      .filter(
        a =>
          !['id', 'data-part', 'data-scope', 'data-state', 'data-ownedby', 'dir'].includes(a.name),
      )
      .map(a => `${a.name}="${a.value}"`)
      .sort()
      .join(' ')}>${[...el.childNodes]
      .map(node => (node instanceof Element ? shape(node) : node.textContent))
      .join('')}</${el.tagName.toLowerCase()}>`;
  for (const [name, props] of cases) {
    it(name, () => {
      const { container, unmount } = render(<FormatDuration data-testid='d' {...props} />);
      const lab = shape(container.firstElementChild as Element);
      unmount();
      const ds = render(<DsFormatDuration data-testid='d' {...props} />);
      expect(lab).toBe(shape(ds.container.firstElementChild as Element));
    });
  }

  it('ref, data-analytics-id and rest props land on <time>', () => {
    let node: HTMLTimeElement | null = null;
    const setNode = (el: HTMLTimeElement | null) => {
      node = el;
    };
    render(
      <FormatDuration
        value={3_870_000}
        ref={setNode}
        data-testid='d'
        data-analytics-id='RUN_TIME'
        data-analytics-props='{"a":1}'
        aria-label='a'
      />,
    );
    const el = screen.getByTestId('d');
    expect(node).toBe(el);
    expect(el).toHaveAttribute('data-analytics-id', 'RUN_TIME');
    expect(el).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(el).toHaveAttribute('aria-label', 'a');
  });
});

// The lab half of each lab story against the DS story; the DS half is hidden before reading.
describe('Look parity (lookParity against the DS stories)', () => {
  const Ds = DsStories as unknown as Record<string, FC>;
  const Lab = LabStories as unknown as Record<string, FC>;
  const hideDsHalf = async () => {
    document.querySelector('[data-testid="ds"]')?.setAttribute('hidden', '');
  };
  for (const name of Object.keys(DsStories).filter(key => key !== 'default')) {
    it(name, async () => {
      const LabStory = Lab[name] as FC;
      const DsStory = Ds[name] as FC;
      const lab: ReactElement = <LabStory />;
      const ds: ReactElement = <DsStory />;
      expect(await lookParity(lab, ds, { prepare: hideDsHalf })).toBe('');
    });
  }
});

describe('Public API (0 change)', () => {
  it('has a lab story for every DS story', () => {
    const stories = (mod: object) =>
      Object.keys(mod)
        .filter(key => key !== 'default')
        .sort();
    expect(stories(LabStories)).toEqual(stories(DsStories));
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['FormatDuration', 'formatDuration']);
  });

  it('props equal DS (type-level)', () => {
    const pins: [Equals<FormatDurationProps, DsFormatDurationProps>] = [true];
    expect(pins).toEqual([true]);
  });
});
