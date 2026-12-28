import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { defined } from '../../tests/dom';
import { animates, whenExitEnds } from './presence';

function element(animationName = 'fade') {
  const el = document.body.appendChild(document.createElement('div'));
  el.style.animationName = animationName;
  el.appendChild(document.createElement('span'));
  return el;
}
const fire = (target: Element, type: 'animationend' | 'animationcancel', animationName?: string) =>
  target.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { animationName }));

afterEach(() => document.body.replaceChildren());

describe('presence', () => {
  it('animates reads the running animation name', () => {
    expect(animates(element())).toBe(true);
    expect(animates(element('none'))).toBe(false);
    expect(animates(element(''))).toBe(false);
  });

  it('whenExitEnds calls done at once when nothing animates', () => {
    const done = rs.fn();
    whenExitEnds(element('none'), done);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('waits for animationend on el, ignores bubbling from children', () => {
    const el = element();
    const done = rs.fn();
    whenExitEnds(el, done);
    expect(done).not.toHaveBeenCalled();
    fire(defined(el.firstElementChild, 'the child'), 'animationend');
    expect(done).not.toHaveBeenCalled();
    fire(el, 'animationend');
    fire(el, 'animationend');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('animationcancel with another animation running does not end', () => {
    const el = element();
    const done = rs.fn();
    whenExitEnds(el, done);
    fire(el, 'animationcancel');
    expect(done).not.toHaveBeenCalled();
    // Cancelled for good (reduced motion switched it off).
    el.style.animationName = 'none';
    fire(el, 'animationcancel');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('animationcancel of the running animation ends (el or an ancestor hidden mid-exit)', () => {
    const el = element('a, fade');
    const done = rs.fn();
    whenExitEnds(el, done);
    fire(el, 'animationcancel', 'open');
    expect(done).not.toHaveBeenCalled();
    fire(el, 'animationcancel', 'fade');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('cancel() stops done', () => {
    const el = element();
    const done = rs.fn();
    whenExitEnds(el, done)();
    fire(el, 'animationend');
    expect(done).not.toHaveBeenCalled();
  });
});
