import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { useMergedRef, useStickToBottom, useVirtualizer } from '@wallarm-org/behaviors/react';
import { ArrowDown } from '../../../icons';
import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../recipes';

const meta = {
  title: 'Behaviors Lab/Recipes/AttackLog',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A live log of 10 000 attacks that renders only the rows in view (`useVirtualizer`) and follows its end while the reader is there (`useStickToBottom`).',
      },
    },
  },
} satisfies Meta;

export default meta;

const ROW = 32;
const START = Date.UTC(2026, 0, 1);

const badge = { type: 'secondary', size: 'medium', textVariant: 'default', muted: false } as const;
const ATTACKS = [
  { name: 'SQL injection', badgeClass: badgeRecipe({ ...badge, color: 'red' }) },
  { name: 'Path traversal', badgeClass: badgeRecipe({ ...badge, color: 'amber' }) },
  { name: 'Brute force', badgeClass: badgeRecipe({ ...badge, color: 'violet' }) },
];
const PATHS = ['/api/v1/login', '/api/v1/orders?id=1%27--', '/static/../../etc/passwd'];

const eventAt = (index: number) => ({
  id: index,
  time: new Date(START + index * 1000).toISOString().slice(11, 19),
  attack: ATTACKS[(index * 7) % ATTACKS.length],
  ip: `203.0.113.${(index * 37) % 256}`,
  path: PATHS[(index * 5) % PATHS.length],
});
const INITIAL = Array.from({ length: 10_000 }, (_, index) => eventAt(index));

const jumpClasses = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

/** Use for a stream that keeps growing: live attacks, audit events, a build's output. */
export const AttackLog: StoryFn<typeof meta> = () => {
  const [events, setEvents] = useState(INITIAL);
  const scroller = useRef<HTMLDivElement>(null);
  const { ref, state, scrollToBottom } = useStickToBottom();
  const { items, size, virtualizer } = useVirtualizer({
    count: () => events.length,
    estimate: () => ROW,
  });
  const logRef = useMergedRef(useMergedRef<HTMLDivElement>(scroller, ref), virtualizer.connect);

  // The rows grow without a scroll, so the virtualizer reads them again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for each new list of events
  useLayoutEffect(() => virtualizer.refresh(), [events, virtualizer]);

  // Stands in for the app's event stream.
  useEffect(() => {
    const timer = setInterval(() => setEvents(list => [...list, eventAt(list.length)]), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLatest = () => {
    scrollToBottom();
    // The button leaves the page, so the log takes its focus.
    scroller.current?.focus();
  };

  return (
    <div
      data-slot='attack-log'
      data-testid='attack-log'
      className={cn(cardRecipe(), 'relative h-auto max-w-800 gap-0 py-0')}
    >
      <div className='flex items-center justify-between border-b border-border-primary-light px-16 py-8'>
        <span className='font-medium text-text-primary'>Attacks</span>
        <span className='text-text-secondary'>{state.following ? 'Live' : 'Paused'}</span>
      </div>
      <div
        ref={logRef}
        role='region'
        aria-label='Attacks'
        data-testid='attack-log--scroller'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys
        tabIndex={0}
        className={cn(focusRingClasses, 'h-320 overflow-auto ring-inset')}
      >
        <div
          role='list'
          className='relative h-[var(--log-height)]'
          style={{ '--log-height': `${size}px` } as CSSProperties}
        >
          {items.map(({ key, index, start }) => {
            const event = events[index];
            return (
              <div
                key={key}
                role='listitem'
                aria-setsize={events.length}
                aria-posinset={index + 1}
                className='absolute inset-x-0 grid h-32 grid-cols-[64px_112px_112px_1fr] items-center gap-12 px-16 hover:bg-states-primary-hover'
                style={{ top: start }}
              >
                <span className='font-mono text-xs text-text-secondary'>{event?.time}</span>
                <span className={event?.attack?.badgeClass}>{event?.attack?.name}</span>
                <span className='font-mono text-xs text-text-primary'>{event?.ip}</span>
                <span className='truncate font-mono text-xs text-text-secondary'>
                  {event?.path}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {!state.following && (
        // Placed by a wrapper: the button's hover overlay sets its own position, and its fill is
        // translucent in the dark theme.
        <div className='absolute bottom-12 left-1/2 -translate-x-1/2 rounded-8 bg-bg-surface-2'>
          <button
            type='button'
            data-testid='attack-log--latest'
            data-analytics-id='attack-log-latest'
            className={jumpClasses}
            onClick={handleLatest}
          >
            <ArrowDown />
            Jump to latest
          </button>
        </div>
      )}
    </div>
  );
};
