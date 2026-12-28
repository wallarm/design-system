import { describe, expect, it, rs } from '@rstest/core';

import type { Assignable, Equals, HasKey } from '../testing/typeEquals';
import { definePrimitive, readState, slotProps } from './definePrimitive';

interface Options {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
}

const cleanups: string[] = [];

// `value` is controlled by default (it is in the state); `sync` only derives `disabled`.
const toggle = definePrimitive({
  name: 'toggle',
  state: (options: Options) => ({ value: options.defaultValue ?? 'off', disabled: false }),
  sync: (options: Options) => ({ disabled: options.disabled ?? false }),
  api: ctx => {
    ctx.onConnect(() => {
      cleanups.push(`connect ${ctx.id}`);
      return () => cleanups.push(`disconnect ${ctx.id}`);
    });
    return { value: () => ctx.store.get().value };
  },
  slots: {
    // `ctx.api` is inferred from `api`, and a concrete api still fits `readState`'s
    // `Primitive<O, S, unknown, unknown>` (typecheck).
    root: {
      role: 'button',
      focus: 'native',
      attrs: (_state, view) => ({ 'data-value': view.api.value() }),
      on: { keydown: (_event, ctx) => ctx.api.value() },
    },
  },
});

// Slot keys stay literal.
toggle.config.slots.root satisfies object;
const missingSlot: HasKey<typeof toggle.config.slots, 'missing'> = false;
missingSlot satisfies false;

describe('definePrimitive', () => {
  it('initial state is state(options) merged with sync(options)', () => {
    const instance = toggle.create({ defaultValue: 'on', disabled: true }, 't1');
    expect(toggle.name).toBe('toggle');
    expect(instance.id).toBe('t1');
    expect(instance.store.get()).toEqual({ value: 'on', disabled: true });
    expect(instance.api.value()).toBe('on');
  });

  it('setOptions re-applies sync and notifies subscribers once', () => {
    const instance = toggle.create({}, 't3');
    let calls = 0;
    instance.store.subscribe(() => {
      calls += 1;
    });

    instance.setOptions({ disabled: true });
    expect(calls).toBe(1);
    expect(instance.store.get()).toEqual({ value: 'off', disabled: true });

    instance.setOptions({ disabled: true });
    expect(calls).toBe(1);
  });

  it('connect runs onConnect setups once, disconnect their cleanups, and it can reconnect', () => {
    cleanups.length = 0;
    const instance = toggle.create({}, 't4');
    expect(cleanups).toEqual([]);
    instance.connect();
    instance.connect();
    instance.disconnect();
    instance.disconnect();
    instance.connect();
    expect(cleanups).toEqual(['connect t4', 'disconnect t4', 'connect t4']);
  });

  it('uncontrolled stays uncontrolled when value is undefined in options', () => {
    const instance = toggle.create({ defaultValue: 'on' }, 't5');
    instance.store.set({ value: 'picked' });
    instance.setOptions({ value: undefined, defaultValue: 'on' });
    expect(instance.store.get().value).toBe('picked');
    expect(readState(toggle, instance.store.get(), { value: undefined }).value).toBe('picked');
  });

  it('controlled value overlays the state and setOptions updates it', () => {
    const instance = toggle.create({ value: 'x', defaultValue: 'on' }, 't6');
    expect(instance.store.get().value).toBe('x');

    const stored = instance.store.get();
    expect(readState(toggle, stored, { value: 'y' })).toEqual({ value: 'y', disabled: false });
    expect(instance.store.get()).toBe(stored);

    instance.setOptions({ value: 'y' });
    expect(instance.store.get().value).toBe('y');
  });

  it('controlled going to undefined keeps the last value and warns once in development', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const instance = toggle.create({ value: 'x' }, 't8');
    instance.setOptions({ value: 'y' });
    instance.setOptions({ value: undefined });
    instance.setOptions({ value: 'z' });
    instance.setOptions({ value: undefined });
    expect(instance.store.get().value).toBe('z');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/toggle.*`value`.*controlled to uncontrolled/);
    warn.mockRestore();
  });

  it('a sync-only derived field still works', () => {
    const instance = toggle.create({}, 't7');
    expect(readState(toggle, instance.store.get(), { disabled: true }).disabled).toBe(true);
  });

  it('an explicit controlled list replaces the default', () => {
    const plain = definePrimitive({
      name: 'plain',
      state: (_options: Options) => ({ value: 'off' }),
      controlled: [],
      api: () => null,
      slots: {},
    });
    expect(plain.create({ value: 'x' }, 'p1').store.get().value).toBe('off');
  });

  it('slotProps lists every declared key and types view.props', () => {
    const typed = definePrimitive({
      name: 'typed',
      state: (_options: Options) => ({}),
      api: () => null,
      slots: {
        item: {
          props: slotProps<{ value: string; disabled?: boolean }>({ value: true, disabled: true }),
          attrs: (_state, view) => {
            const disabled: boolean | undefined = view.props.disabled;
            // A declared input keeps its type.
            const value = view.props.value;
            const keepsType: Equals<typeof value, string> = true;
            keepsType satisfies true;
            return { 'data-value': value, 'data-disabled': disabled };
          },
        },
      },
    });
    expect(typed.config.slots.item.props).toEqual(['value', 'disabled']);
    // The record must list every input, so the runtime list matches the type.
    const partial: Assignable<
      { value: true },
      Parameters<typeof slotProps<{ value: string; disabled?: boolean }>>[0]
    > = false;
    expect(partial).toBe(false);
  });
});

describe('onConnect', () => {
  it('a setup registered while connected runs at once, and its cleanup on disconnect', () => {
    const log: string[] = [];
    let later: (() => void) | undefined;
    const lazy = definePrimitive({
      name: 'lazy',
      state: (_options: Record<never, never>) => ({}),
      api: ctx => {
        later = () =>
          ctx.onConnect(() => {
            log.push('setup');
            return () => log.push('cleanup');
          });
        return null;
      },
      slots: {},
    });
    const instance = lazy.create({}, 'l');
    instance.connect();
    later?.();
    expect(log).toEqual(['setup']);
    instance.disconnect();
    expect(log).toEqual(['setup', 'cleanup']);
    instance.connect();
    expect(log).toEqual(['setup', 'cleanup', 'setup']);
  });
});

describe('onOptions', () => {
  it('calls a listener after each setOptions until it unsubscribes', () => {
    const seen: string[] = [];
    let stop: (() => void) | undefined;
    const watched = definePrimitive({
      name: 'watched',
      state: (_options: { label: string }) => ({}),
      api: ctx => {
        stop = ctx.onOptions(() => seen.push(ctx.options().label));
        return null;
      },
      slots: {},
    });
    const instance = watched.create({ label: 'a' }, 'w');
    instance.setOptions({ label: 'b' });
    instance.setOptions({ label: 'b' });
    stop?.();
    instance.setOptions({ label: 'c' });
    expect(seen).toEqual(['b', 'b']);
  });
});
