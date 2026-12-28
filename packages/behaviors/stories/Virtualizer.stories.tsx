// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useLayoutEffect, useState } from 'react';

import { useVirtualizer } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

const meta = {
  title: 'Behaviors/Primitives/Virtualizer',
} satisfies Meta;

export default meta;

const COUNT = 10000;
const ROW = 40;

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const amount = (index: number) => money.format(((index * 7919) % 100000) / 100);

/** Scroll the list, or press Tab to focus it and press End: Entry 10000 shows. The count under the list stays small, because only the rows in view and 4 past each edge are in the page. */
export const Ledger: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
  });

  return (
    <>
      <div
        ref={virtualizer.connect}
        data-testid='ledger'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable), as UI SDK's
        tabIndex={0}
      >
        <div role='list' aria-label='Ledger' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={COUNT}
              aria-posinset={item.index + 1}
              style={{ top: item.start, height: ROW }}
            >
              <span>Entry {item.index + 1}</span>
              <span>{amount(item.index)}</span>
            </div>
          ))}
        </div>
      </div>
      <output>{items.length} of 10,000 rows in the page</output>
    </>
  );
};

const WORDS =
  'the rule blocked a request from an unknown host while the scanner checked every path'.split(' ');
const NOTES = Array.from({ length: 2000 }, (_, index) => ({
  id: `note-${index + 1}`,
  text: WORDS.slice(0, 3 + ((index * 7) % WORDS.length)).join(' '),
  lines: 1 + (index % 4),
}));
const noteText = (index: number) => {
  const note = NOTES[index];
  return note ? Array.from({ length: note.lines }, () => note.text).join('. ') : '';
};

/** Notes of one to four lines. Each rendered row is measured, so the rows below it move to fit, and `key` keeps a measured size with its note. Scroll fast: the scrollbar settles as rows measure. */
export const VariableRows: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => NOTES.length,
    estimate: () => 64,
    key: index => NOTES[index]?.id ?? String(index),
  });

  return (
    <div
      ref={virtualizer.connect}
      data-testid='notes'
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
      tabIndex={0}
    >
      <div role='list' aria-label='Notes' style={{ height: size }}>
        {items.map(item => (
          <div
            key={item.key}
            ref={el => virtualizer.measure(item.index, el)}
            role='listitem'
            aria-setsize={NOTES.length}
            aria-posinset={item.index + 1}
            style={{ top: item.start }}
          >
            {item.index + 1}. {noteText(item.index)}
          </div>
        ))}
      </div>
    </div>
  );
};

const PAGE = 50;

/** The list starts with 50 entries. Scroll down: `onEnd` runs 10 rows before the end and the next 50 load after half a second, up to 500. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(PAGE);
  const [loading, setLoading] = useState(false);

  const handleEnd = () => {
    if (loading || count >= 500) return;
    setLoading(true);
    setTimeout(() => {
      setCount(current => current + PAGE);
      setLoading(false);
    }, 500);
  };

  const { items, size, virtualizer } = useVirtualizer({
    count: () => count,
    estimate: () => ROW,
    onEnd: handleEnd,
  });
  // The rows changed without a scroll: read the list again after each commit.
  useLayoutEffect(() => {
    virtualizer.refresh();
  });

  return (
    <>
      <div
        ref={virtualizer.connect}
        data-testid='ledger'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
        tabIndex={0}
      >
        <div role='list' aria-label='Ledger' aria-busy={loading} style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={count}
              aria-posinset={item.index + 1}
              style={{ top: item.start, height: ROW }}
            >
              <span>Entry {item.index + 1}</span>
              <span>{amount(item.index)}</span>
            </div>
          ))}
        </div>
      </div>
      <output>{loading ? 'Loading 50 more…' : `${count} entries loaded`}</output>
    </>
  );
};

const HEADER = 32;

/** The list has a sticky header, so `scrollMargin` is its height. Press a button: `scrollToIndex` brings Entry 5000 to the start, the center or the end of the view, below the header. Auto scrolls only as far as it takes. */
export const ScrollToRow: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
    scrollMargin: HEADER,
  });

  const handleStart = () => virtualizer.scrollToIndex(4999, { align: 'start' });
  const handleCenter = () => virtualizer.scrollToIndex(4999, { align: 'center' });
  const handleEnd = () => virtualizer.scrollToIndex(4999, { align: 'end' });
  const handleAuto = () => virtualizer.scrollToIndex(4999, { align: 'auto', behavior: 'smooth' });

  return (
    <>
      <div>
        <button type='button' onClick={handleStart}>
          Start
        </button>
        <button type='button' onClick={handleCenter}>
          Center
        </button>
        <button type='button' onClick={handleEnd}>
          End
        </button>
        <button type='button' onClick={handleAuto}>
          Auto, smooth
        </button>
      </div>
      <div
        ref={virtualizer.connect}
        data-testid='ledger'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
        tabIndex={0}
      >
        <p>
          <span>Entry</span>
          <span>Amount</span>
        </p>
        <div role='list' aria-label='Ledger' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={COUNT}
              aria-posinset={item.index + 1}
              style={{ top: item.start, height: ROW }}
            >
              <span>Entry {item.index + 1}</span>
              <span>{amount(item.index)}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

const DAYS = 365;
const DAY = 96;
const dayLabel = (index: number) =>
  new Date(Date.UTC(2026, 0, 1 + index)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** `horizontal` virtualizes columns: a year of days in a row. Scroll sideways, or focus it and press End: only the days in view are in the page, at `left: item.start`. */
export const Horizontal: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => DAYS,
    estimate: () => DAY,
    horizontal: true,
  });

  return (
    <div
      ref={virtualizer.connect}
      data-testid='days'
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
      tabIndex={0}
    >
      <div role='list' aria-label='Days of 2026' style={{ width: size }}>
        {items.map(item => (
          <div
            key={item.key}
            role='listitem'
            aria-setsize={DAYS}
            aria-posinset={item.index + 1}
            style={{ left: item.start, width: DAY }}
          >
            {dayLabel(item.index)}
          </div>
        ))}
      </div>
    </div>
  );
};

const HOSTS = Array.from(
  { length: COUNT },
  (_, index) => `host-${((index * 7919) % COUNT).toString().padStart(4, '0')}.example.com`,
);

/** Press Ctrl+F (⌘F) and search for host-0042: the browser finds the row although it isn't rendered, scrolls the list to it and highlights the match in the row. The found row is marked. */
export const FindInPage: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
    findable: index => HOSTS[index] ?? '',
  });

  const connect = (el: HTMLElement | null) => virtualizer.connect(el, { findable: true });

  return (
    <div
      ref={connect}
      data-testid='hosts'
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
      tabIndex={0}
    >
      <div role='list' aria-label='Hosts' style={{ height: size }}>
        {items.map(item => (
          <div
            key={item.key}
            role='listitem'
            aria-setsize={COUNT}
            aria-posinset={item.index + 1}
            aria-current={item.found ? 'true' : undefined}
            style={{ top: item.start, height: ROW }}
          >
            <span ref={el => virtualizer.findableText(item.index, el)} />
            {item.found && <span>Found</span>}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Each row has a button. Click Open on Entry 3, then scroll far down: `keep` keeps that row rendered, so focus stays on its button instead of dropping to the page. Press Shift+Tab and Tab to check. */
export const KeepFocused: StoryFn<typeof meta> = () => {
  const [focused, setFocused] = useState<number | null>(null);

  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
    keep: () => (focused === null ? [] : [focused]),
  });

  return (
    <div ref={virtualizer.connect} data-testid='ledger'>
      <div role='list' aria-label='Ledger' style={{ height: size }}>
        {items.map(item => {
          const handleFocus = () => setFocused(item.index);
          return (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={COUNT}
              aria-posinset={item.index + 1}
              style={{ top: item.start, height: ROW }}
            >
              <span>Entry {item.index + 1}</span>
              <button type='button' onFocus={handleFocus}>
                Open
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** The list holds Messages 901 to 1000. Scroll a little, then press Load earlier: 100 older messages go in above, and `prepend()` keeps the rows in view where they are on screen. */
export const LoadEarlier: StoryFn<typeof meta> = () => {
  const [first, setFirst] = useState(901);
  const count = 1001 - first;

  const { items, size, virtualizer } = useVirtualizer({
    count: () => count,
    estimate: () => ROW,
    // The message's own number, so the row in view is found again after rows go in above it.
    key: index => String(first + index),
  });
  // The rows changed without a scroll: read the list again after each commit.
  useLayoutEffect(() => {
    virtualizer.refresh();
  });

  const handleLoad = () => {
    if (first === 1) return;
    virtualizer.prepend();
    setFirst(value => Math.max(1, value - 100));
  };

  return (
    <>
      <button type='button' disabled={first === 1} onClick={handleLoad}>
        Load earlier
      </button>
      <div
        ref={virtualizer.connect}
        data-testid='messages'
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroller takes focus for its keys (axe scrollable-region-focusable)
        tabIndex={0}
      >
        <div role='list' aria-label='Messages' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={count}
              aria-posinset={item.index + 1}
              style={{ top: item.start, height: ROW }}
            >
              Message {first + item.index}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
