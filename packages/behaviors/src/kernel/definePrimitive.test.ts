import { describe, expect, it } from '@rstest/core';
import { definePrimitive, readState } from './definePrimitive';
import type { PrimitiveContext } from './types';

interface Options {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
}
interface State {
  value: string;
  disabled: boolean;
}

const cleanups: string[] = [];

const toggle = definePrimitive({
  name: 'toggle',
  state: (options: Options): State => ({ value: options.defaultValue ?? 'off', disabled: false }),
  sync: (options: Options) => ({
    disabled: options.disabled ?? false,
    ...(options.value === undefined ? {} : { value: options.value }),
  }),
  // Annotating `ctx` lets TS infer the api type into slot handlers (`ctx.api` below).
  api: (ctx: PrimitiveContext<Options, State>) => {
    ctx.onDestroy(() => cleanups.push(`destroy ${ctx.id}`));
    return { value: () => ctx.store.get().value };
  },
  slots: {
    // `on` with a concrete api must still fit `readState`'s `Primitive<O, S, unknown, unknown>` (typecheck).
    root: {
      role: 'button',
      focus: 'native',
      on: { keydown: (_event, ctx) => ctx.api.value() },
    },
  },
});

describe('definePrimitive', () => {
  it('initial state is state(options) merged with sync(options)', () => {
    const instance = toggle.create({ defaultValue: 'on', disabled: true }, 't1');
    expect(toggle.name).toBe('toggle');
    expect(instance.id).toBe('t1');
    expect(instance.store.get()).toEqual({ value: 'on', disabled: true });
    expect(instance.api.value()).toBe('on');

    const controlled = toggle.create({ value: 'x', defaultValue: 'on' }, 't2');
    expect(controlled.store.get().value).toBe('x');
  });

  it('setOptions re-applies sync and notifies subscribers once', () => {
    const instance = toggle.create({}, 't3');
    let calls = 0;
    instance.store.subscribe(() => {
      calls += 1;
    });

    instance.setOptions({ value: 'x', disabled: true });
    expect(calls).toBe(1);
    expect(instance.store.get()).toEqual({ value: 'x', disabled: true });

    instance.setOptions({ value: 'x', disabled: true });
    expect(calls).toBe(1);
  });

  it('destroy runs onDestroy cleanups', () => {
    cleanups.length = 0;
    const instance = toggle.create({}, 't4');
    instance.destroy();
    expect(cleanups).toEqual(['destroy t4']);
  });

  it('readState overlays sync(options) on the stored state', () => {
    const instance = toggle.create({}, 't5');
    const stored = instance.store.get();
    expect(readState(toggle, stored, { value: 'x' })).toEqual({ value: 'x', disabled: false });
    expect(instance.store.get()).toBe(stored);
  });
});
