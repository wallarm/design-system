// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// UI SDK's packages/core/test/viewport.test.ts: the visual viewport and the on-screen keyboard.
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';

import { bindAvoidKeyboard, bindViewport } from './visualViewport';

type FakeViewport = EventTarget & {
  width: number;
  height: number;
  offsetTop: number;
  offsetLeft: number;
  scale: number;
};

function phone(layoutHeight = 800) {
  const visual = Object.assign(new EventTarget(), {
    width: 400,
    height: layoutHeight,
    offsetTop: 0,
    offsetLeft: 0,
    scale: 1,
  });
  Object.defineProperty(window, 'visualViewport', {
    value: visual,
    configurable: true,
  });
  Object.defineProperty(window, 'innerHeight', {
    value: layoutHeight,
    configurable: true,
  });
  const move = (next: Partial<FakeViewport> & { layoutHeight?: number }) => {
    const { layoutHeight: layout, ...rest } = next;
    if (layout !== undefined) {
      Object.defineProperty(window, 'innerHeight', {
        value: layout,
        configurable: true,
      });
    }
    Object.assign(visual, rest);
    visual.dispatchEvent(new Event('resize'));
  };
  return { visual, move };
}

// The keyboard opens for a focused field.
function type() {
  const field = document.createElement('input');
  document.body.append(field);
  field.focus();
  return field;
}

function box(el: HTMLElement, top: number, bottom: number) {
  el.getBoundingClientRect = () => new DOMRect(0, top, 400, bottom - top);
}

// A real style declaration whose `translate` is the element's own: jsdom computes none.
const translated = (el: Element) =>
  Object.assign(document.createElement('div').style, {
    translate: (el instanceof HTMLElement && el.style.translate) || 'none',
  });

// Focus moving between buttons, which open no keyboard.
function tabThroughButtons(count: number) {
  const buttons = Array.from({ length: count }, () => document.createElement('button'));
  document.body.append(...buttons);
  for (const button of buttons) {
    button.focus();
  }
}

// Each measurement of the visual viewport reads its height once.
function countHeightReads(visual: FakeViewport) {
  let height = visual.height;
  const reads = { count: 0 };
  Object.defineProperty(visual, 'height', {
    get: () => {
      reads.count++;
      return height;
    },
    set: (value: number) => {
      height = value;
    },
  });
  return reads;
}

// The pointers a test's window has, answered as media queries. jsdom's own window is a desktop's,
// with a fine pointer and no touch screen, which opens no keyboard.
function pointers(matches: (query: string) => boolean) {
  Object.defineProperty(window, 'matchMedia', {
    value: (query: string) => ({ media: query, matches: matches(query) }),
    configurable: true,
  });
}

// What a test started and didn't stop, so nothing listens into the next one.
const cleanups: (() => void)[] = [];
const desktop = Object.getOwnPropertyDescriptor(window, 'matchMedia');

// Every test runs on a phone, with a touch screen and no fine pointer, unless it says otherwise.
beforeEach(() => pointers(query => query.includes('coarse')));

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
  if (desktop) Object.defineProperty(window, 'matchMedia', desktop);
  rs.restoreAllMocks();
  document.body.replaceChildren();
});

describe('bindViewport', () => {
  test('writes the keyboard and the visual viewport, and reports each change once', () => {
    const { move } = phone();
    const root = document.createElement('div');
    const onChange = rs.fn();
    const stop = bindViewport(root, { onChange });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toMatchObject({
      keyboard: 0,
      keyboardInset: 0,
      width: 400,
      height: 800,
      scale: 1,
    });
    expect(root.hasAttribute('data-keyboard')).toBe(false);
    // A field takes focus and the keyboard takes 400 pixels; iOS pans 100 to keep the field in view, so 300 of the layout are covered.
    const field = type();
    move({ height: 400, offsetTop: 100 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      keyboard: 400,
      keyboardInset: 300,
      height: 400,
      offsetTop: 100,
    });
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('300px');
    expect(root.style.getPropertyValue('--visual-viewport-height')).toBe('400px');
    expect(root.style.getPropertyValue('--visual-viewport-top')).toBe('100px');
    expect(root.hasAttribute('data-keyboard')).toBe(true);
    const calls = onChange.mock.calls.length;
    move({ height: 400, offsetTop: 100 });
    expect(onChange).toHaveBeenCalledTimes(calls);
    // Without a focused field, a smaller visual viewport is pinch zoom, not a keyboard.
    field.blur();
    move({ height: 400, offsetTop: 0, scale: 2 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 0, scale: 2 });
    stop();
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('');
    expect(root.hasAttribute('data-keyboard')).toBe(false);
    expect(document.body.querySelector('[aria-hidden]')).toBe(null);
  });

  test('finds the keyboard when iOS zooms into a small field, or shrinks the layout viewport with it', () => {
    const { move } = phone();
    const onChange = rs.fn();
    cleanups.push(bindViewport(document.createElement('div'), { onChange }));
    const field = type();
    // Zoomed to 115%: 300 points of keyboard leave 500 on screen, so it takes 261 of the page's pixels.
    move({ width: 400 / 1.15, height: 500 / 1.15, scale: 1.15 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      keyboard: 261,
      keyboardInset: 261,
    });
    field.blur();
    move({ width: 400, height: 800, scale: 1 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 0 });
    // The layout viewport shrinks along with the keyboard, so nothing of it is covered.
    type();
    move({ height: 500, layoutHeight: 500 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      keyboard: 300,
      keyboardInset: 0,
    });
  });

  test('keeps the keyboard while focus goes from one field to the next, and measures again once it closes', () => {
    const { move } = phone();
    const root = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(root, { onChange }));
    type();
    move({ height: 500 });
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(300);
    // The next field takes focus with the keyboard still open.
    const next = type();
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(300);
    expect(root.hasAttribute('data-keyboard')).toBe(true);
    // Focus leaves before the keyboard closes; the page measured once it has is the one without a keyboard.
    next.blur();
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(0);
    move({ height: 800 });
    type();
    move({ height: 450 });
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(350);
  });

  test('keeps the keyboard for everything following it when another binding mounts between two fields', () => {
    const { move } = phone();
    const root = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(root, { onChange }));
    const field = type();
    move({ height: 500 });
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(300);
    // The field blurs, and before the keyboard closes another binding mounts.
    field.blur();
    const later = rs.fn();
    cleanups.push(bindViewport(document.createElement('div'), { onChange: later }));
    type();
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(300);
    expect(later.mock.lastCall?.[0].keyboard).toBe(300);
    const bar = document.createElement('div');
    box(bar, 740, 800);
    cleanups.push(bindAvoidKeyboard(bar));
    expect(bar.hasAttribute('data-keyboard')).toBe(true);
  });

  test("reports the inset at Safari's page zoom without a focused field, and sees fields inside shadow roots", () => {
    const { visual, move } = phone();
    Object.assign(visual, { scale: 1.15 });
    const root = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(root, { onChange }));
    // The page's own zoom: the visual viewport fills the layout viewport at 115%.
    move({ height: 500 });
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('300px');
    expect(onChange.mock.lastCall?.[0].keyboard).toBe(0);
    move({ height: 800 });
    const host = document.createElement('div');
    document.body.append(host);
    const field = document.createElement('input');
    host.attachShadow({ mode: 'open' }).append(field);
    field.focus();
    move({ height: 500 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      keyboard: 300,
      keyboardInset: 300,
    });
  });

  test('reads the safe areas from env() through a hidden element', () => {
    phone();
    const real = window.getComputedStyle.bind(window);
    rs.spyOn(window, 'getComputedStyle').mockImplementation(el => {
      const style = real(el);
      // jsdom drops env() from the probe's style, so it's found by what it is.
      if (
        el.getAttribute('aria-hidden') !== 'true' ||
        !(el instanceof HTMLElement) ||
        el.style.position !== 'fixed'
      ) {
        return style;
      }
      const insets: Record<string, string> = {
        'padding-top': '47px',
        'padding-bottom': '34px',
      };
      return Object.assign(document.createElement('div').style, {
        getPropertyValue: (name: string) => insets[name] ?? '0px',
      });
    });
    const onChange = rs.fn();
    cleanups.push(bindViewport(document.createElement('div'), { onChange }));
    expect(onChange.mock.calls[0]?.[0].safeArea).toEqual({
      top: 47,
      right: 0,
      bottom: 34,
      left: 0,
    });
  });

  test('reads the safe areas again on a resize, not on a focus change', () => {
    const { move } = phone();
    const styles = rs.spyOn(window, 'getComputedStyle');
    cleanups.push(bindViewport(document.createElement('div')));
    expect(styles).toHaveBeenCalledTimes(1);
    tabThroughButtons(20);
    expect(styles).toHaveBeenCalledTimes(1);
    move({ width: 800, height: 400, layoutHeight: 400 });
    expect(styles).toHaveBeenCalledTimes(2);
  });

  test('writes nothing on a focus change that changes nothing', () => {
    phone();
    const root = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(root, { onChange }));
    const writes = rs.spyOn(root.style, 'setProperty');
    tabThroughButtons(20);
    expect(writes).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(root.style.getPropertyValue('--visual-viewport-height')).toBe('800px');
  });
});

describe('bindAvoidKeyboard', () => {
  test("lifts a bar at the bottom by the whole keyboard, and an inline composer only by what's covered", () => {
    const { move } = phone();
    // A browser shows the inline translate once no transition runs; jsdom doesn't follow it.
    rs.spyOn(window, 'getComputedStyle').mockImplementation(translated);
    const bar = document.createElement('div');
    const composer = document.createElement('div');
    const below = document.createElement('div');
    box(bar, 740, 800);
    box(composer, 540, 600);
    box(below, 900, 960);
    // Written as `0 2px`, read back as a browser serializes it: `0px 2px`.
    bar.style.translate = '0 2px';
    const stops = [bar, composer, below].map(el => bindAvoidKeyboard(el));
    expect(bar.style.translate).toBe('0px 2px');
    // A smaller visual viewport without a focused field is zoom, and nothing moves.
    move({ height: 500 });
    expect(bar.style.translate).toBe('0px 2px');
    move({ height: 800 });
    const field = type();
    // The bar keeps its own 2 pixels while lifted.
    move({ height: 500 });
    expect(bar.style.translate).toBe('0px -298px');
    expect(composer.style.translate).toBe('0px -100px');
    expect(below.style.translate).toBe('');
    expect(bar.hasAttribute('data-keyboard')).toBe(true);
    // A lifted element measures where it's shown, and the lift holds.
    box(bar, 440, 500);
    move({ height: 500 });
    expect(bar.style.translate).toBe('0px -298px');
    field.blur();
    move({ height: 800 });
    expect(bar.style.translate).toBe('0px 2px');
    expect(bar.hasAttribute('data-keyboard')).toBe(false);
    type();
    move({ height: 500 });
    for (const stop of stops) {
      stop();
    }
    expect(bar.style.translate).toBe('0px 2px');
    expect(composer.style.translate).toBe('');
  });

  test("measures iOS's boxes, which start at the panned visual viewport, from the layout viewport", () => {
    const { visual, move } = phone();
    rs.spyOn(window, 'getComputedStyle').mockImplementation(translated);
    // iOS reports a fixed element at the top as far above the screen as the page is panned.
    rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const top = this.hasAttribute('data-viewport-origin') ? -visual.offsetTop : 0;
      return new DOMRect(0, top, 0, 0);
    });
    const pill = document.createElement('div');
    // 603 to 630 on the page, which iOS reports 100 higher while panned by 100.
    box(pill, 503, 530);
    const stop = bindAvoidKeyboard(pill);
    type();
    move({ height: 500, offsetTop: 100 });
    expect(pill.style.translate).toBe('0px -30px');
    stop();
    expect(document.querySelector('[data-viewport-origin]')).toBe(null);
  });

  test("keeps a toolbar's own percentages, like -50% to center it, and lifts its y around them", () => {
    const { move } = phone();
    rs.spyOn(window, 'getComputedStyle').mockImplementation(translated);
    const centered = document.createElement('div');
    const middle = document.createElement('div');
    centered.style.translate = '-50% 0px';
    middle.style.translate = '-50% -50%';
    box(centered, 740, 800);
    box(middle, 740, 800);
    const stops = [centered, middle].map(el => bindAvoidKeyboard(el));
    type();
    move({ height: 500 });
    expect(centered.style.translate).toBe('-50% -300px');
    expect(middle.style.translate).toBe('-50% calc(-50% - 300px)');
    // Shown lifted, it measures the lift from its own translate, and holds it.
    box(middle, 440, 500);
    move({ height: 500 });
    expect(middle.style.translate).toBe('-50% calc(-50% - 300px)');
    for (const stop of stops) {
      stop();
    }
    expect(middle.style.translate).toBe('-50% -50%');
  });

  test("measures again when a container around it scrolls, whose scroll doesn't bubble", () => {
    const { move } = phone();
    rs.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    rs.stubGlobal('cancelAnimationFrame', () => undefined);
    const container = document.createElement('div');
    const composer = document.createElement('div');
    container.append(composer);
    document.body.append(container);
    box(composer, 440, 500);
    const stop = bindAvoidKeyboard(composer);
    type();
    move({ height: 500 });
    expect(composer.style.translate).toBe('');
    // The container scrolls the composer down, under the keyboard.
    box(composer, 540, 600);
    container.dispatchEvent(new Event('scroll'));
    expect(composer.style.translate).toBe('0px -100px');
    stop();
    rs.unstubAllGlobals();
  });

  test("doesn't measure on scroll while the keyboard is closed", () => {
    const { move } = phone();
    const frames = rs.fn((callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    rs.stubGlobal('requestAnimationFrame', frames);
    rs.stubGlobal('cancelAnimationFrame', () => undefined);
    const bar = document.createElement('div');
    box(bar, 740, 800);
    const stop = bindAvoidKeyboard(bar);
    window.dispatchEvent(new Event('scroll'));
    expect(frames).not.toHaveBeenCalled();
    type();
    move({ height: 500 });
    window.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveBeenCalledTimes(1);
    stop();
    rs.unstubAllGlobals();
  });

  test("doesn't measure itself on a focus change while the keyboard is closed", () => {
    phone();
    const styles = rs.spyOn(window, 'getComputedStyle');
    const bar = document.createElement('div');
    const measure = rs.fn(() => new DOMRect(0, 740, 400, 60));
    bar.getBoundingClientRect = measure;
    cleanups.push(bindAvoidKeyboard(bar));
    styles.mockClear();
    tabThroughButtons(20);
    expect(measure).not.toHaveBeenCalled();
    expect(styles).not.toHaveBeenCalled();
    expect(bar.hasAttribute('data-keyboard')).toBe(false);
  });

  test('does nothing without a visual viewport', () => {
    Object.defineProperty(window, 'visualViewport', {
      value: undefined,
      configurable: true,
    });
    const el = document.createElement('div');
    bindAvoidKeyboard(el)();
    expect(el.style.translate).toBe('');
  });
});

describe('the shared viewport', () => {
  test('measures the visual viewport once per event for everything following it', () => {
    const { visual } = phone();
    cleanups.push(
      bindViewport(document.createElement('div')),
      bindViewport(document.createElement('div')),
      bindAvoidKeyboard(document.createElement('div')),
    );
    const reads = countHeightReads(visual);
    visual.dispatchEvent(new Event('scroll'));
    expect(reads.count).toBe(1);
  });

  test('stops listening once the last element stops following it', () => {
    const { visual } = phone();
    const stops = [
      bindViewport(document.createElement('div')),
      bindAvoidKeyboard(document.createElement('div')),
    ];
    const reads = countHeightReads(visual);
    for (const stop of stops) {
      stop();
    }
    visual.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    tabThroughButtons(2);
    expect(reads.count).toBe(0);
  });
});

// UI SDK 1a84633b: the keyboard marked open after an iOS pan, and the touch-pointer guard. Without
// a `trackKeyboard` of ours (the dialog and drawer don't track the keyboard), its Dialog half runs
// on `bindViewport`, and its case on `trackKeyboard`'s unchanged styles has no target.
function fakeOuterHeight(value: number, matches?: (query: string) => boolean) {
  const outer = Object.getOwnPropertyDescriptor(window, 'outerHeight');
  Object.defineProperty(window, 'outerHeight', { value, configurable: true });
  if (matches) pointers(matches);
  cleanups.push(() => {
    Reflect.deleteProperty(window, 'outerHeight');
    if (outer) Object.defineProperty(window, 'outerHeight', outer);
  });
  return (next: number) =>
    Object.defineProperty(window, 'outerHeight', { value: next, configurable: true });
}

describe('the keyboard on a panned page', () => {
  test('marks the keyboard open when iOS pans the page to a field focused from code', () => {
    const { move } = phone(664);
    const sheet = document.createElement('div');
    cleanups.push(bindViewport(sheet));
    type();
    // iOS reports the panned visual viewport's height as the layout's too, so nothing lies below it.
    move({ height: 352, offsetTop: 312, layoutHeight: 352 });
    expect(sheet.style.getPropertyValue('--keyboard-inset')).toBe('0px');
    expect(sheet.hasAttribute('data-keyboard')).toBe(true);
  });

  test('drops the mark once the field loses focus and the keyboard closes', () => {
    const { move } = phone(664);
    const sheet = document.createElement('div');
    cleanups.push(bindViewport(sheet));
    const field = type();
    move({ height: 352, offsetTop: 312, layoutHeight: 352 });
    field.blur();
    move({ height: 664, offsetTop: 0, layoutHeight: 664 });
    expect(sheet.hasAttribute('data-keyboard')).toBe(false);
  });
});

describe('the keyboard on a window', () => {
  test('bindViewport drops the mark of a panned page as the field loses focus', () => {
    const { move } = phone(664);
    const composer = document.createElement('div');
    cleanups.push(bindViewport(composer));
    const field = type();
    move({ height: 352, offsetTop: 312, layoutHeight: 352 });
    expect(composer.hasAttribute('data-keyboard')).toBe(true);
    field.blur();
    expect(composer.hasAttribute('data-keyboard')).toBe(false);
  });

  test('bindViewport and bindAvoidKeyboard keep the mark together while the keyboard closes after a blur', () => {
    const { move } = phone(800);
    const composer = document.createElement('div');
    const bar = document.createElement('div');
    box(bar, 740, 800);
    cleanups.push(bindViewport(composer), bindAvoidKeyboard(bar));
    const field = type();
    move({ height: 500 });
    field.blur();
    for (const el of [composer, bar]) expect(el.hasAttribute('data-keyboard')).toBe(true);
    move({ height: 800 });
    for (const el of [composer, bar]) expect(el.hasAttribute('data-keyboard')).toBe(false);
  });

  test("a pan after a blur that uncovers the page drops an avoided element's mark", () => {
    const { visual, move } = phone(800);
    const bar = document.createElement('div');
    box(bar, 740, 800);
    cleanups.push(bindAvoidKeyboard(bar));
    const field = type();
    move({ height: 500 });
    field.blur();
    expect(bar.hasAttribute('data-keyboard')).toBe(true);
    visual.offsetTop = 300;
    visual.dispatchEvent(new Event('scroll'));
    expect(bar.hasAttribute('data-keyboard')).toBe(false);
  });

  test('a phone turned with the keyboard open keeps the keyboard', () => {
    const setOuter = fakeOuterHeight(900);
    const { move } = phone(800);
    const sheet = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(sheet, { onChange }));
    type();
    move({ height: 500 });
    setOuter(450);
    move({ width: 800, height: 150, layoutHeight: 400 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 250 });
    expect(sheet.hasAttribute('data-keyboard')).toBe(true);
  });

  test('a phone whose window shrinks with the keyboard, as some Android browsers do, keeps the keyboard', () => {
    const setOuter = fakeOuterHeight(900, query => query.includes('coarse'));
    const { move } = phone(800);
    const onChange = rs.fn();
    cleanups.push(bindViewport(document.createElement('div'), { onChange }));
    type();
    setOuter(600);
    move({ height: 500, layoutHeight: 500 });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 300 });
  });

  test("a touch laptop's window made shorter while a field has focus opens no keyboard", () => {
    const setOuter = fakeOuterHeight(900, () => true);
    const { move } = phone(800);
    const sheet = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(sheet, { onChange }));
    type();
    setOuter(600);
    move({ height: 500, layoutHeight: 500 });
    expect(sheet.hasAttribute('data-keyboard')).toBe(false);
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 0 });
  });

  test('a desktop window made shorter while a field has focus opens no keyboard', () => {
    fakeOuterHeight(window.outerHeight, () => false);
    const { move } = phone(800);
    const sheet = document.createElement('div');
    const onChange = rs.fn();
    cleanups.push(bindViewport(sheet, { onChange }));
    type();
    move({ height: 500, layoutHeight: 500 });
    expect(sheet.hasAttribute('data-keyboard')).toBe(false);
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ keyboard: 0, height: 500 });
  });
});
