import { readFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import type { TourOpenChange, TourStepChange } from '../../index';
import { type TourOptions, type TourStepConfig, tour } from './tourPrimitive';

type Instance = ReturnType<typeof tour.create>;
let instances: Instance[] = [];

// DS uses the name TourStepDetails for the step config, so the kernel never exports one.
it('the package exports no TourStepDetails', () => {
  const index = readFileSync(path.resolve(import.meta.dirname, '../../index.ts'), 'utf8');
  expect(index).not.toMatch(/\bTourStepDetails\b/);
});

function make(options: TourOptions) {
  const instance = tour.create(options, 'tour');
  instance.connect();
  instances.push(instance);
  return instance;
}

const el = (id: string) => {
  const node = document.body.appendChild(document.createElement('button'));
  node.id = id;
  node.scrollIntoView = rs.fn();
  return node;
};
const byId = (id: string) => () => document.getElementById(id);
const flush = () => Promise.resolve();

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  for (const instance of instances) instance.disconnect();
  instances = [];
  rs.useRealTimers();
  document.body.replaceChildren();
});

const dialogs: TourStepConfig[] = [
  { id: 'a', type: 'dialog' },
  { id: 'b', type: 'dialog' },
  { id: 'c', type: 'dialog' },
];

function recorder(steps: readonly TourStepConfig[] = dialogs, extra: Partial<TourOptions> = {}) {
  const open: [boolean, TourOpenChange][] = [];
  const step: [string | null, TourStepChange][] = [];
  const t = make({
    steps,
    onOpenChange: (value, details) => open.push([value, details]),
    onStepChange: (value, details) => step.push([value, details]),
    ...extra,
  });
  return { t, open, step, state: () => t.store.get() };
}

describe('tour machine: start and status', () => {
  it('start opens at the first step with status started and one step change', () => {
    const { t, open, step, state } = recorder();
    t.api.start();
    expect(open).toHaveLength(1);
    expect(open[0]?.[0]).toBe(true);
    expect(open[0]?.[1]).toMatchObject({ reason: 'imperative', status: 'started', step: 'a' });
    expect(step.map(([v, d]) => [v, d.reason, d.index, d.total])).toEqual([
      ['a', 'imperative', 0, 3],
    ]);
    expect(state()).toMatchObject({ open: true, mounted: true, step: 'a', phase: 'active' });
  });

  it('start(id) and defaultStep pick the first step; a reopen restarts without a null step change', () => {
    const { t, step, state } = recorder(dialogs, { defaultStep: 'b' });
    t.api.start();
    expect(state().step).toBe('b');
    t.api.next();
    t.api.dismiss('close-press');
    t.api.start('a');
    expect(state().step).toBe('a');
    t.api.dismiss('close-press');
    t.api.start('a');
    expect(step.map(([v]) => v)).toEqual(['b', 'c', 'a', 'a']);
    expect(step.every(([v]) => v !== null)).toBe(true);
  });

  it('next and previous move over dialog, tooltip and wait steps', () => {
    el('t');
    const steps: TourStepConfig[] = [
      { id: 'a', type: 'dialog' },
      { id: 'b', target: byId('t') },
      { id: 'w', type: 'wait' },
      { id: 'd', type: 'dialog' },
    ];
    const { t, state } = recorder(steps);
    t.api.start();
    t.api.next();
    expect(state()).toMatchObject({ step: 'b', phase: 'scrolling' });
    expect(t.api.current()).toMatchObject({ id: 'b', type: 'tooltip', backdrop: true });
    rs.advanceTimersByTime(100);
    expect(state().phase).toBe('active');
    t.api.next();
    expect(state()).toMatchObject({ step: 'w', phase: 'waiting' });
    t.api.next();
    expect(state()).toMatchObject({ step: 'd', phase: 'active' });
    expect(t.api.current()).toMatchObject({ type: 'dialog', backdrop: true });
    t.api.previous();
    t.api.previous();
    expect(state().step).toBe('b');
  });

  it('previous on the first step does nothing', () => {
    const { t, step, state } = recorder();
    t.api.start();
    t.api.previous();
    expect(state().step).toBe('a');
    expect(step).toHaveLength(1);
  });

  it('O1: next() on the last step completes instead of wrapping', () => {
    const { t, open, state } = recorder();
    t.api.start('c');
    t.api.next();
    expect(state()).toMatchObject({ open: false, step: 'c', phase: 'idle' });
    expect(open.map(([v, d]) => [v, d.status, d.reason])).toEqual([
      [true, 'started', 'imperative'],
      [false, 'completed', 'imperative'],
    ]);
  });

  it('O2: one status per close; only a dismiss action on the last step completes', () => {
    const { t, open } = recorder();
    const last = () => {
      t.api.start('c');
    };
    last();
    t.api.dismiss('escape-key');
    last();
    t.api.dismiss('close-press');
    last();
    t.api.dismiss('outside-press');
    last();
    t.api.dismiss('imperative');
    last();
    t.api.dismiss('action');
    t.api.start('a');
    t.api.dismiss('action');
    const closes = open.filter(([v]) => !v).map(([, d]) => [d.reason, d.status]);
    expect(closes).toEqual([
      ['escape-key', 'dismissed'],
      ['close-press', 'dismissed'],
      ['outside-press', 'dismissed'],
      ['imperative', 'dismissed'],
      ['action', 'completed'],
      ['action', 'dismissed'],
    ]);
  });

  it('O3: skip closes with status skipped', () => {
    const { t, open } = recorder();
    t.api.start();
    t.api.skip();
    expect(open.at(-1)?.[1]).toMatchObject({
      reason: 'action',
      status: 'skipped',
      step: 'a',
    });
  });

  it('throws on duplicate ids and on a step with neither target nor type', () => {
    expect(() =>
      make({
        steps: [
          { id: 'a', type: 'dialog' },
          { id: 'a', type: 'dialog' },
        ],
      }).api.start(),
    ).toThrow(/Duplicate step id: a/);
    expect(() => make({ steps: [{ id: 'x' }] }).api.start()).toThrow(/no target or type/);
  });
});

describe('tour machine: targets', () => {
  it('resolves a missing target through a mutation, then scrolls for 100 ms', async () => {
    const steps: TourStepConfig[] = [{ id: 'a', target: byId('late') }];
    const { t, state } = recorder(steps);
    t.api.start();
    expect(state()).toMatchObject({ open: true, step: 'a', phase: 'resolving' });
    const node = el('late');
    await flush();
    expect(state().phase).toBe('scrolling');
    expect(node.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'instant',
      block: 'nearest',
      inline: 'nearest',
    });
    expect(node.hasAttribute('data-tour-highlighted')).toBe(true);
    rs.advanceTimersByTime(99);
    expect(state().phase).toBe('scrolling');
    rs.advanceTimersByTime(1);
    expect(state().phase).toBe('active');
    rs.advanceTimersByTime(5000);
    expect(state().open).toBe(true);
  });

  it('closes with anchor-hidden / not-found after 3000 ms', () => {
    const { t, open, state } = recorder([{ id: 'a', target: byId('never') }]);
    t.api.start();
    rs.advanceTimersByTime(2999);
    expect(state().open).toBe(true);
    rs.advanceTimersByTime(1);
    expect(state()).toMatchObject({ open: false, phase: 'idle' });
    expect(open.at(-1)?.[1]).toMatchObject({ reason: 'anchor-hidden', status: 'not-found' });
  });

  it('anchor-hidden ignores cancel(): the tour closes anyway', () => {
    const { t, state } = recorder([{ id: 'a', target: byId('never') }], {
      onOpenChange: (_open, details) => {
        if (details.reason === 'anchor-hidden') details.cancel();
      },
    });
    t.api.start();
    rs.advanceTimersByTime(3000);
    expect(state()).toMatchObject({ open: false, phase: 'idle' });
  });

  it('a controlled tour stopped by anchor-hidden stays stopped until the parent closes it', () => {
    const onOpenChange = rs.fn();
    const steps: TourStepConfig[] = [{ id: 'a', target: byId('never') }];
    const t = make({ steps, open: true, onOpenChange });
    expect(t.store.get().phase).toBe('resolving');
    rs.advanceTimersByTime(3000);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'anchor-hidden', status: 'not-found' }),
    );
    expect(t.store.get()).toMatchObject({ open: true, phase: 'idle' });
    rs.advanceTimersByTime(10000);
    expect(t.store.get().phase).toBe('idle');
    t.setOptions({ steps, open: false, onOpenChange });
    t.setOptions({ steps, open: true, onOpenChange });
    expect(t.store.get().phase).toBe('resolving');
  });

  it('sets data-tour-highlighted on the active target and removes it on step change and close', () => {
    const one = el('one');
    const two = el('two');
    const { t } = recorder([
      { id: 'a', target: byId('one') },
      { id: 'b', target: byId('two') },
    ]);
    t.api.start();
    expect(one.hasAttribute('data-tour-highlighted')).toBe(true);
    t.api.next();
    expect(one.hasAttribute('data-tour-highlighted')).toBe(false);
    expect(two.getAttribute('data-tour-highlighted')).toBe('');
    t.api.dismiss('escape-key');
    expect(two.hasAttribute('data-tour-highlighted')).toBe(false);
  });
});

describe('tour machine: effects', () => {
  it('a tour open at mount runs the first step effect and shows it only on show()', () => {
    let show = (): void => undefined;
    const effect = rs.fn((args: { show(): void }) => {
      show = args.show;
    });
    const steps: TourStepConfig[] = [{ id: 'a', type: 'dialog', effect }, ...dialogs.slice(1)];
    const { open, step, state } = recorder(steps, { defaultOpen: true });
    expect(effect).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ open: true, step: null });
    show();
    expect(state()).toMatchObject({ step: 'a', phase: 'active' });
    expect(step.map(([value, details]) => [value, details.reason])).toEqual([['a', 'imperative']]);
    expect(open).toHaveLength(0);
  });

  it('a tour open at mount without an effect still fires no callbacks', () => {
    const { open, step, state } = recorder(dialogs, { defaultOpen: true });
    expect(state()).toMatchObject({ step: 'a', phase: 'active' });
    expect([open, step]).toEqual([[], []]);
  });

  it('keeps the previous step until show(); the cleanup runs on leaving', () => {
    const cleanup = rs.fn();
    let show: () => void = () => undefined;
    const steps: TourStepConfig[] = [
      { id: 'a', type: 'dialog' },
      {
        id: 'b',
        type: 'dialog',
        effect: args => {
          show = args.show;
          return cleanup;
        },
      },
      { id: 'c', type: 'dialog' },
    ];
    const { t, step, state } = recorder(steps);
    t.api.start();
    t.api.next('next-press');
    expect(state().step).toBe('a');
    show();
    expect(state().step).toBe('b');
    expect(step.at(-1)?.[1].reason).toBe('next-press');
    expect(cleanup).not.toHaveBeenCalled();
    t.api.next();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('a wait step gets show() itself', () => {
    const effect = rs.fn();
    const { t, state } = recorder([
      { id: 'a', type: 'dialog' },
      { id: 'w', type: 'wait', effect },
    ]);
    t.api.start();
    t.api.next();
    expect(effect).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ step: 'w', phase: 'waiting' });
  });

  it('a throwing effect logs and stops the transition', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const { t, state } = recorder([
      { id: 'a', type: 'dialog' },
      {
        id: 'b',
        type: 'dialog',
        effect: () => {
          throw new Error('boom');
        },
      },
    ]);
    t.api.start();
    t.api.next();
    expect(state().step).toBe('a');
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it('a cleanup returned after the effect already left its step runs at once', () => {
    const viaNext = rs.fn();
    const viaDismiss = rs.fn();
    const { t, state } = recorder([
      { id: 'a', type: 'dialog' },
      {
        id: 'w',
        type: 'wait',
        effect: ({ next }) => {
          next();
          return viaNext;
        },
      },
      {
        id: 'c',
        type: 'dialog',
        effect: ({ dismiss }) => {
          dismiss();
          return viaDismiss;
        },
      },
    ]);
    t.api.start();
    t.api.next();
    expect(viaNext).toHaveBeenCalledTimes(1);
    expect(viaDismiss).toHaveBeenCalledTimes(1);
    expect(state().open).toBe(false);
  });

  it('a cleanup returned after a canceled synchronous show() runs at once', () => {
    const cleanup = rs.fn();
    const { t, state } = recorder(
      [
        { id: 'a', type: 'dialog' },
        {
          id: 'b',
          type: 'dialog',
          effect: ({ show }) => {
            show();
            return cleanup;
          },
        },
      ],
      {
        onStepChange: (value, details) => {
          if (value === 'b') details.cancel();
        },
      },
    );
    t.api.start();
    t.api.next();
    expect(state().step).toBe('a');
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('effect next / goto / dismiss are imperative', () => {
    let args: Parameters<NonNullable<TourStepConfig['effect']>>[0] | undefined;
    const capture: TourStepConfig['effect'] = a => {
      args = a;
      a.show();
    };
    const { t, step, open } = recorder([
      { id: 'a', type: 'dialog', effect: capture },
      { id: 'b', type: 'dialog', effect: capture },
      { id: 'c', type: 'dialog', effect: capture },
    ]);
    t.api.start();
    args?.next();
    expect(step.at(-1)).toMatchObject(['b', { reason: 'imperative' }]);
    args?.goto('a');
    expect(step.at(-1)).toMatchObject(['a', { reason: 'imperative' }]);
    args?.dismiss();
    expect(open.at(-1)).toMatchObject([false, { reason: 'imperative', status: 'dismissed' }]);
  });
});

describe('tour machine: control and cancel', () => {
  it('a controlled step stays until the parent changes it', () => {
    const onStepChange = rs.fn();
    const t = make({ steps: dialogs, open: true, step: 'a', onStepChange });
    expect(t.store.get()).toMatchObject({ open: true, step: 'a', phase: 'active' });
    t.api.next();
    expect(onStepChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(t.store.get().step).toBe('a');
    t.setOptions({ steps: dialogs, open: true, step: 'b', onStepChange });
    expect(t.store.get().step).toBe('b');
  });

  it('a controlled open stays until the parent changes it', () => {
    const onOpenChange = rs.fn();
    const t = make({ steps: dialogs, open: true, onOpenChange });
    t.api.dismiss('escape-key');
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ status: 'dismissed' }),
    );
    expect(t.store.get().open).toBe(true);
    t.setOptions({ steps: dialogs, open: false, onOpenChange });
    expect(t.store.get()).toMatchObject({ open: false, phase: 'idle' });
  });

  it('details.cancel() on a step change keeps the step (uncontrolled)', () => {
    const { t, state } = recorder(dialogs, {
      onStepChange: (value, details) => {
        if (value === 'b') details.cancel();
      },
    });
    t.api.start();
    t.api.next();
    expect(state().step).toBe('a');
  });

  it('details.cancel() on a close keeps the tour open (uncontrolled)', () => {
    const { t, state } = recorder(dialogs, {
      onOpenChange: (value, details) => {
        if (!value) details.cancel();
      },
    });
    t.api.start();
    t.api.dismiss('escape-key');
    t.api.next();
    t.api.next();
    t.api.next();
    expect(state()).toMatchObject({ open: true, step: 'c', phase: 'active' });
  });
});

describe('tour machine: the reason table (R159)', () => {
  it.each([
    ['next-press', 'next-press'],
    ['list-navigation', 'list-navigation'],
    ['action', 'action'],
  ] as const)('next(%s) sends a %s step change', (reason, expected) => {
    const { t, step } = recorder();
    t.api.start();
    t.api.next(reason);
    expect(step.at(-1)).toMatchObject(['b', { reason: expected }]);
  });

  it.each([['previous-press'], ['list-navigation'], ['action']] as const)(
    'previous(%s) keeps its reason',
    reason => {
      const { t, step } = recorder();
      t.api.start('b');
      t.api.previous(reason);
      expect(step.at(-1)).toMatchObject(['a', { reason }]);
    },
  );

  it('goto from an action is action; api calls with no reason are imperative', () => {
    const { t, step } = recorder();
    t.api.start();
    t.api.goto('c', 'action');
    expect(step.at(-1)).toMatchObject(['c', { reason: 'action' }]);
    t.api.goto('a');
    t.api.next();
    t.api.previous();
    expect(step.slice(-3).map(([, d]) => d.reason)).toEqual([
      'imperative',
      'imperative',
      'imperative',
    ]);
  });

  it('the last-step Next closes with action, status completed', () => {
    const { t, open } = recorder();
    t.api.start('c');
    t.api.next('next-press');
    expect(open.at(-1)).toMatchObject([false, { reason: 'action', status: 'completed' }]);
  });

  it('an action dismiss / skip close with action', () => {
    const { t, open } = recorder();
    t.api.start();
    t.api.dismiss('action');
    t.api.start();
    t.api.skip();
    expect(open.filter(([v]) => !v).map(([, d]) => [d.reason, d.status])).toEqual([
      ['action', 'dismissed'],
      ['action', 'skipped'],
    ]);
  });
});

describe('tour machine: progress (O7)', () => {
  it('counts only non-wait steps', () => {
    const { t } = recorder([
      { id: 'a', type: 'dialog' },
      { id: 'w', type: 'wait' },
      { id: 'b', type: 'dialog' },
    ]);
    expect(t.api.effectiveTotal()).toBe(2);
    t.api.start();
    expect(t.api.progressText()).toBe('1 of 2');
    expect(t.api.index()).toBe(0);
    t.api.goto('b');
    expect(t.api.progressText()).toBe('2 of 2');
    expect(t.api.index()).toBe(2);
  });
});
