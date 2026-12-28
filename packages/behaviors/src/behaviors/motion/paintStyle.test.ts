import { describe, expect, it } from '@rstest/core';

import { createStore } from '../../kernel/store';
import { paintStyle } from './paintStyle';

describe('paintStyle', () => {
  it('trims spaces around names and values', () => {
    const el = document.createElement('div');
    const cleanup = paintStyle(el, () => 'left:4px; top:8px ; width : 2px');
    expect(el.style.left).toBe('4px');
    expect(el.style.top).toBe('8px');
    expect(el.style.width).toBe('2px');
    cleanup();
    expect(el.style.top).toBe('');
  });

  it('paints on each change, drops what the new string leaves out, and clears on cleanup', () => {
    const el = document.createElement('div');
    el.style.color = 'red';
    const store = createStore<{ css: string | undefined }>({ css: 'left:4px;--x:1' });
    const cleanup = paintStyle(el, () => store.get().css, store.subscribe);
    expect(el.style.left).toBe('4px');
    expect(el.style.getPropertyValue('--x')).toBe('1');

    store.set({ css: 'top:8px' });
    expect(el.style.left).toBe('');
    expect(el.style.getPropertyValue('--x')).toBe('');
    expect(el.style.top).toBe('8px');

    store.set({ css: undefined });
    expect(el.style.top).toBe('');

    store.set({ css: 'width:2px' });
    cleanup();
    expect(el.style.width).toBe('');
    // Only what it painted: the element's own style stays.
    expect(el.style.color).toBe('red');
    store.set({ css: 'height:3px' });
    expect(el.style.height).toBe('');
  });

  it('repaints only when the string changes', () => {
    const el = document.createElement('div');
    const store = createStore({ css: 'left:4px', tick: 0 });
    paintStyle(el, () => store.get().css, store.subscribe);
    // Something else wrote over it: a notification with the same string leaves that alone.
    el.style.left = '9px';
    store.set({ tick: 1 });
    expect(el.style.left).toBe('9px');
    store.set({ css: 'left:5px' });
    expect(el.style.left).toBe('5px');
  });
});
