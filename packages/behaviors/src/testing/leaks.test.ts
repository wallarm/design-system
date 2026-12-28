import { afterEach, beforeEach, expect, it, rs } from '@rstest/core';

import { pushLayer } from '../behaviors/popups-and-layers/layers';
import { leaked, trackLeaks } from './leaks';

let track: ReturnType<typeof trackLeaks>;
beforeEach(() => {
  track = trackLeaks();
});
afterEach(() => track.restore());

const during = (run: () => void) => {
  const before = track.read();
  run();
  return leaked(before, track.read());
};
const noop = () => undefined;

it('reports a listener that was added and not removed', () => {
  expect(during(() => window.addEventListener('keydown', noop))).toEqual(['window keydown: +1']);
  expect(during(() => window.removeEventListener('keydown', noop))).toEqual([]);
  expect(track.read().listeners).toEqual({});
});

it('leaves out a listener its AbortSignal removed', () => {
  const gone = new AbortController();
  gone.abort();
  expect(
    during(() => {
      const controller = new AbortController();
      document.addEventListener('keydown', noop, { signal: controller.signal });
      controller.abort();
      document.addEventListener('keydown', noop, { signal: gone.signal });
    }),
  ).toEqual([]);
});

it('leaves out a `once` listener that fired, and still calls it', () => {
  const listener = rs.fn();
  expect(
    during(() => {
      window.addEventListener('resize', listener, { once: true });
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('resize'));
    }),
  ).toEqual([]);
  expect(listener).toHaveBeenCalledTimes(1);
});

it('takes `null` options, as the DOM does', () => {
  // The DOM's types leave `null` out, so it's passed as an untyped caller would.
  expect(
    during(() => {
      Reflect.apply(document.addEventListener, document, ['keydown', noop, null]);
    }),
  ).toEqual(['document keydown: +1']);
  Reflect.apply(document.removeEventListener, document, ['keydown', noop, null]);
  expect(track.read().listeners).toEqual({});
});

it('counts the same listener once, and a capturing one apart', () => {
  expect(
    during(() => {
      document.addEventListener('click', noop);
      document.addEventListener('click', noop, { passive: true });
    }),
  ).toEqual(['document click: +1']);
  expect(during(() => document.addEventListener('click', noop, true))).toEqual([
    'document click: +1',
  ]);
  document.removeEventListener('click', noop);
  document.removeEventListener('click', noop, { capture: true });
  expect(track.read().listeners).toEqual({});
});

it('reports a layer left open, not one that was removed', () => {
  const options = {
    preset: 'popover' as const,
    element: document.createElement('div'),
    onDismiss: noop,
  };
  expect(during(() => pushLayer(options).remove())).toEqual([]);
  let layer: ReturnType<typeof pushLayer> | undefined;
  expect(
    during(() => {
      layer = pushLayer(options);
    }),
  ).toContain('layers: +1');
  layer?.remove();
});

it('reports a frame until it runs or is canceled', async () => {
  let canceled = 0;
  const ran = rs.fn();
  expect(
    during(() => {
      canceled = requestAnimationFrame(noop);
      requestAnimationFrame(ran);
    }),
  ).toEqual(['frames: +2']);
  cancelAnimationFrame(canceled);
  expect(track.read().frames).toBe(1);
  await new Promise(resolve => requestAnimationFrame(resolve));
  expect(ran).toHaveBeenCalledTimes(1);
  expect(track.read().frames).toBe(0);
});

it('reports an observer until it disconnects or has nothing left to observe', () => {
  const observer = new MutationObserver(noop);
  expect(
    during(() => {
      observer.observe(document.body, { childList: true });
      observer.observe(document.head, { childList: true });
    }),
  ).toEqual(['observers: +1']);
  observer.disconnect();
  expect(track.read().observers).toBe(0);
});

it('follows a ResizeObserver through unobserve', () => {
  const native = globalThis.ResizeObserver;
  // On the prototype, where trackLeaks wraps them; they do nothing.
  globalThis.ResizeObserver = class implements ResizeObserver {
    observe() {
      noop();
    }
    unobserve() {
      noop();
    }
    disconnect() {
      noop();
    }
  };
  const own = trackLeaks();
  const observer = new ResizeObserver(noop);
  observer.observe(document.body);
  observer.observe(document.head);
  observer.unobserve(document.body);
  expect(own.read().observers).toBe(1);
  observer.unobserve(document.head);
  expect(own.read().observers).toBe(0);
  own.restore();
  globalThis.ResizeObserver = native;
});

it('puts everything back on restore', () => {
  track.restore();
  const natives = () => [
    window.addEventListener,
    document.removeEventListener,
    window.requestAnimationFrame,
    MutationObserver.prototype.observe,
  ];
  const before = natives();
  const own = trackLeaks();
  expect(natives().some((fn, i) => fn === before[i])).toBe(false);
  own.restore();
  expect(natives()).toEqual(before);
  expect(Object.hasOwn(document, 'addEventListener')).toBe(false);
});
