import { useState } from 'react';

import {
  createLoadMore,
  definePrimitive,
  type ListStatus,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts, ListboxItem, ListboxRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, focusRingClasses, menuItemRecipe, menuPanelClasses } from '../../../../recipes';

// The primitives of the "createLoadMore" page, as the page writes them: an event feed that keeps
// focus on the list and gates its own `onLoadMore`, and a Listbox that pages through its options.

interface FeedOptions {
  /** The rows loaded so far, in order. */
  rows: string[];
  status?: ListStatus;
  /** Loads the next page; left out when there are no more pages. */
  onLoadMore?: () => void;
}

interface FeedState {
  highlighted: string | null;
}

const feed = definePrimitive({
  name: 'feed',
  options: { rows: 'list', status: 'string', onLoadMore: 'callback' },
  state: (_options: FeedOptions): FeedState => ({ highlighted: null }),
  api: ctx => {
    const more = createLoadMore({
      count: () => ctx.options().rows.length,
      status: () => ctx.options().status,
      onLoadMore: () => ctx.options().onLoadMore,
      last: () => ctx.options().rows.at(-1),
    });
    // The highlight on the last row asks for the next page; the gate keeps it to once per page.
    const highlight = (row: string | undefined) => {
      if (row === undefined) return;
      ctx.store.set({ highlighted: row });
      if (row === ctx.options().rows.at(-1)) more.reached();
    };
    return {
      more,
      highlight,
      keydown(event: KeyboardEvent) {
        const { rows } = ctx.options();
        const current = rows.indexOf(ctx.store.get().highlighted ?? '');
        if (event.key === 'ArrowDown') highlight(rows[Math.min(current + 1, rows.length - 1)]);
        else if (event.key === 'ArrowUp') highlight(rows[Math.max(current - 1, 0)]);
        else if (event.key === 'End') highlight(rows.at(-1));
        else if (event.key === 'Home') highlight(rows[0]);
        else return;
        event.preventDefault();
      },
    };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: (state: FeedState, view) => ({
        tabIndex: 0,
        'aria-activedescendant':
          state.highlighted === null ? undefined : view.id('item', state.highlighted),
      }),
      on: { keydown: (event, ctx) => ctx.api.keydown(event) },
      // Scrolling the list near its end asks too.
      bind: (el, ctx) => ctx.api.more.bind(el),
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        id: view.id('item', view.key),
        'aria-selected': state.highlighted === view.key,
      }),
      press: ctx => ctx.api.highlight(String(ctx.key)),
      track: state => state.highlighted,
      update: (el, ctx) => {
        if (ctx.store.get().highlighted === ctx.key) el.scrollIntoView({ block: 'nearest' });
      },
    },
  },
});

const Feed = createParts(feed, { root: 'div', item: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createLoadMore',
  component: Feed.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Feed.Root>;

export default meta;

// The DS Select list, in the page: its panel without the shadow of a floating layer, and its rows.
const list = cn(menuPanelClasses, 'h-200 w-240 overflow-y-auto shadow-none');
const feedList = cn(list, focusRingClasses);
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'aria-selected:bg-states-primary-active data-[state=checked]:bg-states-primary-active',
);
const statusRow = 'px-8 py-6 text-sm text-text-secondary';
const note = 'text-sm text-text-secondary';
const stack = 'flex flex-col gap-8';

const PAGE = 20;
const TOTAL = 100;

/** A fake pager: the rows of page `page`, after 800 milliseconds. */
function fetchPage(page: number, name: string): Promise<string[]> {
  const rows = Array.from({ length: PAGE }, (_, i) => `${name} ${page * PAGE + i + 1}`);
  return new Promise(resolve => setTimeout(resolve, 800, rows));
}

const FIRST_EVENTS = Array.from({ length: PAGE }, (_, i) => `Event ${i + 1}`);

/** Click Event 1, then press End: the highlight lands on Event 20 and the next page loads. Or scroll to the bottom. Once a page is asked for, more presses and scrolls do nothing until it lands. Paging stops at 100 events. */
export const InfiniteList: StoryFn<typeof meta> = () => {
  const [rows, setRows] = useState(FIRST_EVENTS);
  const [status, setStatus] = useState<ListStatus>('idle');
  const done = rows.length >= TOTAL;

  async function handleLoadMore() {
    setStatus('loading');
    const page = await fetchPage(rows.length / PAGE, 'Event');
    setRows(current => [...current, ...page]);
    setStatus('idle');
  }

  return (
    <div className={stack}>
      <Feed.Root
        aria-label='Events'
        aria-busy={status === 'loading'}
        rows={rows}
        status={status}
        onLoadMore={done ? undefined : handleLoadMore}
        className={feedList}
        data-testid='load-more-infinite'
      >
        {rows.map(row => (
          <Feed.Item key={row} value={row} className={item}>
            {row}
          </Feed.Item>
        ))}
        {status === 'loading' && <div className={statusRow}>Loading more…</div>}
      </Feed.Root>
      <p className={note}>
        {rows.length} of {TOTAL} events loaded
      </p>
    </div>
  );
};

/** Press End or scroll to the bottom: the first try at page 2 fails. Press Down Arrow on Event 20, or scroll up a little and back down: after an error the same page is asked for again, and this time it loads. */
export const Retry: StoryFn<typeof meta> = () => {
  const [rows, setRows] = useState(FIRST_EVENTS);
  const [status, setStatus] = useState<ListStatus>('idle');
  const [failed, setFailed] = useState(false);

  async function handleLoadMore() {
    setStatus('loading');
    const page = await fetchPage(rows.length / PAGE, 'Event');
    if (!failed) {
      setFailed(true);
      setStatus('error');
      return;
    }
    setRows(current => [...current, ...page]);
    setStatus('idle');
  }

  return (
    <Feed.Root
      aria-label='Events'
      rows={rows}
      status={status}
      onLoadMore={rows.length >= TOTAL ? undefined : handleLoadMore}
      className={feedList}
      data-testid='load-more-retry'
    >
      {rows.map(row => (
        <Feed.Item key={row} value={row} className={item}>
          {row}
        </Feed.Item>
      ))}
      {status === 'loading' && <div className={statusRow}>Loading more…</div>}
      {status === 'error' && <div className={statusRow}>Couldn’t load. Try again.</div>}
    </Feed.Root>
  );
};

const FIRST_HOSTS = Array.from({ length: PAGE }, (_, i) => `Host ${i + 1}`);

/** Tab into the list and press End: focus moves to Host 20 and the next page loads. Scrolling to the bottom does the same. The Listbox gates `onLoadMore` itself and sets `aria-busy` while `status` is `loading`. */
export const InListbox: StoryFn<typeof meta> = () => {
  const [rows, setRows] = useState(FIRST_HOSTS);
  const [status, setStatus] = useState<ListStatus>('idle');

  async function handleLoadMore() {
    setStatus('loading');
    const page = await fetchPage(rows.length / PAGE, 'Host');
    setRows(current => [...current, ...page]);
    setStatus('idle');
  }

  return (
    <ListboxRoot
      aria-label='Hosts'
      status={status}
      onLoadMore={rows.length >= TOTAL ? undefined : handleLoadMore}
      className={list}
      data-testid='load-more-listbox'
    >
      {rows.map(row => (
        <ListboxItem key={row} value={row} className={item}>
          {row}
        </ListboxItem>
      ))}
      {status === 'loading' && <div className={statusRow}>Loading more…</div>}
    </ListboxRoot>
  );
};
