import { useEffect, useState } from 'react';

import {
  createStickToBottom,
  definePrimitive,
  type StickToBottomState,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ArrowDown } from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../../recipes';

// The primitive of the "createStickToBottom" page, as the page writes it: a log that follows its
// end, a jump button shown while it doesn't, and a Follow output toggle.

interface BuildLogOptions {
  /** Whether it follows from the start. */
  initial?: boolean;
  /** How close to the end, in pixels, still counts as at the bottom. */
  threshold?: number;
  /** Runs each time `following`, `atBottom` or `unseen` changes. */
  onStateChange?: (state: StickToBottomState) => void;
}

const buildLog = definePrimitive({
  name: 'build-log',
  options: { initial: 'boolean', threshold: 'number', onStateChange: 'callback' },
  state: (options: BuildLogOptions): StickToBottomState => ({
    following: options.initial ?? true,
    atBottom: true,
    unseen: false,
  }),
  api: ctx => {
    let scroller: HTMLElement | undefined;
    // A getter, so a later threshold or onStateChange applies.
    const stick = createStickToBottom(() => ({
      initial: ctx.options().initial,
      threshold: ctx.options().threshold,
      onChange: state => {
        ctx.store.set(state);
        ctx.options().onStateChange?.(state);
      },
    }));
    return {
      stick,
      connect(el: HTMLElement) {
        scroller = el;
        const disconnect = stick.connect(el);
        return () => {
          disconnect();
          scroller = undefined;
        };
      },
      jump() {
        stick.scrollToBottom({ behavior: 'smooth' });
        // The jump button hides itself, so the log takes its focus.
        scroller?.focus();
      },
    };
  },
  slots: {
    root: {},
    log: {
      attrs: () => ({ role: 'log', tabIndex: 0, style: { overflow: 'auto' } }),
      bind: (el, { api }) => api.connect(el),
    },
    jump: {
      attrs: state => ({
        type: 'button',
        hidden: state.following || state.atBottom,
        'data-unseen': state.unseen || undefined,
      }),
      press: ({ api }) => api.jump(),
    },
    follow: {
      attrs: state => ({
        type: 'button',
        'aria-pressed': state.following,
        'data-unseen': state.unseen || undefined,
      }),
      press: ({ api, store }) => {
        if (store.get().following) {
          api.stick.release();
        } else {
          // Not api.jump(): the toggle stays in view, so it keeps focus.
          api.stick.scrollToBottom({ behavior: 'smooth' });
        }
      },
    },
  },
});

const BuildLog = createParts(buildLog, {
  root: 'div',
  log: 'div',
  jump: 'button',
  follow: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createStickToBottom',
  component: BuildLog.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof BuildLog.Root>;

export default meta;

const STEPS = ['Resolving packages', 'Compiling', 'Bundling', 'Checking types', 'Running tests'];
// The log keeps its latest lines and drops older ones from the top.
const KEEP = 120;

interface Line {
  id: number;
  text: string;
}

const nextLines = (current: Line[]): Line[] => {
  const id = (current.at(-1)?.id ?? 0) + 1;
  const line = { id, text: `[${String(id).padStart(4, '0')}] ${STEPS[id % STEPS.length]}` };
  return [...current, line].slice(-KEEP);
};

// Stands in for the build's output stream: a line every 300 ms.
const useStream = () => {
  const [lines, setLines] = useState<Line[]>([]);
  useEffect(() => {
    const timer = setInterval(() => setLines(nextLines), 300);
    return () => clearInterval(timer);
  }, []);
  return lines;
};

const statusOf = (state: StickToBottomState) =>
  state.following ? 'Live' : state.unseen ? 'Paused, new lines below' : 'Paused';

// No DS log component: a card with a header, a focusable scroller and outline buttons.
const root = cn(cardRecipe({ color: 'primary' }), 'relative h-auto w-480 max-w-full gap-0 py-0');
const header =
  'flex items-center justify-between gap-8 border-b border-border-primary-light px-16 py-8';
const title = 'font-medium text-text-primary';
const status = 'text-text-secondary';
const log = cn(focusRingClasses, 'h-240 py-8 ring-inset');
const line = 'px-16 font-mono text-xs leading-20 text-text-primary';
// The button's hover overlay sets its own position, so a wrapper places it.
const jumpWrapper = 'absolute bottom-12 left-1/2 -translate-x-1/2 rounded-8 bg-bg-surface-2';
const button = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
// A dot on the toggle while new lines wait below.
const follow = cn(
  button,
  'aria-pressed:text-text-brand',
  "data-unseen:after:size-6 data-unseen:after:rounded-full data-unseen:after:bg-bg-fill-brand data-unseen:after:content-['']",
);

/** Lines stream in and the log stays at its end. Scroll up, or focus Build output and press Up Arrow: the status reads Paused, and Jump to latest shows once a new line lands below. Press it to glide back to the end and follow again. */
export const Basic: StoryFn<typeof meta> = () => {
  const lines = useStream();
  const [state, setState] = useState<StickToBottomState | null>(null);
  const handleStateChange = (next: StickToBottomState) => setState(next);
  return (
    <BuildLog.Root
      onStateChange={handleStateChange}
      className={root}
      data-testid='create-stick-to-bottom-basic'
    >
      <div className={header}>
        <span className={title}>Build output</span>
        <span className={status}>{state ? statusOf(state) : 'Live'}</span>
      </div>
      <BuildLog.Log aria-label='Build output' className={log}>
        {lines.map(item => (
          <div key={item.id} className={line}>
            {item.text}
          </div>
        ))}
      </BuildLog.Log>
      <div className={jumpWrapper}>
        <BuildLog.Jump className={button}>
          <ArrowDown />
          Jump to latest
        </BuildLog.Jump>
      </div>
    </BuildLog.Root>
  );
};

/** Press Follow output to stop following: the log holds still while lines keep arriving, and a dot shows on the toggle. Press it again to catch up. Scrolling up turns it off too, and scrolling back to the end turns it on. */
export const FollowOutput: StoryFn<typeof meta> = () => {
  const lines = useStream();
  return (
    <BuildLog.Root className={root} data-testid='create-stick-to-bottom-follow'>
      <div className={header}>
        <span className={title}>Deploy log</span>
        <BuildLog.Follow className={follow}>Follow output</BuildLog.Follow>
      </div>
      <BuildLog.Log aria-label='Deploy log' aria-live='off' className={log}>
        {lines.map(item => (
          <div key={item.id} className={line}>
            {item.text}
          </div>
        ))}
      </BuildLog.Log>
    </BuildLog.Root>
  );
};
