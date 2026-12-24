// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A color scheme, read through a frame's window so each test owns its query.
// A primitive's `onConnect` stands in for a part's `bind`.
import { afterEach, expect, test } from '@rstest/core';

import { definePrimitive } from '../../kernel/definePrimitive';
import { defined } from '../../tests/dom';
import { type ColorSchemeState, type ColorSchemeValue, createColorScheme } from './colorScheme';
import { createCookieStorage, createLocalStorage } from './storage';

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
});

// A media query list that keeps its listeners, so a test can count and call them.
class FakeQuery implements MediaQueryList {
  onchange: MediaQueryList['onchange'] = null;
  readonly listeners = new Set<EventListenerOrEventListenerObject>();
  constructor(
    readonly media: string,
    private readonly test: () => boolean,
  ) {}
  get matches() {
    return this.test();
  }
  addListener = () => undefined;
  removeListener = () => undefined;
  addEventListener(_type: string, listener: EventListenerOrEventListenerObject | null) {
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

// A window whose `prefers-color-scheme: dark` query a test can flip. A browser
// without the feature reports the query's media as "not all". A frame's, so each test owns it.
function fakeWindow(darkAtFirst = false, { supported = true } = {}) {
  let dark = darkAtFirst;
  let queries = 0;
  const query = new FakeQuery(
    supported ? '(prefers-color-scheme: dark)' : 'not all',
    () => supported && dark,
  );
  const frame = document.body.appendChild(document.createElement('iframe'));
  const view = defined(frame.contentWindow, 'the frame window');
  Object.defineProperty(view, 'matchMedia', {
    value: (): MediaQueryList => {
      queries++;
      return query;
    },
  });
  return {
    view,
    setDark(next: boolean) {
      dark = next;
      query.dispatchEvent(new Event('change'));
    },
    get queries() {
      return queries;
    },
    get listeners() {
      return query.listeners.size;
    },
  };
}

// A store like a primitive's, holding one color scheme state.
function fakeStore(initial: ColorSchemeState) {
  let state = { colorScheme: initial };
  return {
    get: () => state,
    set: (partial: { colorScheme: ColorSchemeState }) => (state = { ...state, ...partial }),
  };
}

const tick = () => new Promise<void>(resolve => queueMicrotask(resolve));

test("system follows the browser's preference, and shows it", () => {
  const page = fakeWindow(true);
  const colorScheme = createColorScheme({ view: page.view });
  expect(colorScheme.get()).toEqual({
    value: 'system',
    system: 'dark',
    resolved: 'dark',
  });
  page.setDark(false);
  expect(colorScheme.get()).toEqual({
    value: 'system',
    system: 'light',
    resolved: 'light',
  });
});

test('a chosen scheme shows whatever the browser prefers', () => {
  const page = fakeWindow(true);
  const colorScheme = createColorScheme({
    view: page.view,
    defaultValue: 'light',
  });
  expect(colorScheme.get()).toEqual({
    value: 'light',
    system: 'dark',
    resolved: 'light',
  });
});

test('get returns the same object until something changes', () => {
  const page = fakeWindow();
  const colorScheme = createColorScheme({ view: page.view });
  const first = colorScheme.get();
  expect(colorScheme.get()).toBe(first);
  page.setDark(true);
  expect(colorScheme.get()).not.toBe(first);
});

test('set changes the scheme through onValueChange, with its reason', () => {
  const page = fakeWindow(true);
  const changes: [ColorSchemeValue, string, string][] = [];
  const colorScheme = createColorScheme({
    view: page.view,
    onValueChange: (value, details) => changes.push([value, details.reason, details.source]),
  });
  const heard: ColorSchemeState[] = [];
  cleanups.push(colorScheme.subscribe(state => heard.push(state)));
  expect(colorScheme.set('light')).toBe(true);
  expect(colorScheme.set('light')).toBe(false);
  expect(colorScheme.set('system', { reason: 'item-press' })).toBe(true);
  expect(changes).toEqual([
    ['light', 'imperative', 'programmatic'],
    ['system', 'item-press', 'programmatic'],
  ]);
  expect(heard.map(state => state.resolved)).toEqual(['light', 'dark']);
});

test('a canceled change keeps the scheme', () => {
  const colorScheme = createColorScheme({
    onValueChange: (_value, details) => details.cancel(),
  });
  expect(colorScheme.set('dark')).toBe(false);
  expect(colorScheme.get().value).toBe('system');
});

test('onSystemValueChange hears the browser while something subscribes', () => {
  const page = fakeWindow();
  const heard: string[] = [];
  const colorScheme = createColorScheme({
    view: page.view,
    onSystemValueChange: value => heard.push(value),
  });
  page.setDark(true);
  const stop = colorScheme.subscribe(() => undefined);
  page.setDark(false);
  page.setDark(true);
  stop();
  page.setDark(false);
  expect(heard).toEqual(['light', 'dark']);
});

test('color schemes on one window share one query and one change listener', () => {
  const page = fakeWindow();
  const first = createColorScheme({ view: page.view });
  const second = createColorScheme({ view: page.view, defaultValue: 'dark' });
  const stops = [
    first.subscribe(() => undefined),
    first.subscribe(() => undefined),
    second.subscribe(() => undefined),
  ];
  expect(page.queries).toBe(1);
  expect(page.listeners).toBe(1);
  stops.forEach(stop => stop());
  expect(page.listeners).toBe(0);
});

test('the same listener subscribed twice stops once per call', () => {
  const page = fakeWindow();
  const colorScheme = createColorScheme({ view: page.view });
  const heard: string[] = [];
  const listener = (state: ColorSchemeState) => heard.push(state.system);
  const stopFirst = colorScheme.subscribe(listener);
  colorScheme.subscribe(listener);
  stopFirst();
  stopFirst();
  page.setDark(true);
  expect(heard).toEqual(['dark']);
});

test('a browser without prefers-color-scheme keeps the initial preference, with no listener', () => {
  const page = fakeWindow(true, { supported: false });
  const colorScheme = createColorScheme({ view: page.view });
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get()).toEqual({
    value: 'system',
    system: 'unknown',
    resolved: 'unknown',
  });
  expect(page.listeners).toBe(0);
});

test('reads its initial preference in a window without a matchMedia', () => {
  const frame = document.body.appendChild(document.createElement('iframe'));
  const view = defined(frame.contentWindow, 'the frame window');
  Object.defineProperty(view, 'matchMedia', { value: undefined });
  const colorScheme = createColorScheme({ initial: 'dark', view });
  expect(colorScheme.get()).toEqual({
    value: 'system',
    system: 'dark',
    resolved: 'dark',
  });
  expect(colorScheme.subscribe(() => undefined)).toBeTypeOf('function');
});

test('follow keeps the initial state until a microtask after it starts', async () => {
  const page = fakeWindow(true);
  const colorScheme = createColorScheme({ view: page.view });
  const store = fakeStore(colorScheme.initialState);
  cleanups.push(colorScheme.follow(store, 'colorScheme'));
  expect(store.get().colorScheme).toEqual({
    value: 'system',
    system: 'unknown',
    resolved: 'unknown',
  });
  await tick();
  expect(store.get().colorScheme.resolved).toBe('dark');
  page.setDark(false);
  expect(store.get().colorScheme.resolved).toBe('light');
  colorScheme.set('dark');
  expect(store.get().colorScheme).toEqual({
    value: 'dark',
    system: 'light',
    resolved: 'dark',
  });
});

test('follow stopped before its microtask never subscribes', async () => {
  const page = fakeWindow(true);
  const colorScheme = createColorScheme({ view: page.view });
  const store = fakeStore(colorScheme.initialState);
  colorScheme.follow(store, 'colorScheme')();
  await tick();
  expect(store.get().colorScheme.system).toBe('unknown');
  expect(page.listeners).toBe(0);
});

test('primitives render the preseeded state, then follow the color scheme once connected', async () => {
  const page = fakeWindow(false);
  const colorScheme = createColorScheme({ view: page.view, initial: 'dark' });
  const themed = definePrimitive({
    name: 'themed',
    state: () => ({ colorScheme: colorScheme.initialState }),
    api: ctx => {
      ctx.onConnect(() => colorScheme.follow(ctx.store, 'colorScheme'));
      return {};
    },
    slots: {},
  });
  const instances = [themed.create({}, 'a'), themed.create({}, 'b')];
  for (const instance of instances) {
    instance.connect();
    cleanups.push(() => instance.disconnect());
  }
  const resolved = () => instances.map(instance => instance.store.get().colorScheme.resolved);
  expect(resolved()).toEqual(['dark', 'dark']);
  await tick();
  expect(resolved()).toEqual(['light', 'light']);
  colorScheme.set('dark', { reason: 'item-press' });
  expect(resolved()).toEqual(['dark', 'dark']);
  expect(page.listeners).toBe(1);
});

test('reads a saved choice back once something subscribes, with the reason restore', () => {
  localStorage.setItem('color-scheme-restore', 'dark');
  cleanups.push(() => localStorage.clear());
  const reasons: string[] = [];
  const colorScheme = createColorScheme({
    storage: createLocalStorage('color-scheme-restore'),
    onValueChange: (_value, details) => reasons.push(details.reason),
  });
  expect(colorScheme.initialState.value).toBe('system');
  // A render in the browser only reads it right away, and hydration starts from initialState.
  const before = colorScheme.get();
  expect(before.value).toBe('dark');
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get()).toBe(before);
  expect(reasons).toEqual(['restore']);
});

test('saves each choice, and hears another storage with the same ID', () => {
  cleanups.push(() => localStorage.clear());
  const reasons: string[] = [];
  const colorScheme = createColorScheme({
    storage: createLocalStorage('color-scheme-save'),
    onValueChange: (_value, details) => reasons.push(details.reason),
  });
  cleanups.push(colorScheme.subscribe(() => undefined));
  colorScheme.set('light', { reason: 'item-press' });
  expect(localStorage.getItem('color-scheme-save')).toBe('light');
  createLocalStorage('color-scheme-save').set('dark');
  expect(colorScheme.get().value).toBe('dark');
  createLocalStorage('color-scheme-save').set('not a scheme');
  expect(colorScheme.get().value).toBe('system');
  expect(reasons).toEqual(['item-press', 'storage-sync', 'storage-sync']);
});

test("ignores a saved value that isn't a scheme", () => {
  localStorage.setItem('color-scheme-bad', 'sepia');
  cleanups.push(() => localStorage.clear());
  const colorScheme = createColorScheme({
    storage: createLocalStorage('color-scheme-bad'),
  });
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get().value).toBe('system');
});

test('a cookie starts the choice right away, since the server reads it too', () => {
  document.cookie = 'color-scheme-cookie=light; path=/';
  cleanups.push(() => (document.cookie = 'color-scheme-cookie=; path=/; max-age=0'));
  const colorScheme = createColorScheme({
    storage: createCookieStorage('color-scheme-cookie'),
  });
  expect(colorScheme.initialState.value).toBe('light');
});

test('a choice removed while nothing subscribes goes back to the default on the next subscribe', () => {
  cleanups.push(() => localStorage.clear());
  const reasons: string[] = [];
  const colorScheme = createColorScheme({
    storage: createLocalStorage('color-scheme-removed'),
    onValueChange: (_value, details) => reasons.push(details.reason),
  });
  const stop = colorScheme.subscribe(() => undefined);
  colorScheme.set('dark', { reason: 'item-press' });
  stop();
  localStorage.removeItem('color-scheme-removed');
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get().value).toBe('system');
  expect(reasons).toEqual(['item-press', 'restore']);
});

test('a choice saved elsewhere while nothing subscribes comes back on the next subscribe', () => {
  cleanups.push(() => localStorage.clear());
  const colorScheme = createColorScheme({
    storage: createLocalStorage('color-scheme-elsewhere'),
  });
  const stop = colorScheme.subscribe(() => undefined);
  colorScheme.set('dark');
  stop();
  localStorage.setItem('color-scheme-elsewhere', 'light');
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get().value).toBe('light');
});

test("a choice that couldn't be saved survives subscribing again", () => {
  const storage = createLocalStorage('color-scheme-unsaved');
  const colorScheme = createColorScheme({
    storage: { ...storage, set: () => false },
  });
  const stop = colorScheme.subscribe(() => undefined);
  colorScheme.set('dark');
  stop();
  cleanups.push(colorScheme.subscribe(() => undefined));
  expect(colorScheme.get().value).toBe('dark');
});
