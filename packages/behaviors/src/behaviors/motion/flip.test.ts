import { afterEach, expect, rs, test } from '@rstest/core';

import { createFlip } from './flip';

const at = (el: Element, top: number) => {
  el.getBoundingClientRect = () => new DOMRect(0, top, 100, 32);
};
// jsdom has no `animate` or `matchMedia`: each test puts in its own.
const stub = (target: object, key: string, value: unknown) =>
  Object.defineProperty(target, key, { value, configurable: true, writable: true });

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  Reflect.deleteProperty(window, 'matchMedia');
});

test('items that moved slide from their old box; ones that stayed and unknown keys do not', () => {
  const a = document.createElement('div');
  const b = document.createElement('div');
  const c = document.createElement('div');
  const animate = rs.fn(function (this: Element, _frames: Keyframe[], _timing: object) {
    return { cancel: () => undefined };
  });
  stub(HTMLElement.prototype, 'animate', animate);
  const flip = createFlip({ duration: 90 });
  at(a, 0);
  at(b, 40);
  at(c, 80);
  flip.snapshot([
    ['a', a],
    ['b', b],
  ]);

  // b moved above a; a remounted as a new element under the same key.
  const a2 = document.createElement('div');
  at(a2, 40);
  at(b, 0);
  flip.play([
    ['a', a2],
    ['b', b],
    ['c', c],
  ]);
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animate.mock.instances[0]).toBe(a2);
  expect(animate.mock.calls[0]?.[0]).toEqual([
    { transform: 'translate3d(0px, -40px, 0)' },
    { transform: 'none' },
  ]);
  expect(animate.mock.calls[1]?.[0]).toEqual([
    { transform: 'translate3d(0px, 40px, 0)' },
    { transform: 'none' },
  ]);
  expect(animate.mock.calls[0]?.[1]).toMatchObject({ duration: 90 });

  // The snapshot is spent: playing again does nothing.
  flip.play([['b', b]]);
  expect(animate).toHaveBeenCalledTimes(2);
});

test('reduced motion: nothing animates', () => {
  const animate = rs.fn();
  stub(HTMLElement.prototype, 'animate', animate);
  stub(window, 'matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
  const el = document.createElement('div');
  const flip = createFlip();
  at(el, 0);
  flip.snapshot([['a', el]]);
  at(el, 40);
  flip.play([['a', el]]);
  expect(animate).not.toHaveBeenCalled();
});
