// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it, rs } from '@rstest/core';

import { trustedEvent } from '../testing/input';
import { commitFrom, createCommit, dispatch, notify } from './dispatch';
import { currentCause } from './source';
import { createStore } from './store';
import type { PrimitiveContext } from './types';

interface Options {
  onValueCommit?: (value: number, details: object) => void;
}

const context = (options: Options): PrimitiveContext<Options, { value: number }> => ({
  id: 'p1',
  name: 'test',
  store: createStore({ value: 0 }),
  options: () => options,
  controlled: ['value'],
  onConnect: () => undefined,
  onOptions: () => () => undefined,
  onChange: () => () => undefined,
  parts: () => [],
});

const mouse = () =>
  trustedEvent(
    new PointerEvent('pointerup', { pointerType: 'mouse', width: 1, height: 1, pressure: 0.5 }),
  );

describe('createCommit', () => {
  it("createCommit fires on<Key>Commit with the reason, the event, the source and what else it's given", () => {
    let cause: string | undefined;
    const onValueCommit = rs.fn((_value: number, _details: object) => {
      cause = currentCause();
    });
    const commit = createCommit(context({ onValueCommit }));
    const event = mouse();
    commit('value', 5, { reason: 'drag', event, thumb: 0 });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(5, {
      reason: 'drag',
      event,
      thumb: 0,
      source: 'mouse',
    });
    expect(onValueCommit.mock.lastCall?.[1]).not.toHaveProperty('cancel');
    expect(cause).toBe('mouse');
  });

  it('commitFrom fires on<Key>Commit with the given source', () => {
    let cause: string | undefined;
    const onValueCommit = rs.fn((_value: number, _details: object) => {
      cause = currentCause();
    });
    const commit = commitFrom(
      { id: 'p1', name: 'test', options: () => ({ onValueCommit }) },
      () => 'agent',
    );
    commit('value', 5, { reason: 'imperative', event: mouse(), thumb: 0 });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.lastCall?.[1]).toMatchObject({
      reason: 'imperative',
      thumb: 0,
      source: 'agent',
    });
    expect(cause).toBe('agent');
  });
});

describe('dispatch', () => {
  it('returns true when the callback cancels', () => {
    const onAction = rs.fn((_value: string, details: { cancel(): void }) => details.cancel());
    expect(
      dispatch({ options: () => ({ onAction }) }, 'onAction', 'share', { reason: 'item-press' }),
    ).toBe(true);
    expect(onAction.mock.lastCall?.[1]).toMatchObject({
      reason: 'item-press',
      source: 'programmatic',
    });
  });

  it('returns false when nothing cancels, and keeps a given source', () => {
    const onAction = rs.fn();
    const canceled = dispatch({ options: () => ({ onAction }) }, 'onAction', 'share', {
      reason: 'item-press',
      source: 'agent',
    });
    expect(canceled).toBe(false);
    expect(onAction.mock.lastCall?.[1]).toMatchObject({ source: 'agent', canceled: false });
  });
});

describe('notify', () => {
  it('passes what it is given with the source, and nothing cancelable', () => {
    const onValueInvalid = rs.fn();
    const event = trustedEvent(new KeyboardEvent('keydown', { key: 'a' }));
    notify({ options: () => ({ onValueInvalid }) }, 'onValueInvalid', 'a', { index: 2, event });
    expect(onValueInvalid).toHaveBeenCalledWith('a', { index: 2, event, source: 'keyboard' });
  });

  it('does nothing without a callback', () => {
    expect(() => notify({ options: () => ({}) }, 'onMissing', 1, { reason: 'drag' })).not.toThrow();
  });
});
