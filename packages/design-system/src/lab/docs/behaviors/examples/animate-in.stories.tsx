import { useState } from 'react';

import {
  animateIn,
  animateOut,
  type ChangeDetails,
  createChange,
  definePrimitive,
  slotProps,
  whenExitEnds,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn } from '../../../../recipes';

// The primitives of the "animateIn" page, as the page writes them.

// 1. A stack of notices: each one enters with `animateIn` and leaves with `animateOut`.

interface NoticesOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

interface NoticesState {
  /** The notices on the page, by key. */
  value: string[];
  /** The ones playing their exit. */
  leaving: string[];
}

const notices = definePrimitive({
  name: 'notices',
  state: (options: NoticesOptions): NoticesState => ({
    value: options.value ?? options.defaultValue ?? [],
    leaving: [],
  }),
  options: { value: 'list' },
  api: ctx => {
    const change = createChange(ctx);
    let count = ctx.store.get().value.length;
    return {
      add(event?: Event) {
        count += 1;
        change('value', [...ctx.store.get().value, `Report ${count} exported`], {
          reason: 'add-press',
          event,
        });
      },
      // Dismissing only marks the notice as leaving. The notice's bind plays the exit.
      dismiss(key: string) {
        const { leaving } = ctx.store.get();
        if (!leaving.includes(key)) ctx.store.set({ leaving: [...leaving, key] });
      },
      // Once the exit has played, the notice leaves the value, which takes it off the page.
      remove(key: string) {
        const { value, leaving } = ctx.store.get();
        ctx.store.set({ leaving: leaving.filter(k => k !== key) });
        change(
          'value',
          value.filter(k => k !== key),
          { reason: 'exit-end' },
        );
      },
    };
  },
  slots: {
    root: {},
    add: {
      role: 'button',
      focus: 'native',
      attrs: (_state, view) => ({ type: 'button', id: view.id('add') }),
      press: (ctx, event) => ctx.api.add(event),
    },
    notice: {
      role: 'status',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => {
        const key = String(ctx.key);
        let stop = animateIn(el);
        const unsubscribe = ctx.store.subscribe(() => {
          if (!ctx.store.get().leaving.includes(key) || el.hasAttribute('data-ending-style')) {
            return;
          }
          // A leaving notice turns inert: focus inside it would drop to the page.
          if (el.contains(document.activeElement)) {
            document.getElementById(ctx.id('add'))?.focus();
          }
          stop();
          stop = animateOut(el, () => ctx.api.remove(key));
        });
        return () => {
          unsubscribe();
          stop();
        };
      },
    },
    dismiss: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.dismiss(String(ctx.key)),
    },
  },
});

const Notices = createParts(notices, {
  root: 'div',
  add: 'button',
  notice: 'div',
  dismiss: 'button',
});

// 2. A panel that stays mounted while a CSS keyframe animation plays its exit (`whenExitEnds`).

interface FiltersState {
  open: boolean;
  /** On the page: while open, and after a close until the exit animation ends. */
  mounted: boolean;
}

/** Each closing panel's pending exit: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

const filters = definePrimitive({
  name: 'filters',
  state: (): FiltersState => ({ open: false, mounted: false }),
  api: ctx => ({
    toggle: () => ctx.store.set({ open: !ctx.store.get().open, mounted: true }),
  }),
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': state.mounted ? view.id('content') : undefined,
      }),
      press: ctx => ctx.api.toggle(),
    },
    content: {
      present: state => state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        'data-state': state.open ? 'open' : 'closed',
      }),
      // After each render: once the panel shows `data-state="closed"`, wait for its exit.
      update: (el, ctx) => {
        if (el.getAttribute('data-state') !== 'closed') return stopExit(el);
        if (exits.has(el)) return;
        let ended = false;
        const cancel = whenExitEnds(el, () => {
          ended = true;
          exits.delete(el);
          ctx.store.set({ mounted: false });
        });
        if (!ended) exits.set(el, cancel);
      },
      bind: el => () => stopExit(el),
    },
  },
});

const Filters = createParts(filters, { root: 'div', trigger: 'button', content: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Motion/animateIn',
  component: Notices.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Notices.Root>;

export default meta;

const stack = 'flex w-[360px] max-w-full flex-col items-start gap-8';
const button = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const dismissButton = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
// A DS Card that fades and rises in from `data-starting-style`, and fades out to `data-ending-style`.
const notice = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'h-auto w-full min-w-0 flex-row items-center justify-between gap-12 py-8 ps-16 pe-8',
  'text-text-primary',
  'transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none',
  'data-[starting-style]:translate-y-8 data-[starting-style]:opacity-0',
  'data-[ending-style]:opacity-0',
);
// The DS popover's keyframes: `animate-in` on open, `animate-out` once `data-state` is closed.
const panel = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-auto w-full min-w-0 px-16 text-text-secondary',
  'animate-in duration-200 fade-in-0 slide-in-from-top-2',
  'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
  'data-[state=closed]:slide-out-to-top-2',
  'motion-reduce:animate-none',
);

/** Press Add notice: a notice fades and rises in. Press its Dismiss: it fades out, then leaves the page. Dismiss from the keyboard, and focus goes back to Add notice. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(['Report 1 exported']);
  return (
    <Notices.Root value={value} onValueChange={setValue} className={stack} data-testid='notices'>
      <Notices.Add className={button}>Add notice</Notices.Add>
      {value.map(key => (
        <Notices.Notice key={key} value={key} className={notice}>
          {key}
          <Notices.Dismiss value={key} className={dismissButton} aria-label={`Dismiss ${key}`}>
            Dismiss
          </Notices.Dismiss>
        </Notices.Notice>
      ))}
    </Notices.Root>
  );
};

/** Press Filters: the panel fades and slides down. Press Filters again: it plays its exit keyframes, and only then leaves the page. Press Filters during the exit: the panel stays. */
export const Keyframes: StoryFn<typeof meta> = () => (
  <Filters.Root className={stack} data-testid='filters'>
    <Filters.Trigger className={button}>Filters</Filters.Trigger>
    <Filters.Content className={panel}>Severity, status and source filters.</Filters.Content>
  </Filters.Root>
);
