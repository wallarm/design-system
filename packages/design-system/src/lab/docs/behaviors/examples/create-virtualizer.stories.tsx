import { useLayoutEffect, useState } from 'react';

import { useVirtualizer } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
} from '../../../../recipes';

// The lists of the "createVirtualizer" page, as the page writes them, on `useVirtualizer`:
// notes of any height, a log that loads more under a sticky header, days that scroll sideways,
// and invoices that find in page finds.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createVirtualizer',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// The DS Table look: its frame from `listPanelClasses`, and its cell tokens on the rows.
const scroller = cn(listPanelClasses, focusRingClasses, 'h-320 overflow-auto bg-bg-surface-2');
const row = cn(
  'absolute inset-x-0 border-b border-border-primary-light bg-bg-surface-2 px-16 py-8',
  'text-sm text-text-primary hover:overlay-states-primary-hover',
);
const header = cn(
  'sticky top-0 z-10 flex h-32 items-center border-b border-border-primary-light',
  'bg-bg-light-primary px-16 text-xs font-medium text-text-secondary',
);
const title = 'font-medium';
const body = 'text-text-secondary';
const button = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const column = 'flex w-360 flex-col gap-8';
const actions = 'flex gap-8';
const note = 'text-xs text-text-secondary';

// --- Notes: 10,000 rows of different heights ------------------------------------------------

const NOTES = 10000;
const WORDS =
  'the build passed after the cache was cleared and the rule set moved to the new node'.split(' ');
// One to four lines of text, the same for an index on every render.
const noteText = (index: number) =>
  Array.from(
    { length: 6 + ((index * 37) % 4) * 9 },
    (_, i) => WORDS[(index + i) % WORDS.length],
  ).join(' ');

/** Scroll the notes: each one is measured as it renders, and the rows after it move to fit. Press Center 5,000 or Last to jump. The count under the list stays small, because only the rows in view and 4 more past each edge are in the page. */
export const Notes: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => NOTES,
    // The notes' average height: rows are 57 to 117 pixels, so a close guess keeps End near the end.
    estimate: () => 87,
  });
  const measureRow = (index: number) => (el: HTMLElement | null) => virtualizer.measure(index, el);
  const handleCenter = () => virtualizer.scrollToIndex(4999, { align: 'center' });
  const handleLast = () => virtualizer.scrollToIndex(NOTES - 1, { align: 'end' });

  return (
    <div className={column}>
      <div
        ref={virtualizer.connect}
        data-testid='virtualizer-notes'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys
        tabIndex={0}
        className={scroller}
      >
        <div role='list' aria-label='Notes' className='relative' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              ref={measureRow(item.index)}
              role='listitem'
              aria-setsize={NOTES}
              aria-posinset={item.index + 1}
              className={row}
              style={{ top: item.start }}
            >
              <div className={title}>Note {item.index + 1}</div>
              <div className={body}>{noteText(item.index)}</div>
            </div>
          ))}
        </div>
      </div>
      <div className={actions}>
        <button type='button' className={button} onClick={handleCenter}>
          Center 5,000
        </button>
        <button type='button' className={button} onClick={handleLast}>
          Last
        </button>
      </div>
      <p data-testid='virtualizer-notes-rendered' className={note}>
        {items.length} of 10,000 rows in the page
      </p>
    </div>
  );
};

// --- Log: loads more at the end, under a sticky header --------------------------------------

const PAGE = 50;
const HEADER = 32;
const LINE = 36;

/** Scroll to the bottom of the log: 50 more lines load each time the end comes within 10 lines, up to 500. Under the sticky header, Line 1 still starts below it, and Show line 1 puts it there rather than behind the header. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(PAGE);
  const handleEnd = () => setCount(current => Math.min(current + PAGE, 500));
  const { items, size, virtualizer } = useVirtualizer({
    count: () => count,
    estimate: () => LINE,
    scrollMargin: HEADER,
    onEnd: handleEnd,
  });
  // The count grew without a scroll: read the list again once the new count lands.
  useLayoutEffect(() => {
    if (count) virtualizer.refresh();
  }, [count, virtualizer]);
  const handleFirst = () => virtualizer.scrollToIndex(0);

  return (
    <div className={column}>
      <div
        ref={virtualizer.connect}
        data-testid='virtualizer-log'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys
        tabIndex={0}
        className={scroller}
      >
        <div className={header}>Message</div>
        <div role='list' aria-label='Log' className='relative' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={count}
              aria-posinset={item.index + 1}
              className={cn(row, 'flex items-center py-0')}
              style={{ top: item.start, height: LINE }}
            >
              Line {item.index + 1}: request handled
            </div>
          ))}
        </div>
      </div>
      <div className={actions}>
        <button type='button' className={button} onClick={handleFirst}>
          Show line 1
        </button>
      </div>
      <p data-testid='virtualizer-log-count' className={note}>
        {count} lines loaded
      </p>
    </div>
  );
};

// --- Days: a horizontal list ---------------------------------------------------------------

const DAYS = 365;
const DAY = 56;
const dayCell = cn(
  'absolute inset-y-0 flex flex-col items-center justify-center',
  'border-e border-border-primary-light text-sm text-text-primary hover:overlay-states-primary-hover',
);
const strip = cn(listPanelClasses, focusRingClasses, 'h-72 w-360 overflow-x-auto bg-bg-surface-2');
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dayLabel = (index: number) => date.format(Date.UTC(2026, 0, 1 + index));

/** Scroll sideways through the 365 days of 2026, or press Dec 31: `scrollToIndex` brings the last day in. Only the days in view and 4 more past each edge are rendered. */
export const Horizontal: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => DAYS,
    estimate: () => DAY,
    horizontal: true,
  });
  const handleLastDay = () => virtualizer.scrollToIndex(DAYS - 1);

  return (
    <div className={column}>
      <div
        ref={virtualizer.connect}
        data-testid='virtualizer-days'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys
        tabIndex={0}
        className={strip}
      >
        <div role='list' aria-label='Days' className='relative h-full' style={{ width: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={DAYS}
              aria-posinset={item.index + 1}
              className={dayCell}
              style={{ left: item.start, width: DAY }}
            >
              {dayLabel(item.index)}
            </div>
          ))}
        </div>
      </div>
      <div className={actions}>
        <button type='button' className={button} onClick={handleLastDay}>
          Dec 31
        </button>
      </div>
      <p data-testid='virtualizer-days-rendered' className={note}>
        {items.length} of 365 days in the page
      </p>
    </div>
  );
};

// --- Invoices: find in page finds rows that aren't rendered ---------------------------------

const INVOICES = 2000;
const CUSTOMERS = ['Northwind', 'Contoso', 'Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'];
const invoiceId = (index: number) => `INV-${String(index + 1).padStart(4, '0')}`;
const customer = (index: number) => CUSTOMERS[(index * 3) % CUSTOMERS.length] ?? '';
const invoiceRow = cn(
  row,
  'flex items-center justify-between py-0 data-[found]:overlay-states-primary-active',
);

/** Press Command+F or Ctrl+F and search for INV-1500. The browser finds it though it isn't rendered: the list scrolls to it and marks it. Searching for Acme counts every Acme invoice, rendered or not. */
export const FindInPage: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => INVOICES,
    estimate: () => LINE,
    findable: index => [invoiceId(index), customer(index)],
  });
  const connect = (el: HTMLElement | null) => virtualizer.connect(el, { findable: true });
  const findable = (index: number, part: number) => (el: HTMLElement | null) =>
    virtualizer.findableText(index, el, part);

  return (
    <div className={column}>
      <div
        ref={connect}
        data-testid='virtualizer-invoices'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys
        tabIndex={0}
        className={scroller}
      >
        <div role='list' aria-label='Invoices' className='relative' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={INVOICES}
              aria-posinset={item.index + 1}
              data-found={item.found ? '' : undefined}
              className={invoiceRow}
              style={{ top: item.start, height: LINE }}
            >
              <span ref={findable(item.index, 0)} className='tabular-nums' />
              <span ref={findable(item.index, 1)} className={body} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
