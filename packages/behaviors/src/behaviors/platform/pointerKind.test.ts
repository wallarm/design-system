// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { describe, expect, rs, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import { createPointerKind, pointerKindOf } from './pointerKind';

// A media query list that keeps its listeners and tells `heard` of each one added.
class FakeQuery implements MediaQueryList {
  onchange: MediaQueryList['onchange'] = null;
  private readonly listeners = new Set<EventListenerOrEventListenerObject>();
  constructor(
    readonly media: string,
    private readonly test: () => boolean,
    private readonly heard: () => void,
  ) {}
  get matches() {
    return this.test();
  }
  addListener = () => undefined;
  removeListener = () => undefined;
  addEventListener(_type: string, listener: EventListenerOrEventListenerObject | null) {
    this.heard();
    if (listener) this.listeners.add(listener);
  }
  removeEventListener(_type: string, listener: EventListenerOrEventListenerObject | null) {
    if (listener) this.listeners.delete(listener);
  }
  dispatchEvent(event: Event) {
    for (const listener of this.listeners) {
      if (typeof listener === 'function') listener(event);
      else listener.handleEvent(event);
    }
    return true;
  }
}

// A window of its own (a frame's), since pointer kinds share queries per window, whose
// media features match `matching`, which `change` can swap.
function device(matching: string[]) {
  let current = new Set(matching);
  const lists = new Map<string, FakeQuery>();
  const added = rs.fn();
  const matchMedia = (query: string): MediaQueryList => {
    const list = new FakeQuery(query, () => current.has(query), added);
    lists.set(query, list);
    return list;
  };
  const frame = document.body.appendChild(document.createElement('iframe'));
  const view = defined(frame.contentWindow, 'the frame window');
  Object.defineProperty(view, 'matchMedia', { value: matchMedia });
  const change = (next: string[]) => {
    current = new Set(next);
    for (const list of lists.values()) {
      list.dispatchEvent(new Event('change'));
    }
  };
  return { view, change, added };
}

const phone = ['(pointer: coarse)', '(hover: none)', '(any-pointer: coarse)', '(any-hover: none)'];
const tabletWithTrackpad = [
  '(pointer: coarse)',
  '(hover: none)',
  '(any-pointer: fine)',
  '(any-pointer: coarse)',
  '(any-hover: hover)',
];

describe('createPointerKind', () => {
  test("starts unknown, or at the server's guess, then reads the device", () => {
    const { view } = device(phone);
    const kind = createPointerKind({ view, initial: pointerKindOf('?1') });
    expect(kind.initialState).toEqual({
      pointer: 'coarse',
      hover: 'none',
      anyPointer: 'unknown',
      anyHover: 'unknown',
    });
    expect(kind.get()).toEqual({
      pointer: 'coarse',
      hover: 'none',
      anyPointer: 'coarse',
      anyHover: 'none',
    });
    expect(kind.get()).toBe(kind.get());
    expect(createPointerKind().initialState.pointer).toBe('unknown');
  });

  test('hears a trackpad attached to a tablet, sharing one set of listeners between kinds', () => {
    const { view, change, added } = device(phone);
    const first = createPointerKind({ view });
    const second = createPointerKind({ view });
    const heard = rs.fn();
    const stop = first.subscribe(heard);
    second.subscribe(() => undefined);
    const listening = added.mock.calls.length;
    change(tabletWithTrackpad);
    expect(heard.mock.lastCall?.[0]).toEqual({
      pointer: 'coarse',
      hover: 'none',
      anyPointer: 'fine',
      anyHover: 'hover',
    });
    expect(added.mock.calls.length).toBe(listening);
    stop();
    heard.mockClear();
    change(phone);
    expect(heard).not.toHaveBeenCalled();
  });

  test("reads unknown where the browser doesn't know the features", () => {
    const { view } = device([]);
    expect(createPointerKind({ view }).get()).toEqual({
      pointer: 'unknown',
      hover: 'unknown',
      anyPointer: 'unknown',
      anyHover: 'unknown',
    });
  });

  test("guesses from Sec-CH-UA-Mobile only when it's sent", () => {
    expect(pointerKindOf('?0')).toEqual({ pointer: 'fine', hover: 'hover' });
    expect(pointerKindOf(null)).toEqual({});
  });
});
