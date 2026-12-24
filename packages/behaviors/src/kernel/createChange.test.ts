import { describe, expect, it, rs } from '@rstest/core';

import { createChange } from './createChange';
import { definePrimitive } from './definePrimitive';
import { createStore } from './store';
import type { ChangeDetails, PrimitiveContext } from './types';

interface Options {
  value?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
interface State {
  value: string;
}

function setup(options: Options) {
  const ctx: PrimitiveContext<Options, State> = {
    id: 'p1',
    name: 'test',
    store: createStore<State>({ value: 'a' }),
    options: () => options,
    controlled: ['value'],
    onConnect: () => undefined,
    onOptions: () => () => undefined,
    onChange: () => () => undefined,
    parts: () => [],
  };
  return { ctx, change: createChange(ctx) };
}

describe('createChange', () => {
  it('calls on<Key>Change before writing and writes when uncontrolled', () => {
    const seen: string[] = [];
    const onValueChange = rs.fn((_value: string, _details: ChangeDetails) => {
      seen.push(ctx.store.get().value);
    });
    const { ctx, change } = setup({ onValueChange });

    expect(change('value', 'b', { reason: 'item-press' })).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({
        reason: 'item-press',
        cancel: expect.any(Function),
        canceled: false,
      }),
    );
    expect(seen).toEqual(['a']);
    expect(ctx.store.get().value).toBe('b');
  });

  it('does not write when controlled (option defined)', () => {
    const onValueChange = rs.fn();
    const { ctx, change } = setup({ value: 'a', onValueChange });

    expect(change('value', 'b', { reason: 'item-press' })).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(ctx.store.get().value).toBe('a');
  });

  it('cancel() prevents the write and returns false', () => {
    const { ctx, change } = setup({
      onValueChange: (_value, details) => {
        details.cancel();
        expect(details.canceled).toBe(true);
      },
    });

    expect(change('value', 'b', { reason: 'item-press' })).toBe(false);
    expect(ctx.store.get().value).toBe('a');
  });

  it('same value is a no-op, does not call the callback and returns true (it is in effect)', () => {
    const onValueChange = rs.fn();
    const { ctx, change } = setup({ onValueChange });

    expect(change('value', 'a', { reason: 'item-press' })).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(ctx.store.get().value).toBe('a');
  });

  it('force asks the owner even when the store already holds the value', () => {
    const onValueChange = rs.fn();
    const { change } = setup({ value: 'a', onValueChange });

    expect(change('value', 'a', { reason: 'item-press' }, true)).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('nested change of the same key inside the callback wins', () => {
    const calls: string[] = [];
    const options: Options = {
      onValueChange: value => {
        calls.push(value);
        if (value === 'b') {
          // Asking for the value already in flight is the same change: a no-op, and false
          // because the outer change has not committed it yet.
          expect(change('value', 'b', { reason: 'echo' })).toBe(false);
          change('value', 'c', { reason: 'clamp' });
        }
      },
    };
    const { ctx, change } = setup(options);

    // 'b' is not in effect: the inner change to 'c' won.
    expect(change('value', 'b', { reason: 'item-press' })).toBe(false);
    expect(calls).toEqual(['b', 'c']);
    expect(ctx.store.get().value).toBe('c');
  });

  it('a nested change back to the current value reverts it and the outer change returns false', () => {
    const options: Options = {
      onValueChange: value => {
        if (value === 'b') change('value', 'a', { reason: 'revert' });
      },
    };
    const { ctx, change } = setup(options);

    expect(change('value', 'b', { reason: 'item-press' })).toBe(false);
    expect(ctx.store.get().value).toBe('a');
  });

  it('an option named like a state key is uncontrolled when the primitive does not control it', () => {
    const plain = definePrimitive({
      name: 'plain',
      state: (_options: Options): State => ({ value: 'a' }),
      controlled: [],
      api: ctx => createChange(ctx),
      slots: {},
    });
    const instance = plain.create({ value: 'x' }, 'p2');
    expect(instance.api('value', 'b', { reason: 'item-press' })).toBe(true);
    expect(instance.store.get().value).toBe('b');
  });
});
