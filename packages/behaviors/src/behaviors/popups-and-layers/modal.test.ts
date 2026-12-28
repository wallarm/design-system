// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The scrollLockStyles and touchOwner cases are UI SDK `test/popup.test.ts` ("scroll lock"); the
// lockScroll and inertOutside DOM cases are the kernel's own.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { ofType } from '../../tests/dom';
import { bindPersistentLayer, type Layer, pushLayer } from './layers';
import {
  inertOutside,
  lockScroll,
  measureScrollerEarly,
  scrollLockStyles,
  touchOwner,
  writeStyle,
} from './modal';

const root = document.documentElement;
const layers: Layer[] = [];

function el(parent: Element = document.body, tag = 'div') {
  return parent.appendChild(document.createElement(tag));
}

// jsdom has no layout: a 15px classic scrollbar is innerWidth minus the root's clientWidth.
function scrollbar(width: number) {
  rs.spyOn(root, 'clientWidth', 'get').mockReturnValue(window.innerWidth - width);
}

function gutterSupport(supported: boolean) {
  rs.spyOn(CSS, 'supports').mockReturnValue(supported);
}

const inert = (node: Element) => node.hasAttribute('inert');

afterEach(() => {
  for (const layer of layers.splice(0)) layer.remove();
  rs.restoreAllMocks();
  document.body.innerHTML = '';
  root.removeAttribute('style');
  document.body.removeAttribute('style');
});

describe('scroll lock styles (UI SDK)', () => {
  it("a classic scrollbar keeps its gutter, so the page doesn't shift", () => {
    expect(scrollLockStyles({ scrollbar: 15, gutter: true, padding: 0 })).toEqual({
      overflow: 'hidden',
      'scroll-behavior': 'auto',
      'scrollbar-gutter': 'stable',
    });
  });

  it("without scrollbar-gutter support, padding takes the scrollbar's place", () => {
    expect(scrollLockStyles({ scrollbar: 15, gutter: false, padding: 10 })['padding-right']).toBe(
      '25px',
    );
  });

  it('overlay scrollbars reserve nothing, so a short page gains no gutter', () => {
    expect(scrollLockStyles({ scrollbar: 0, gutter: true, padding: 0 })).toEqual({
      overflow: 'hidden',
      'scroll-behavior': 'auto',
    });
  });

  it("on iOS, a one-finger drag that nothing under it can take is the page's, and stopped", () => {
    const start = { fingers: 1, zoomed: false, scroller: false, slider: false, selecting: false };
    expect(touchOwner(start)).toBe('page');
    expect(touchOwner({ ...start, fingers: 2 })).toBe('browser');
    expect(touchOwner({ ...start, zoomed: true })).toBe('browser');
    expect(touchOwner({ ...start, slider: true })).toBe('element');
    expect(touchOwner({ ...start, selecting: true })).toBe('element');
    expect(touchOwner({ ...start, scroller: true })).toBe('element');
  });
});

describe('lockScroll', () => {
  it('freezes the root with a stable gutter and --scrollbar-width, and restores it all', () => {
    scrollbar(15);
    gutterSupport(true);
    root.style.setProperty('scroll-behavior', 'smooth');
    const before = window.scrollY;
    const release = lockScroll();
    expect(root.style.overflow).toBe('hidden');
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('stable');
    expect(root.style.getPropertyValue('scroll-behavior')).toBe('auto');
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('15px');
    expect(root.style.paddingRight).toBe('');
    release();
    release();
    expect(root.style.overflow).toBe('');
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('');
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('');
    expect(root.style.getPropertyValue('scroll-behavior')).toBe('smooth');
    expect(window.scrollY).toBe(before);
  });

  it('nested locks: only the last release unfreezes; padding adds to the existing padding (OB-M2)', () => {
    scrollbar(15);
    gutterSupport(false);
    root.style.paddingRight = '10px';
    const first = lockScroll();
    const second = lockScroll();
    expect(root.style.paddingRight).toBe('25px');
    second();
    expect(root.style.paddingRight).toBe('25px');
    expect(root.style.overflow).toBe('hidden');
    first();
    expect(root.style.paddingRight).toBe('10px');
    expect(root.style.overflow).toBe('');
  });

  it('a style something else changed while locked is left as it is on release', () => {
    scrollbar(15);
    gutterSupport(true);
    const release = lockScroll();
    root.style.overflow = 'clip';
    release();
    expect(root.style.overflow).toBe('clip');
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('');
  });

  it('a body that scrolls under a clipping root is the scroller', () => {
    root.style.overflowY = 'hidden';
    document.body.style.overflowY = 'auto';
    const release = lockScroll();
    expect(document.body.style.overflow).toBe('hidden');
    release();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.overflowY).toBe('auto');
  });

  // UI SDK a48b8549 (tests/specs/popup.spec.ts "scroll lock", as unit cases): under a root visible
  // both ways, the body's overflow is the viewport's, so the body is what scrolls.
  it('a body that gives the viewport its overflow is locked, with the gutter on the root', () => {
    scrollbar(15);
    gutterSupport(true);
    document.body.style.overflowX = 'hidden';
    document.body.style.overflowY = 'auto';
    const release = lockScroll();
    expect(document.body.style.overflow).toBe('hidden');
    expect(root.style.overflow).toBe('');
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('stable');
    expect(document.body.style.getPropertyValue('scrollbar-gutter')).toBe('');
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('15px');
    release();
    expect(document.body.style.overflowY).toBe('auto');
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('');
  });

  for (const [name, set] of [
    ['clips one way', () => root.style.setProperty('overflow-x', 'clip')],
    [
      'is visible but the body has style containment',
      () => document.body.style.setProperty('contain', 'style'),
    ],
    [
      'is visible but the body skips its content',
      () => document.body.style.setProperty('content-visibility', 'auto'),
    ],
  ] as const) {
    it(`a page whose root ${name} scrolls by the root, even with a body that clips`, () => {
      document.body.style.overflowX = 'hidden';
      document.body.style.overflowY = 'auto';
      set();
      const release = lockScroll();
      expect(root.style.overflow).toBe('hidden');
      // The body keeps its own overflow, which reads back as the shorthand.
      expect(document.body.style.overflow).toBe('hidden auto');
      release();
    });
  }

  it("without CSS.supports (a test shim's CSS), the lock pads instead of throwing (UI SDK c3710879)", () => {
    scrollbar(15);
    const supports = CSS.supports;
    Object.defineProperty(CSS, 'supports', { value: undefined, configurable: true });
    try {
      const release = lockScroll();
      expect(root.style.paddingRight).toBe('15px');
      release();
    } finally {
      Object.defineProperty(CSS, 'supports', { value: supports, configurable: true });
    }
  });

  it('overlay scrollbars: no gutter and no padding', () => {
    scrollbar(0);
    gutterSupport(true);
    const release = lockScroll();
    expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('');
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('');
    release();
  });

  // UI SDK 64223f12 test/scroll-lock-gutter.test.ts (c8bb0c57).
  it('a page without a scrollbar gutter never gets --scrollbar-width', () => {
    scrollbar(0);
    const release = lockScroll();
    expect(root.style.overflow).toBe('hidden');
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('');
    release();
    expect(root.getAttribute('style') ?? '').toBe('');
  });

  it("a classic scrollbar's width is written for fixed elements, and removed on release", () => {
    scrollbar(15);
    const release = lockScroll();
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('15px');
    release();
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('');
  });

  it('measureScrollerEarly: the lock in the same task uses the early reading', () => {
    scrollbar(15);
    gutterSupport(true);
    measureScrollerEarly(document);
    scrollbar(0);
    const release = lockScroll();
    expect(root.style.getPropertyValue('--scrollbar-width')).toBe('15px');
    release();
  });

  it('on iOS, guards touch on the modal instead of fixing the body (OB-M1)', () => {
    rs.spyOn(navigator, 'platform', 'get').mockReturnValue('iPhone');
    const modal = el();
    const release = lockScroll(document, modal);
    expect(modal.hasAttribute('data-scroll-guard')).toBe(true);
    expect(document.body.style.position).toBe('');
    const page = el();
    page.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [] }));
    const move = new TouchEvent('touchmove', { bubbles: true, cancelable: true });
    page.dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    release();
    expect(modal.hasAttribute('data-scroll-guard')).toBe(false);
    const after = new TouchEvent('touchmove', { bubbles: true, cancelable: true });
    page.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it('off iOS, no touch guard', () => {
    rs.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    const modal = el();
    const release = lockScroll(document, modal);
    expect(modal.hasAttribute('data-scroll-guard')).toBe(false);
    release();
  });
});

describe('inertOutside', () => {
  it('makes page siblings inert, not the portal, live regions, announcers or persistent layers', () => {
    const page = el();
    const portal = el();
    const content = el(portal);
    const live = el();
    live.setAttribute('aria-live', 'polite');
    const off = el();
    off.setAttribute('aria-live', 'off');
    const announcer = el();
    announcer.setAttribute('data-announcer', 'polite');
    const toasts = el();
    const unbind = bindPersistentLayer(toasts);
    const release = inertOutside([content]);
    expect(inert(page)).toBe(true);
    expect(inert(off)).toBe(true);
    expect(inert(portal)).toBe(false);
    expect(inert(content)).toBe(false);
    expect(inert(live)).toBe(false);
    expect(inert(announcer)).toBe(false);
    expect(inert(toasts)).toBe(false);
    release();
    release();
    expect(inert(page)).toBe(false);
    expect(document.querySelector('[inert]')).toBeNull();
    unbind();
  });

  it('makes siblings inert along the whole ancestor path, through shadow roots', () => {
    const host = el();
    const shadow = host.attachShadow({ mode: 'open' });
    const beside = shadow.appendChild(document.createElement('div'));
    const wrap = shadow.appendChild(document.createElement('div'));
    const content = wrap.appendChild(document.createElement('div'));
    const cousin = wrap.appendChild(document.createElement('div'));
    const page = el();
    const release = inertOutside([content]);
    expect([inert(beside), inert(cousin), inert(page)]).toEqual([true, true, true]);
    expect([inert(host), inert(wrap), inert(content)]).toEqual([false, false, false]);
    release();
    expect([inert(beside), inert(cousin), inert(page)]).toEqual([false, false, false]);
  });

  it('two overlapping calls keep a shared sibling inert until both release', () => {
    const page = el();
    const first = inertOutside([el()]);
    const second = inertOutside([el()]);
    first();
    expect(inert(page)).toBe(true);
    second();
    expect(inert(page)).toBe(false);
  });

  it('leaves an element that was already inert alone', () => {
    const page = el();
    page.setAttribute('inert', '');
    inertOutside([el()])();
    expect(inert(page)).toBe(true);
  });

  it('keep() after the freeze frees a popover branch; its release restores it', () => {
    const content = el();
    const portal = el();
    const popover = el(portal);
    const freeze = inertOutside([content]);
    expect(inert(portal)).toBe(true);
    const unkeep = freeze.keep(popover);
    expect(inert(portal)).toBe(false);
    unkeep();
    expect(inert(portal)).toBe(true);
    freeze();
    expect(inert(portal)).toBe(false);
    expect(freeze.keep(popover)()).toBeUndefined();
    expect(inert(portal)).toBe(false);
  });

  it('a persistent layer bound after the freeze is kept through the modal layer, and restored on unbind', () => {
    const content = el();
    const region = el();
    const freeze = inertOutside([content]);
    layers.push(
      pushLayer({
        preset: 'dialog',
        element: content,
        modal: () => true,
        keep: freeze.keep,
        onDismiss: () => undefined,
      }),
    );
    expect(inert(region)).toBe(true);
    const unbind = bindPersistentLayer(region);
    expect(inert(region)).toBe(false);
    unbind();
    expect(inert(region)).toBe(true);
    freeze();
    expect(inert(region)).toBe(false);
  });

  it('writes no aria-hidden, data-aria-hidden, data-inert, data-scroll-lock or body pointer-events', () => {
    scrollbar(15);
    const content = el();
    el();
    const unlock = lockScroll(document, content);
    const freeze = inertOutside([content]);
    const marks = '[aria-hidden],[data-aria-hidden],[data-inert],[data-scroll-lock]';
    expect(document.querySelectorAll(marks)).toHaveLength(0);
    expect(root.hasAttribute('data-scroll-lock')).toBe(false);
    expect(document.body.style.pointerEvents).toBe('');
    freeze();
    unlock();
  });
});

// UI SDK `test/scroll-lock-tap.test.ts` (7d2667b0).
describe('scroll lock tap (UI SDK)', () => {
  let release: () => void = () => undefined;
  let button: HTMLButtonElement;
  let clicks = 0;

  function setup() {
    rs.spyOn(navigator, 'platform', 'get').mockReturnValue('iPad');
    const dialog = el(document.body, 'dialog');
    button = ofType(el(dialog, 'button'), HTMLButtonElement);
    clicks = 0;
    button.addEventListener('click', () => clicks++);
    release = lockScroll(document, dialog);
  }

  afterEach(() => release());

  function touch(type: string, y: number, target: Element = button) {
    const point = { clientX: 10, clientY: y };
    const event = Object.assign(
      new Event(type, { bubbles: true, cancelable: true, composed: true }),
      type === 'touchend'
        ? { touches: [], changedTouches: [point] }
        : { touches: [point], changedTouches: [point] },
    );
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it("on iOS, a tap that wobbles on a modal's button still clicks once", () => {
    setup();
    touch('touchstart', 10);
    expect(touch('touchmove', 12)).toBe(true);
    expect(touch('touchend', 12)).toBe(true);
    expect(clicks).toBe(1);
  });

  it("on iOS, a drag on a modal's button is stopped and doesn't click", () => {
    setup();
    touch('touchstart', 10);
    expect(touch('touchmove', 12)).toBe(true);
    expect(touch('touchmove', 40)).toBe(true);
    expect(touch('touchend', 40)).toBe(false);
    expect(clicks).toBe(0);
  });

  it("on iOS, a tap that doesn't move is left to the browser", () => {
    setup();
    touch('touchstart', 10);
    expect(touch('touchend', 10)).toBe(false);
    expect(clicks).toBe(0);
  });

  it('on iOS, a wobbling tap clicks once with two modals open', () => {
    setup();
    const releaseInner = lockScroll(document, ofType(button.parentElement, HTMLElement));
    touch('touchstart', 10);
    touch('touchmove', 12);
    expect(touch('touchend', 12)).toBe(true);
    expect(clicks).toBe(1);
    releaseInner();
  });

  it("on iOS, a wobbling tap on an icon in a modal's button still clicks", () => {
    setup();
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    button.append(icon);
    touch('touchstart', 10, icon);
    touch('touchmove', 12, icon);
    expect(touch('touchend', 12, icon)).toBe(true);
    expect(clicks).toBe(1);
  });

  // f06c87f2.
  it('on iOS, a modal in a shadow root scrolls by touch and its wobbling taps click', () => {
    rs.spyOn(navigator, 'platform', 'get').mockReturnValue('iPad');
    clicks = 0;
    const host = el();
    const shadow = host.attachShadow({ mode: 'open' });
    const dialog = shadow.appendChild(document.createElement('dialog'));
    const scroller = dialog.appendChild(document.createElement('div'));
    scroller.style.overflowY = 'auto';
    Object.defineProperties(scroller, {
      scrollHeight: { value: 500 },
      clientHeight: { value: 100 },
    });
    const text = scroller.appendChild(document.createElement('p'));
    const close = dialog.appendChild(document.createElement('button'));
    close.addEventListener('click', () => clicks++);
    release = lockScroll(document, dialog);
    touch('touchstart', 10, text);
    expect(touch('touchmove', 40, text)).toBe(false);
    touch('touchend', 40, text);
    touch('touchstart', 10, close);
    touch('touchmove', 12, close);
    expect(touch('touchend', 12, close)).toBe(true);
    expect(clicks).toBe(1);
  });
});

// UI SDK `test/style-nonce.test.ts` (71786c7d). Ours prepends each style, so the rewritten one
// keeps its place before the earlier one.
describe('style nonce (UI SDK)', () => {
  const rule = 'a { color: red }';

  function addTag(doc: Document) {
    const meta = doc.createElement('meta');
    meta.setAttribute('property', 'csp-nonce');
    meta.setAttribute('nonce', 'late');
    doc.head.prepend(meta);
  }

  it('a style takes the nonce of a tag written after an earlier style', () => {
    const doc = document.implementation.createHTMLDocument();
    writeStyle(doc, 'wds-test-before', rule);
    addTag(doc);
    writeStyle(doc, 'wds-test-after', rule);
    const nonceOf = (id: string) => ofType(doc.getElementById(id), HTMLStyleElement).nonce;
    expect(nonceOf('wds-test-before')).toBe('');
    expect(nonceOf('wds-test-after')).toBe('late');
  });

  it('a style written again after a late tag takes its nonce in place', () => {
    const doc = document.implementation.createHTMLDocument();
    writeStyle(doc, 'wds-test-first', rule);
    writeStyle(doc, 'wds-test', rule);
    addTag(doc);
    writeStyle(doc, 'wds-test', rule);
    const styles = doc.head.querySelectorAll<HTMLStyleElement>('style#wds-test');
    expect(styles).toHaveLength(1);
    expect(styles[0]?.nonce).toBe('late');
    expect(styles[0]?.textContent).toBe(rule);
    expect(styles[0]?.nextElementSibling?.id).toBe('wds-test-first');
  });
});

// UI SDK `test/modal-page-inert.test.ts` (0c63e51e), through the `inert` attribute: jsdom has no
// property. Its exit-animation case is left out: our presence writes no `inert` on exit.
describe('modal page inert (UI SDK)', () => {
  function page() {
    const main = el(document.body, 'main');
    el(main, 'p').setAttribute('aria-live', 'polite');
    const strip = el(main);
    const dialog = el();
    return { strip, dialog };
  }

  it('an inert the page writes while a modal is open stays after it closes', () => {
    const { strip, dialog } = page();
    const release = inertOutside([dialog]);
    expect(inert(strip)).toBe(true);
    strip.setAttribute('inert', '');
    release();
    expect(inert(strip)).toBe(true);
  });

  it("the page's inert stays when another modal releases last", () => {
    const { strip, dialog } = page();
    const other = el();
    const first = inertOutside([dialog]);
    const second = inertOutside([dialog, other]);
    strip.setAttribute('inert', '');
    first();
    second();
    expect(inert(strip)).toBe(true);
  });

  it('without a write from the page, the modal gives its inert back', () => {
    const { strip, dialog } = page();
    inertOutside([dialog])();
    expect(inert(strip)).toBe(false);
  });

  it('an inert the page clears while a modal is open stays cleared', () => {
    const { strip, dialog } = page();
    const release = inertOutside([dialog]);
    strip.removeAttribute('inert');
    release();
    expect(inert(strip)).toBe(false);
  });

  it("a modal doesn't release an element that was inert when it opened", () => {
    const { strip, dialog } = page();
    strip.setAttribute('inert', '');
    const first = inertOutside([dialog]);
    strip.removeAttribute('inert');
    const second = inertOutside([dialog]);
    first();
    expect(inert(strip)).toBe(true);
    second();
    expect(inert(strip)).toBe(false);
  });

  // 1b96213e.
  it('an element the modal made inert is freed when it moves into the modal', async () => {
    const { strip, dialog } = page();
    const owned = el(strip, 'button');
    owned.setAttribute('inert', '');
    const release = inertOutside([dialog]);
    expect(inert(strip)).toBe(true);
    dialog.append(strip);
    await Promise.resolve();
    expect(inert(strip)).toBe(false);
    expect(inert(owned)).toBe(true);
    release();
    expect(inert(strip)).toBe(false);
    expect(inert(owned)).toBe(true);
  });

  it('an element moved back out of the open modal is inert again', async () => {
    const { strip, dialog } = page();
    const release = inertOutside([dialog]);
    const home = ofType(strip.parentElement, HTMLElement);
    dialog.append(strip);
    await Promise.resolve();
    expect(inert(strip)).toBe(false);
    home.append(strip);
    await Promise.resolve();
    expect(inert(strip)).toBe(true);
    release();
    expect(inert(strip)).toBe(false);
  });

  // fff7a4b9 (`create-popup.test.ts`), through `inertOutside`. Ours: no calendar heading exempted,
  // as our calendar's heading isn't live.
  it('a modal makes a quiet output and a quiet status inert', () => {
    const output = el(document.body, 'output');
    output.setAttribute('role', 'status');
    output.setAttribute('aria-live', 'off');
    const status = el();
    status.setAttribute('role', 'status');
    const release = inertOutside([el()]);
    expect(inert(output)).toBe(true);
    expect(inert(status)).toBe(false);
    release();
  });
});
