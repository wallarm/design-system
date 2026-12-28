import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { defined } from '../../tests/dom';
import { holdToRepeat } from './repeat';

const press = (el: Element, init: PointerEventInit = {}) =>
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, ...init }));

describe('holdToRepeat', () => {
  let button: HTMLButtonElement;
  beforeEach(() => {
    rs.useFakeTimers();
    button = document.createElement('button');
    document.body.append(button);
  });
  afterEach(() => {
    rs.useRealTimers();
    button.remove();
  });

  it('steps on the press, then after the delay every interval, until release', () => {
    const step = rs.fn((_event: Event) => true);
    const unbind = holdToRepeat(button, step, { delay: 300, interval: 50 });
    press(button);
    expect(step).toHaveBeenCalledTimes(1);
    expect(defined(step.mock.calls[0], 'the first step')[0].type).toBe('pointerdown');
    rs.advanceTimersByTime(349);
    expect(step).toHaveBeenCalledTimes(1);
    rs.advanceTimersByTime(1);
    expect(step).toHaveBeenCalledTimes(2);
    rs.advanceTimersByTime(100);
    expect(step).toHaveBeenCalledTimes(4);
    document.dispatchEvent(new PointerEvent('pointerup'));
    rs.advanceTimersByTime(500);
    expect(step).toHaveBeenCalledTimes(4);
    unbind();
  });

  it('stops on pointerleave and pointercancel', () => {
    const step = rs.fn(() => true);
    const unbind = holdToRepeat(button, step, { delay: 300, interval: 50 });
    press(button);
    rs.advanceTimersByTime(360);
    button.dispatchEvent(new PointerEvent('pointerleave'));
    rs.advanceTimersByTime(500);
    expect(step).toHaveBeenCalledTimes(2);
    press(button);
    document.dispatchEvent(new PointerEvent('pointercancel'));
    rs.advanceTimersByTime(500);
    expect(step).toHaveBeenCalledTimes(3);
    unbind();
  });

  it('a step that returns false stops it; a refused first step never starts the timer', () => {
    let left = 3;
    const step = rs.fn(() => --left > 0);
    const unbind = holdToRepeat(button, step, { delay: 300, interval: 50 });
    press(button);
    rs.advanceTimersByTime(1000);
    expect(step).toHaveBeenCalledTimes(3);
    const refused = rs.fn(() => false);
    const unbindRefused = holdToRepeat(button, refused);
    press(button);
    rs.advanceTimersByTime(1000);
    expect(refused).toHaveBeenCalledTimes(1);
    unbind();
    unbindRefused();
  });

  it('ignores a secondary button', () => {
    const step = rs.fn(() => true);
    const unbind = holdToRepeat(button, step);
    press(button, { button: 2 });
    expect(step).not.toHaveBeenCalled();
    unbind();
  });

  it('the cleanup clears a running hold and the listener', () => {
    const step = rs.fn(() => true);
    const unbind = holdToRepeat(button, step, { delay: 300, interval: 50 });
    press(button);
    rs.advanceTimersByTime(360);
    unbind();
    rs.advanceTimersByTime(1000);
    expect(step).toHaveBeenCalledTimes(2);
    expect(rs.getTimerCount()).toBe(0);
    press(button);
    expect(step).toHaveBeenCalledTimes(2);
  });
});
