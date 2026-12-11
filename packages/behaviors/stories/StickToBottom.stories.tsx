// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { StickToBottomState } from '@wallarm-org/behaviors';
import { useMergedRef, useStickToBottom } from '@wallarm-org/behaviors/react';
import { ArrowDown } from './icons';

const meta = {
  title: 'Behaviors/Primitives/StickToBottom',
} satisfies Meta;

export default meta;

const STEPS = ['Resolving packages', 'Compiling', 'Bundling', 'Checking types', 'Running tests'];
const TOTAL = 80;

const nextLines = (current: string[]) =>
  current.length >= TOTAL
    ? current
    : current.length === TOTAL - 1
      ? [...current, 'Done in 24s.']
      : [...current, `${STEPS[current.length % STEPS.length]} (${current.length + 1}/${TOTAL})`];

/**
 * Lines stream in and the log stays at its end. Scroll up, or focus Build output and press
 * Up Arrow: the status reads Paused and Jump to latest shows. Click it to scroll back down and
 * follow again.
 */
export const BuildLog: StoryFn<typeof meta> = () => {
  const [lines, setLines] = useState<string[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const { ref, state, scrollToBottom } = useStickToBottom();
  const scrollerRef = useMergedRef<HTMLDivElement>(scroller, ref);

  // Stands in for the build's output stream.
  useEffect(() => {
    const timer = setInterval(() => setLines(nextLines), 250);
    return () => clearInterval(timer);
  }, []);

  const handleJump = () => {
    scrollToBottom({ behavior: 'smooth' });
    // The button leaves the page, so the log takes its focus.
    scroller.current?.focus();
  };

  const status = state.following ? 'Live' : state.unseen ? 'Paused, new lines below' : 'Paused';

  return (
    <section aria-label='Build' data-testid='build'>
      <header>
        <span>Build output</span>
        <span>{status}</span>
      </header>
      <div
        ref={scrollerRef}
        role='log'
        aria-label='Build output'
        data-testid='build-log'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys, as UI SDK's
        tabIndex={0}
      >
        {lines.map(line => (
          <div key={line}>{line}</div>
        ))}
      </div>
      {!state.following && (
        <button type='button' data-testid='jump-to-latest' onClick={handleJump}>
          <ArrowDown />
          Jump to latest
        </button>
      )}
    </section>
  );
};

const ANSWER =
  'A rule set applies to every request that matches its path and host. Rules run in order, and the first rule that blocks a request stops it. A rule in monitoring mode only logs what it would block, so you can watch it for a day before you turn it on. Rules you add here reach every node within a minute, and the history keeps each change with who made it, so you can roll one back. '.repeat(
    3,
  );

/**
 * One answer that grows a word at a time: the behavior watches the row's size too, so the end
 * stays in view while the same row grows. `threshold={48}` counts 48 px from the end as the end,
 * so a small scroll up doesn't let go. Press Ask again to restart.
 */
export const StreamingAnswer: StoryFn<typeof meta> = () => {
  const [words, setWords] = useState(0);
  const [run, setRun] = useState(0);
  const { ref, state, scrollToBottom } = useStickToBottom({ threshold: 48 });
  const total = ANSWER.split(' ').length;

  // Stands in for a model's stream.
  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts on each run
  useEffect(() => {
    setWords(0);
    const timer = setInterval(() => setWords(count => Math.min(count + 1, total)), 40);
    return () => clearInterval(timer);
  }, [run, total]);

  const handleAgain = () => setRun(value => value + 1);
  const handleJump = () => scrollToBottom();

  return (
    <section aria-label='Assistant' data-testid='assistant'>
      <header>
        <span>Assistant</span>
        <span>{state.atBottom ? 'At the end' : 'Reading above'}</span>
      </header>
      <div
        ref={ref}
        role='log'
        aria-label='Answer'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys
        tabIndex={0}
      >
        <p>How do rule sets apply?</p>
        <p>{ANSWER.split(' ').slice(0, words).join(' ')}</p>
      </div>
      {!state.following && (
        <button type='button' onClick={handleJump}>
          <ArrowDown />
          Jump to latest
        </button>
      )}
      <button type='button' onClick={handleAgain}>
        Ask again
      </button>
    </section>
  );
};

const EVENTS = Array.from(
  { length: 30 },
  (_, index) => `Event ${index + 1}: rule ${100 + index} matched`,
);

/**
 * `initial: false` leaves the scroll position alone: the feed opens at its top and doesn't follow.
 * Scroll to the end and it follows from there. `onChange` counts each state change in the line
 * below, and Add an event adds one.
 */
export const StartAtTop: StoryFn<typeof meta> = () => {
  const [events, setEvents] = useState(EVENTS);
  const [changes, setChanges] = useState(0);

  const handleChange = (_state: StickToBottomState) => setChanges(count => count + 1);
  const { ref, state } = useStickToBottom({ initial: false, onChange: handleChange });

  const handleAdd = () =>
    setEvents(current => [
      ...current,
      `Event ${current.length + 1}: rule ${100 + current.length} matched`,
    ]);

  return (
    <section aria-label='Events' data-testid='events'>
      <header>
        <span>Events</span>
        <span>{state.following ? 'Following' : 'Not following'}</span>
      </header>
      <div
        ref={ref}
        role='log'
        aria-label='Event feed'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys
        tabIndex={0}
      >
        {events.map(event => (
          <div key={event}>{event}</div>
        ))}
      </div>
      <div>
        <button type='button' onClick={handleAdd}>
          Add an event
        </button>
        <output>
          {changes} state changes{state.unseen ? ', new events below' : ''}
        </output>
      </div>
    </section>
  );
};
