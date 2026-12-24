import { describe, expect, it } from '@rstest/core';

import { createStore } from './store';

describe('createStore', () => {
  it('set notifies subscribers only when a value changes (Object.is)', () => {
    const list = ['a'];
    const store = createStore({ value: 'a', list, n: Number.NaN });
    let calls = 0;
    const unsubscribe = store.subscribe(() => {
      calls += 1;
    });

    store.set({ value: 'a', list, n: Number.NaN });
    expect(calls).toBe(0);

    store.set({ value: 'b', list: ['a'] });
    expect(calls).toBe(1);
    expect(store.get().value).toBe('b');

    unsubscribe();
    store.set({ value: 'c' });
    expect(calls).toBe(1);
    expect(store.get().value).toBe('c');
  });
});
