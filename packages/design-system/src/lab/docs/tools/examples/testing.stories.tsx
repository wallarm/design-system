import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  toggleGroup,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import {
  checkDirection,
  checkServer,
  mount,
  patternProblems,
} from '@wallarm-org/behaviors/testing';
import { buttonBaseRecipe, buttonRecipe, cn, focusRingClasses } from '../../../../recipes';

// The testing kit run in the page: the `mount` test from "Use it", then `checkServer` and
// `checkDirection` on a small pager built with definePrimitive.

const meta = {
  title: 'Behaviors/Examples/Tools/Testing',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const LAST_PAGE = 5;

interface PagerOptions {
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number, details: ChangeDetails<'arrow-key'>) => void;
}

// Right to left, ArrowLeft goes forward. Read the computed direction, so it follows `dir`.
const readsDirection = (el: HTMLElement) =>
  getComputedStyle(el).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
// A mistake checkDirection finds: ArrowRight goes forward whatever the direction.
const ignoresDirection = () => 'ArrowRight';

const pageLabel = (page: number) => `Page ${page}`;
// A mistake checkServer finds: the label reads the clock, so server and client HTML differ.
const timedLabel = (page: number) => `Page ${page}, ${new Date().toLocaleTimeString()}`;

// A pager: one focusable group, the arrows step `page`. The demos swap in the mistakes above.
const definePager = (
  name: string,
  label: (page: number) => string,
  forwardKey: (el: HTMLElement) => string,
) =>
  definePrimitive({
    name,
    state: (options: PagerOptions) => ({ page: options.page ?? options.defaultPage ?? 1 }),
    controlled: ['page'],
    api: ctx => {
      const change = createChange(ctx);
      return {
        step: (by: number, event: Event) => {
          const page = Math.min(LAST_PAGE, Math.max(1, ctx.store.get().page + by));
          return change('page', page, { reason: 'arrow-key', event });
        },
      };
    },
    slots: {
      root: {
        role: 'group',
        focus: 'tab-stop',
        attrs: state => ({ tabIndex: 0, 'aria-label': label(state.page) }),
        on: {
          keydown: (event, ctx) => {
            const forward = forwardKey(ctx.el);
            const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
            if (event.key === forward) ctx.api.step(1, event);
            if (event.key === back) ctx.api.step(-1, event);
          },
        },
      },
    },
  });

const pager = definePager('pager', pageLabel, readsDirection);
const timedPager = definePager('timedPager', timedLabel, readsDirection);
const fixedPager = definePager('fixedPager', pageLabel, ignoresDirection);

const Pager = createParts(pager, { root: 'div' });

const button = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const pagerBox = cn(
  focusRingClasses,
  'rounded-8 border border-border-primary px-12 py-8 font-sans text-sm text-text-primary tabular-nums',
);
const column = 'flex w-600 max-w-full flex-col items-start gap-12';
const row = 'flex flex-wrap items-center gap-12';
const note = 'flex items-center gap-8 text-sm text-text-secondary';
const report =
  'w-full whitespace-pre-wrap rounded-8 bg-bg-light-primary p-12 font-mono text-xs text-text-primary';

const markup =
  '<root aria-label="Format"><item value="b">Bold</item><item value="i">Italic</item></root>';
const pagerMarkup = '<root></root>';

const lastChange = (changes: { value: unknown; details: ChangeDetails }[]) => {
  const change = changes.at(-1);
  return change
    ? `${JSON.stringify(change.value)} · ${change.details.reason} · ${change.details.source}`
    : 'none';
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Press Run the test: it mounts a toggle group under the page, presses Tab, ArrowRight and Space, clicks Bold, runs checkPattern and unmounts. Each line shows the state and the last change's reason and source. */
export const MountTest: StoryFn<typeof meta> = () => {
  const [lines, setLines] = useState<string[]>([]);

  const handleRun = async () => {
    const view = mount(toggleGroup, { multiple: true }, markup);
    const log: string[] = [];
    try {
      await view.keys('Tab', 'ArrowRight', 'Space');
      log.push(
        `keys: value ${JSON.stringify(view.state.value)}, change ${lastChange(view.changes)}`,
      );
      await view.click('item:b');
      log.push(
        `click: value ${JSON.stringify(view.state.value)}, change ${lastChange(view.changes)}`,
      );
      const problems = await patternProblems(view.container, 'toggle-group');
      log.push(`checkPattern: ${problems.length ? problems.join('; ') : 'no problems'}`);
    } catch (error) {
      log.push(`failed: ${errorText(error)}`);
    } finally {
      view.unmount();
    }
    setLines(log);
  };

  return (
    <div data-testid='testing-mount' className={column}>
      <button type='button' className={button} onClick={handleRun}>
        Run the test
      </button>
      <output data-testid='testing-mount-result' className={report}>
        {lines.length ? lines.join('\n') : 'Not run yet.'}
      </output>
    </div>
  );
};

/** Press Run checkServer: it returns the pager's HTML. Check Read the clock in attrs and run it again: the label now reads the time, and the check reports it. */
export const CheckServer: StoryFn<typeof meta> = () => {
  const [broken, setBroken] = useState(false);
  const [result, setResult] = useState('Not run yet.');

  const handleBrokenChange = (event: ChangeEvent<HTMLInputElement>) => {
    setBroken(event.target.checked);
    setResult('Not run yet.');
  };
  const handleRun = () => {
    try {
      setResult(checkServer(broken ? timedPager : pager, {}, pagerMarkup));
    } catch (error) {
      setResult(errorText(error));
    }
  };

  return (
    <div data-testid='testing-check-server' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleRun}>
          Run checkServer
        </button>
        <label className={note}>
          <input type='checkbox' checked={broken} onChange={handleBrokenChange} />
          Read the clock in attrs
        </label>
      </div>
      <output data-testid='testing-check-server-result' className={report}>
        {result}
      </output>
    </div>
  );
};

/** Focus the pager and press ArrowRight: the page goes up. Check Right to left: now ArrowLeft goes up. Press Run checkDirection: no problems. Check Ignore the direction and run it again: the check reports the arrows that don't swap. */
export const CheckDirection: StoryFn<typeof meta> = () => {
  const [page, setPage] = useState(1);
  const [rtl, setRtl] = useState(false);
  const [broken, setBroken] = useState(false);
  const [result, setResult] = useState('Not run yet.');

  const handlePageChange = (next: number) => setPage(next);
  const handleRtlChange = (event: ChangeEvent<HTMLInputElement>) => setRtl(event.target.checked);
  const handleBrokenChange = (event: ChangeEvent<HTMLInputElement>) => {
    setBroken(event.target.checked);
    setResult('Not run yet.');
  };
  const handleRun = async () => {
    try {
      await checkDirection(broken ? fixedPager : pager, {}, pagerMarkup);
      setResult('No problems.');
    } catch (error) {
      setResult(errorText(error));
    }
  };

  return (
    <div data-testid='testing-check-direction' className={column}>
      <div dir={rtl ? 'rtl' : 'ltr'}>
        <Pager.Root
          page={page}
          onPageChange={handlePageChange}
          className={pagerBox}
          data-testid='testing-check-direction-pager'
        >
          Page {page} of {LAST_PAGE}
        </Pager.Root>
      </div>
      <div className={row}>
        <button type='button' className={button} onClick={handleRun}>
          Run checkDirection
        </button>
        <label className={note}>
          <input type='checkbox' checked={rtl} onChange={handleRtlChange} />
          Right to left
        </label>
        <label className={note}>
          <input type='checkbox' checked={broken} onChange={handleBrokenChange} />
          Ignore the direction
        </label>
      </div>
      <output data-testid='testing-check-direction-result' className={report}>
        {result}
      </output>
    </div>
  );
};
