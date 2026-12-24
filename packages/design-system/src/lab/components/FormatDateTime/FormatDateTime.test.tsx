// The lab FormatDateTime against DS FormatDateTime: every components/FormatDateTime/FormatDateTime.test.tsx
// case (the tooltip asserted by opening it, not by Ark's `data-part='trigger'`), the five
// FormatDateTime.e2e.ts story fixtures as text and class assertions, the named fixes
// (format-date-time-api), the public API and lookParity against the DS stories.
import type { ReactElement } from 'react';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { DateFormatProvider } from '../../../components/DateFormatProvider';
import {
  FormatDateTime as DsFormatDateTime,
  type FormatDateTimeProps as DsFormatDateTimeProps,
} from '../../../components/FormatDateTime';
import * as DsStories from '../../../components/FormatDateTime/FormatDateTime.stories';
import { defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabStories from './FormatDateTime.stories';
import * as LabIndex from './index';
import { FormatDateTime, type FormatDateTimeProps } from './index';

const VALUE = '2025-12-25T23:59:59';

const mouse = { pointerType: 'mouse' };

describe('FormatDateTime tooltip (DS FormatDateTime.test.tsx:8-25)', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  // Replaces DS `toHaveAttribute('data-part', 'trigger')` (Ark markup): hover and read the tooltip.
  const hover = (el: HTMLElement) => {
    fireEvent.pointerMove(el, mouse);
    act(() => rs.advanceTimersByTime(400));
  };

  it('renders a tooltip trigger for the relative format: hover shows the absolute time', () => {
    render(<FormatDateTime value={VALUE} format='relative' data-testid='dt' />);
    const el = screen.getByTestId('dt');
    expect(el.tagName).toBe('TIME');
    hover(el);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent(/^25 Dec, 2025 23:59:59 (UTC|GMT[+-]\d+(:\d\d)?)$/);
    expect(el).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('renders no tooltip for the date format', () => {
    render(<FormatDateTime value={VALUE} format='date' data-testid='dt' />);
    hover(screen.getByTestId('dt'));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  it('renders no tooltip for the datetime format', () => {
    render(<FormatDateTime value={VALUE} format='datetime' data-testid='dt' />);
    hover(screen.getByTestId('dt'));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  it('null shows — with a "No data" tooltip; invalid shows — without one (OB-D8, copied)', () => {
    const { unmount } = render(<FormatDateTime value={null} data-testid='dt' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('—');
    hover(screen.getByTestId('dt'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('No data');
    unmount();
    render(<FormatDateTime value='not a date' data-testid='dt' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('—');
    expect(screen.getByTestId('dt')).not.toHaveAttribute('dateTime');
    hover(screen.getByTestId('dt'));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  it('showSeconds={false} drops the seconds from the tooltip', () => {
    render(<FormatDateTime value={VALUE} showSeconds={false} data-testid='dt' />);
    hover(screen.getByTestId('dt'));
    expect(screen.getByRole('tooltip')).toHaveTextContent(/^25 Dec, 2025 23:59 /);
  });
});

describe('FormatDateTime datetime layout (DS :27-40)', () => {
  it('stacks date over time by default', () => {
    render(<FormatDateTime value={VALUE} format='datetime' data-testid='dt' />);
    expect(screen.getByTestId('dt')).toHaveClass('flex-col');
  });

  it('renders date and time on one line when layout is inline', () => {
    render(<FormatDateTime value={VALUE} format='datetime' layout='inline' data-testid='dt' />);
    const el = screen.getByTestId('dt');
    expect(el).not.toHaveClass('flex-col');
    expect(el).toHaveClass('items-baseline');
  });
});

describe('FormatDateTime date order (DS :42-64)', () => {
  it('uses day-first format by default', () => {
    render(<FormatDateTime value='2026-02-11T14:32:07' format='date' data-testid='dt' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('11 Feb');
  });

  it('uses day-first format when provider specifies it', () => {
    render(
      <DateFormatProvider order='day-first'>
        <FormatDateTime value='2026-02-11T14:32:07' format='date' data-testid='dt' />
      </DateFormatProvider>,
    );
    expect(screen.getByTestId('dt')).toHaveTextContent('11 Feb');
  });

  it('uses month-first format when provider specifies it', () => {
    render(
      <DateFormatProvider order='month-first'>
        <FormatDateTime value='2026-02-11T14:32:07' format='date' data-testid='dt' />
      </DateFormatProvider>,
    );
    expect(screen.getByTestId('dt')).toHaveTextContent('Feb 11');
  });
});

describe('FormatDateTime hour cycle (DS :66-85)', () => {
  it('uses 24-hour format by default', () => {
    render(<FormatDateTime value='2026-02-11T14:32:07' format='datetime' data-testid='dt' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('14:32');
  });

  it('uses 24-hour format when provider specifies it', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <FormatDateTime value='2026-02-11T14:32:07' format='datetime' data-testid='dt' />
      </DateFormatProvider>,
    );
    expect(screen.getByTestId('dt')).toHaveTextContent('14:32');
  });

  it('uses 12-hour format when provider specifies it', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <FormatDateTime value='2026-02-11T14:32:07' format='datetime' data-testid='dt' />
      </DateFormatProvider>,
    );
    expect(screen.getByTestId('dt')).toHaveTextContent('02:32 PM');
  });
});

describe('DOM equal to DS', () => {
  const cases: [string, FormatDateTimeProps][] = [
    ['relative', { value: VALUE }],
    ['date', { value: VALUE, format: 'date' }],
    ['datetime', { value: VALUE, format: 'datetime' }],
    ['datetime inline', { value: VALUE, format: 'datetime', layout: 'inline' }],
    ['number', { value: Date.parse(VALUE), format: 'datetime' }],
    ['Date', { value: new Date(VALUE), format: 'date' }],
    ['invalid', { value: 'garbage' }],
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
      const { container, unmount } = render(<FormatDateTime data-testid='dt' {...props} />);
      const lab = shape(defined(container.firstElementChild));
      unmount();
      const ds = render(<DsFormatDateTime data-testid='dt' {...props} />);
      expect(lab).toBe(shape(defined(ds.container.firstElementChild)));
    });
  }

  it('ref lands on <time>; rest props spread on it', () => {
    let node: HTMLTimeElement | null = null;
    const setNode = (el: HTMLTimeElement | null) => {
      node = el;
    };
    render(
      <FormatDateTime value={VALUE} ref={setNode} data-testid='dt' title='t' aria-label='a' />,
    );
    expect(node).toBe(screen.getByTestId('dt'));
    expect(screen.getByTestId('dt')).toHaveAttribute('title', 't');
    expect(screen.getByTestId('dt')).toHaveAttribute('aria-label', 'a');
  });
});

describe('Story fixtures (FormatDateTime.e2e.ts visual scenarios as text and classes)', () => {
  beforeAll(() => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date('2026-07-08T12:00:00'));
  });
  afterAll(() => {
    rs.useRealTimers();
  });
  const times = () => screen.getAllByTestId('fdt');

  it('Date Format', () => {
    render(
      <>
        <FormatDateTime data-testid='fdt' value='2026-01-01T00:00:00' format='date' />
        <FormatDateTime data-testid='fdt' value='2026-02-11T14:32:07' format='date' />
        <FormatDateTime data-testid='fdt' value='2025-06-15T09:00:00' format='date' />
      </>,
    );
    expect(times().map(el => el.textContent)).toEqual(['1 Jan', '11 Feb', '15 Jun, 2025']);
    for (const el of times()) {
      expect(el).toHaveClass('inline-flex', 'flex-col', 'whitespace-nowrap');
    }
  });

  it('Datetime Format and Datetime Layout', () => {
    for (const layout of ['stacked', 'inline'] as const) {
      const { unmount } = render(
        ['2026-01-01T11:00:00', '2026-02-11T14:32:07', '2025-12-25T23:59:59'].map(value => (
          <FormatDateTime
            key={value}
            data-testid='fdt'
            value={value}
            format='datetime'
            layout={layout}
          />
        )),
      );
      expect(times().map(el => el.children[0]?.textContent)).toEqual([
        '1 Jan',
        '11 Feb',
        '25 Dec, 2025',
      ]);
      expect(times().map(el => el.children[1]?.textContent?.split(' ')[0])).toEqual([
        '11:00',
        '14:32',
        '23:59',
      ]);
      for (const el of times()) {
        expect(el).toHaveClass(layout === 'inline' ? 'items-baseline' : 'flex-col');
      }
      unmount();
    }
  });

  it('With Description', () => {
    render(
      <>
        <FormatDateTime data-testid='fdt' value='2026-01-01T00:00:00' format='date' />
        <FormatDateTime data-testid='fdt' value='2026-02-11T14:32:07' format='date' />
      </>,
    );
    expect(times().map(el => el.textContent)).toEqual(['1 Jan', '11 Feb']);
  });

  it('Null Value', () => {
    render(
      <>
        <FormatDateTime data-testid='fdt' value={null} />
        <FormatDateTime data-testid='fdt' value={undefined} />
      </>,
    );
    expect(times().map(el => el.textContent)).toEqual(['—', '—']);
  });

  it('Relative ladder and Future Date', () => {
    const now = Date.now();
    const rows: [number, string][] = [
      [-5 * 60_000, 'Just now'],
      [10_000, 'Just now'],
      [12 * 60_000, '12 min ago'],
      [3 * 3_600_000, '3 hours ago'],
      [5 * 86_400_000, '5 days ago'],
      [21 * 86_400_000, '3 weeks ago'],
      [200 * 86_400_000, '20 Dec'],
    ];
    render(
      rows.map(([ago]) => (
        <FormatDateTime key={ago} data-testid='fdt' value={new Date(now - ago)} />
      )),
    );
    expect(times().map(el => el.textContent)).toEqual(rows.map(([, text]) => text));
  });
});

describe('Named fixes (format-date-time-api)', () => {
  let zone: string | undefined;
  beforeAll(() => {
    zone = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date('2026-03-29T12:00:00'));
  });
  afterAll(() => {
    process.env.TZ = zone;
    rs.useRealTimers();
  });

  it('F1 (OB-D4): a date-only 2026-01-05 shows 5 Jan in Los Angeles (DS 4 Jan)', () => {
    render(<FormatDateTime data-testid='dt' value='2026-01-05' format='date' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('5 Jan');
  });

  it('F2 (OB-D5): 28 days inside one month read 1 month ago (DS 0 months ago)', () => {
    render(<FormatDateTime data-testid='dt' value='2026-03-01T12:00:00' />);
    expect(screen.getByTestId('dt')).toHaveTextContent('1 month ago');
  });

  it('F3 (OB-D10): an impossible date-only 2026-02-30 shows — (DS rolled it over to 1 Mar)', () => {
    render(<DsFormatDateTime data-testid='ds' value='2026-02-30' format='date' />);
    render(<FormatDateTime data-testid='dt' value='2026-02-30' format='date' />);
    expect(screen.getByTestId('ds')).toHaveTextContent('1 Mar');
    expect(screen.getByTestId('dt')).toHaveTextContent(/^—$/);
  });
});

// The lab half of each lab story against the DS story; the DS half is hidden before reading.
describe('Look parity (lookParity against the DS stories)', () => {
  const hideDsHalf = async () => {
    document.querySelector('[data-testid="ds"]')?.setAttribute('hidden', '');
  };
  const names = Object.keys(DsStories).filter(key => key !== 'default');
  for (const name of names) {
    it(name, async () => {
      const LabStory = storyComponent(LabStories, name);
      const DsStory = storyComponent(DsStories, name);
      const lab: ReactElement = <LabStory />;
      const ds: ReactElement = <DsStory />;
      expect(await lookParity(lab, ds, { prepare: hideDsHalf })).toBe('');
    });
  }
});

describe('Public API (format-date-time-api: 0 prop change)', () => {
  it('has a lab story for every DS story', () => {
    expect(
      Object.keys(LabStories)
        .filter(key => key !== 'default')
        .sort(),
    ).toEqual(
      Object.keys(DsStories)
        .filter(key => key !== 'default')
        .sort(),
    );
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['FormatDateTime']);
  });

  it('props equal DS (type-level)', () => {
    const pins: [Equals<FormatDateTimeProps, DsFormatDateTimeProps>] = [true];
    expect(pins).toEqual([true]);
  });
});
