// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The pieces every drag shares: Escape and the window's blur in `bindDrag`, `settleDraft` and `keepFocus`
// (UI SDK's packages/core/test/drag-helpers.test.ts; imports and the jsdom pointer adapted).
import { afterEach, describe, expect, test, rs as vi } from '@rstest/core';
import { settleDraft } from '../../kernel/draft';
import { createStore } from '../../kernel/store';
import { keepFocus } from '../focus-and-keys/keepFocus';
import { bindDrag } from './drag';

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup());
  document.body.replaceChildren();
});

// Ours: jsdom has no PointerEvent, so a MouseEvent carrying the pointer fields.
const pointer = (type: string, clientX: number, clientY = 0) =>
  Object.assign(
    new MouseEvent(type, {
      clientX,
      clientY,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      bubbles: true,
    }),
    { pointerId: 1, pointerType: 'mouse', isPrimary: true },
  ) as unknown as PointerEvent;
const escapeKey = () =>
  new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
const tick = () => new Promise(resolve => setTimeout(resolve));

describe('bindDrag and the window losing focus', () => {
  test('ends the drag as canceled, like a pointercancel at the last position, once', () => {
    const el = document.createElement('div');
    document.body.append(el);
    const onMove = vi.fn();
    const onEnd = vi.fn();
    cleanups.push(bindDrag(el, pointer('pointerdown', 0), { onMove, onEnd }));
    document.dispatchEvent(pointer('pointermove', 40));
    window.dispatchEvent(new FocusEvent('blur'));
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ x: 40 }));
    expect(onEnd).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'pointercancel', clientX: 40 }),
      true,
    );
    window.dispatchEvent(new FocusEvent('blur'));
    document.dispatchEvent(pointer('pointerup', 40));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe("bindDrag's cancelOnEscape", () => {
  function track(threshold: number) {
    const el = document.createElement('div');
    document.body.append(el);
    const onEnd = vi.fn();
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    cleanups.push(() => document.removeEventListener('keydown', outside));
    const stop = bindDrag(el, pointer('pointerdown', 0), {
      threshold,
      cancelOnEscape: true,
      onMove: () => undefined,
      onEnd,
    });
    cleanups.push(stop);
    return { el, onEnd, outside };
  }

  test('ends a started gesture as canceled and keeps the key from anything else', () => {
    const { el, onEnd, outside } = track(4);
    document.dispatchEvent(pointer('pointermove', 20));
    const event = escapeKey();
    el.dispatchEvent(event);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
    expect(event.defaultPrevented).toBe(true);
    expect(outside).not.toHaveBeenCalled();
    // The gesture is over: the next Escape and pointerup reach no one.
    el.dispatchEvent(escapeKey());
    document.dispatchEvent(pointer('pointerup', 20));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(outside).toHaveBeenCalledTimes(1);
  });

  test('leaves Escape alone until the pointer passes the threshold', () => {
    const { el, onEnd, outside } = track(4);
    document.dispatchEvent(pointer('pointermove', 2));
    el.dispatchEvent(escapeKey());
    expect(onEnd).not.toHaveBeenCalled();
    expect(outside).toHaveBeenCalledTimes(1);
  });

  test('listens from the press when there is no threshold', () => {
    const { el, onEnd } = track(0);
    el.dispatchEvent(escapeKey());
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });
});

describe('settleDraft', () => {
  function setup() {
    const store = createStore({ value: ['a', 'b'], draft: ['b', 'a'] as string[] | null });
    const value = () => store.get().value;
    const clear = () => store.set({ draft: null });
    return { store, value, clear, before: value() };
  }

  test('clears now when the value already changed, like an uncontrolled store', () => {
    const { store, value, clear, before } = setup();
    store.set({ value: ['b', 'a'] });
    settleDraft(store, value, before, clear);
    expect(store.get().draft).toBeNull();
  });

  test('keeps the draft until a controlled value arrives', () => {
    const { store, value, clear, before } = setup();
    settleDraft(store, value, before, clear);
    store.set({ draft: ['b', 'a'] });
    expect(store.get().draft).toEqual(['b', 'a']);
    store.set({ value: ['b', 'a'] });
    expect(store.get().draft).toBeNull();
  });

  test("keeps the draft while a parent's value arrives after a save", async () => {
    const { store, value, before } = setup();
    const clear = vi.fn(() => store.set({ draft: null }));
    settleDraft(store, value, before, clear);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(clear).not.toHaveBeenCalled();
    store.set({ value: ['b', 'a'] });
    expect(clear).toHaveBeenCalledTimes(1);
  });

  test('returns a stop that ends the wait without clearing', () => {
    vi.useFakeTimers();
    try {
      const { store, value, before } = setup();
      const clear = vi.fn();
      const stop = settleDraft(store, value, before, clear);
      stop();
      vi.advanceTimersByTime(1000);
      store.set({ value: ['b', 'a'] });
      expect(clear).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test('clears a second later when the parent keeps the old value, and only once', () => {
    vi.useFakeTimers();
    try {
      const { store, value, before } = setup();
      const clear = vi.fn(() => store.set({ draft: null }));
      settleDraft(store, value, before, clear);
      vi.advanceTimersByTime(999);
      expect(clear).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(clear).toHaveBeenCalledTimes(1);
      store.set({ value: ['c'] });
      expect(clear).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('keepFocus', () => {
  test('focuses the element again once a render moves it, or replaces it', async () => {
    const list = document.createElement('div');
    const first = document.createElement('button');
    const second = document.createElement('button');
    list.append(first, second);
    document.body.append(list);
    first.focus();
    // Moving a focused element loses focus.
    list.append(first);
    expect(document.activeElement).toBe(document.body);
    let current: HTMLElement = first;
    keepFocus(() => current);
    // A framework that renders a new element for it a microtask later.
    queueMicrotask(() => {
      current = document.createElement('button');
      first.replaceWith(current);
    });
    await tick();
    expect(document.activeElement).toBe(current);
  });

  test('moves focus off a button disabled while it has focus', async () => {
    const button = document.createElement('button');
    const next = document.createElement('button');
    document.body.append(button, next);
    button.focus();
    button.disabled = true;
    keepFocus(() => next);
    await tick();
    expect(document.activeElement).toBe(next);
  });

  test('moves focus off an element made inert while it has focus', async () => {
    const panel = document.createElement('div');
    const button = document.createElement('button');
    const next = document.createElement('button');
    panel.append(button);
    document.body.append(panel, next);
    button.focus();
    panel.inert = true;
    panel.setAttribute('inert', '');
    keepFocus(() => next);
    await tick();
    expect(document.activeElement).toBe(next);
  });

  test('takes focus from an ancestor that a click focused instead', async () => {
    const main = document.createElement('main');
    main.tabIndex = -1;
    const next = document.createElement('button');
    main.append(next);
    document.body.append(main);
    main.focus();
    keepFocus(() => next);
    await tick();
    expect(document.activeElement).toBe(next);
  });

  test('leaves focus that went somewhere else', async () => {
    const a = document.createElement('button');
    const b = document.createElement('button');
    document.body.append(a, b);
    keepFocus(() => a);
    b.focus();
    await tick();
    expect(document.activeElement).toBe(b);
  });
});
