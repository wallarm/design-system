import { describe, expect, it, rs } from '@rstest/core';

import { bindSizeHandle } from './sizeHandle';

const setup = (options: { min?: number; max?: number; fromEnd?: boolean } = {}) => {
  const el = document.createElement('div');
  document.body.append(el);
  let width = 200;
  const onCommit = rs.fn();
  const handle = bindSizeHandle(el, {
    value: () => width,
    min: () => options.min ?? 50,
    max: () => options.max ?? 400,
    fromEnd: () => !!options.fromEnd,
    onChange: next => {
      width = next;
    },
    onCommit,
  });
  const key = (k: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  return { el, handle, key, width: () => width, onCommit };
};

describe('bindSizeHandle', () => {
  it('is a focusable vertical separator with its value', () => {
    const { el } = setup();
    expect(el).toHaveAttribute('role', 'separator');
    expect(el).toHaveAttribute('aria-orientation', 'vertical');
    expect(el).toHaveAttribute('aria-valuenow', '200');
    expect(el).toHaveAttribute('aria-valuemin', '50');
    expect(el).toHaveAttribute('aria-valuemax', '400');
    expect(el.tabIndex).toBe(0);
  });

  it('the arrows move it by a step, Home and End go to the ends, each commits', () => {
    const { el, key, width, onCommit } = setup();
    key('ArrowRight');
    expect(width()).toBe(210);
    expect(el).toHaveAttribute('aria-valuenow', '210');
    key('ArrowLeft');
    key('ArrowLeft');
    expect(width()).toBe(190);
    key('Home');
    expect(width()).toBe(50);
    key('ArrowLeft');
    expect(width()).toBe(50);
    key('End');
    expect(width()).toBe(400);
    expect(onCommit).toHaveBeenLastCalledWith(400);
  });

  it('a box sized from its end grows with ArrowLeft', () => {
    const { key, width } = setup({ fromEnd: true });
    key('ArrowLeft');
    expect(width()).toBe(210);
  });

  it('disconnect takes the keys off', () => {
    const { key, width, handle } = setup();
    handle.disconnect();
    key('ArrowRight');
    expect(width()).toBe(200);
  });
});
