import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';

import { autoPosition, resolvePlacement } from './position';

// A list of boxes, as `getClientRects` gives them.
class Rects implements DOMRectList {
  [index: number]: DOMRect;
  constructor(private readonly list: DOMRect[]) {
    for (const [index, rect] of list.entries()) this[index] = rect;
  }
  get length() {
    return this.list.length;
  }
  item(index: number) {
    return this.list[index] ?? null;
  }
  [Symbol.iterator]() {
    return this.list[Symbol.iterator]();
  }
}

const settle = () => new Promise(resolve => setTimeout(resolve));

let reference: HTMLElement;
let floating: HTMLElement;
let content: HTMLElement;
let stop: (() => void) | undefined;

function rect(el: HTMLElement, x: number, y: number, width: number, height: number) {
  el.getBoundingClientRect = () => DOMRect.fromRect({ x, y, width, height });
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: width });
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: height });
}

function viewport(width: number, height: number) {
  const html = document.documentElement;
  Object.defineProperty(html, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(html, 'clientHeight', { configurable: true, value: height });
}

beforeEach(() => {
  viewport(1000, 800);
  reference = document.body.appendChild(document.createElement('button'));
  floating = document.body.appendChild(document.createElement('div'));
  content = floating.appendChild(document.createElement('div'));
  content.setAttribute('data-floating-content', '');
  rect(reference, 100, 100, 40, 20);
  rect(floating, 0, 0, 80, 30);
});

afterEach(() => {
  stop?.();
  document.body.replaceChildren();
});

const xy = () => [floating.style.getPropertyValue('--x'), floating.style.getPropertyValue('--y')];

describe('autoPosition', () => {
  it('writes the position and data-side for bottom placement, like Zag', async () => {
    stop = autoPosition(reference, floating);
    await settle();
    expect(xy()).toEqual(['80px', '128px']);
    expect(floating.style.position).toBe('absolute');
    expect(floating.style.translate).toBe('var(--x) var(--y)');
    expect(floating.style.transform).toBe('');
    expect(floating.style.minWidth).toBe('max-content');
    for (const el of [floating, content]) {
      expect(el.getAttribute('data-side')).toBe('bottom');
      expect(el.getAttribute('data-align')).toBe('center');
    }
  });

  it('an inline side follows the direction', async () => {
    expect(resolvePlacement('inline-start-end', false)).toBe('left-end');
    expect(resolvePlacement('inline-start', true)).toBe('right');
    expect(resolvePlacement('bottom-start', true)).toBe('bottom-start');

    floating.style.direction = 'rtl';
    stop = autoPosition(reference, floating, { placement: 'inline-end-start' });
    await settle();
    expect(content.getAttribute('data-side')).toBe('left');
    expect(content.getAttribute('data-placement')).toBe('left-start');
  });

  it('writes data-align from the placement', async () => {
    stop = autoPosition(reference, floating, { placement: 'right-start' });
    await settle();
    expect(xy()).toEqual(['148px', '100px']);
    expect(content.getAttribute('data-side')).toBe('right');
    expect(content.getAttribute('data-align')).toBe('start');
    // Zag's content carries the whole placement too (DS classes read `data-[placement=top]`).
    expect(content.getAttribute('data-placement')).toBe('right-start');
  });

  // Measured on Ark: Popover { gutter: 8, offset: { mainAxis: 12 } } sits 12px off its
  // trigger and Tooltip { offset: { mainAxis: 6 } } 6px, so mainAxis replaces the gutter.
  it('offset.mainAxis replaces the gutter', async () => {
    stop = autoPosition(reference, floating, { gutter: 8, offset: { mainAxis: 12 } });
    await settle();
    expect(xy()).toEqual(['80px', '132px']);
    expect(floating.style.getPropertyValue('--transform-origin')).toBe('40px -12px');
  });

  it('flips to top when there is no room below', async () => {
    rect(reference, 100, 760, 40, 20);
    stop = autoPosition(reference, floating);
    await settle();
    expect(xy()).toEqual(['80px', '722px']);
    expect(content.getAttribute('data-side')).toBe('top');
    expect(floating.style.getPropertyValue('--transform-origin')).toBe('40px calc(100% + 8px)');
  });

  it('stays on its side with flip: false', async () => {
    rect(reference, 100, 760, 40, 20);
    stop = autoPosition(reference, floating, { flip: false });
    await settle();
    expect(content.getAttribute('data-side')).toBe('bottom');
  });

  it('writes the size variables, inside overflowPadding', async () => {
    stop = autoPosition(reference, floating, { overflowPadding: 10 });
    await settle();
    expect(floating.style.getPropertyValue('--reference-width')).toBe('40px');
    expect(floating.style.getPropertyValue('--reference-height')).toBe('20px');
    expect(floating.style.getPropertyValue('--available-width')).toBe('980px');
    expect(floating.style.getPropertyValue('--available-height')).toBe('662px');
  });

  it('sameWidth sizes the floating element to the reference', async () => {
    stop = autoPosition(reference, floating, { sameWidth: true });
    await settle();
    expect(floating.style.width).toBe('var(--reference-width)');
    expect(floating.style.minWidth).toBe('');
  });

  it('stop() detaches listeners', async () => {
    stop = autoPosition(reference, floating);
    await settle();
    stop();
    rect(reference, 100, 300, 40, 20);
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(xy()).toEqual(['80px', '128px']);
  });

  it('follows a window resize until stopped', async () => {
    stop = autoPosition(reference, floating);
    await settle();
    rect(reference, 100, 300, 40, 20);
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(xy()).toEqual(['80px', '328px']);
  });

  it('copies the content z-index to the floating element, like Zag', async () => {
    content.style.zIndex = '70';
    stop = autoPosition(reference, floating);
    await settle();
    expect(floating.style.getPropertyValue('--z-index')).toBe('70');
    expect(floating.style.zIndex).toBe('var(--z-index)');
  });

  it('onUpdate gets the placement and the reference rect after each compute', async () => {
    const calls: unknown[] = [];
    stop = autoPosition(reference, floating, {
      placement: 'top',
      onUpdate: info => calls.push(info),
    });
    await settle();
    expect(calls).toEqual([
      { placement: 'top', reference: { x: 100, y: 100, width: 40, height: 20 } },
    ]);
  });

  // UI SDK `position-anchor-hidden`: a placed popup whose anchor stops rendering asks to close
  // once, and stays where it was; an anchor never seen rendering (jsdom) asks nothing.
  it('onAnchorHidden runs once when a rendered reference stops rendering', async () => {
    let boxes = 1;
    reference.getClientRects = () =>
      new Rects(Array.from({ length: boxes }, () => reference.getBoundingClientRect()));
    let hidden = 0;
    stop = autoPosition(reference, floating, { onAnchorHidden: () => hidden++ });
    await settle();
    const placed = xy();
    boxes = 0;
    rect(reference, 0, 0, 0, 0);
    window.dispatchEvent(new Event('resize'));
    await settle();
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(hidden).toBe(1);
    expect(xy()).toEqual(placed);
    boxes = 1;
    rect(reference, 100, 100, 40, 20);
    window.dispatchEvent(new Event('resize'));
    await settle();
    boxes = 0;
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(hidden).toBe(2);
  });

  it('onAnchorHidden never runs for a reference that never rendered, or left the page', async () => {
    let hidden = 0;
    stop = autoPosition(reference, floating, { onAnchorHidden: () => hidden++ });
    await settle();
    reference.remove();
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(hidden).toBe(0);
  });
});
