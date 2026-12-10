// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// UI SDK's packages/core/test/drag-session.test.ts: the `createDragSession` cases and the
// `startOnMove` swipe. The cases on UI SDK's number input, slider, area and scrollbar are left
// out: those components here are ours, with their own tests; the threshold case is in drag.test.ts.
import { afterEach, describe, expect, test, rs as vi } from '@rstest/core';
import { createDragSession } from './drag';

const destroy: (() => void)[] = [];
afterEach(() => {
  destroy.splice(0).forEach(cleanup => cleanup());
  document.body.replaceChildren();
});

// Ours: jsdom has no PointerEvent, so a MouseEvent carrying the pointer fields.
const press = (type: string, init: PointerEventInit = {}) => {
  const { pointerId = 1, pointerType = 'touch', isPrimary = true, ...mouse } = init;
  return Object.assign(
    new MouseEvent(type, {
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      bubbles: true,
      ...mouse,
    }),
    { pointerId, pointerType, isPrimary },
  ) as unknown as PointerEvent;
};

function session() {
  const el = document.createElement('div');
  document.body.append(el);
  const drags = createDragSession(cleanup => destroy.push(cleanup));
  const drag = (down: PointerEvent, onStart?: () => boolean | void) => {
    const onEnd = vi.fn();
    if (!drags.accepts(down)) {
      return undefined;
    }
    drags.start(el, down, { onStart, onMove: () => undefined, onEnd });
    return onEnd;
  };
  return { drags, drag, el };
}

describe('createDragSession', () => {
  test('ignores a second finger while one drags, and takes the next press once it lifts', () => {
    const { drag } = session();
    const first = drag(press('pointerdown'))!;
    expect(drag(press('pointerdown', { pointerId: 2, isPrimary: false }))).toBeUndefined();
    document.dispatchEvent(press('pointerup'));
    expect(first).toHaveBeenCalledWith(expect.anything(), false);
    expect(drag(press('pointerdown', { pointerId: 3 }))).toBeDefined();
  });

  test('ignores a press with another button', () => {
    const { drag } = session();
    expect(drag(press('pointerdown', { pointerType: 'mouse', button: 2 }))).toBeUndefined();
  });

  test('ends a drag as canceled when its component goes away', () => {
    const { drag } = session();
    const onEnd = drag(press('pointerdown'))!;
    destroy.splice(0).forEach(cleanup => cleanup());
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
    // The pointer no longer reaches it.
    document.dispatchEvent(press('pointerup'));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test('ends a drag as canceled through cancel', () => {
    const { drags, drag } = session();
    const onEnd = drag(press('pointerdown'))!;
    drags.cancel();
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });

  test('a drag that refuses to start leaves the way clear for the next press', () => {
    const { drag } = session();
    drag(press('pointerdown', { pointerType: 'mouse' }), () => false);
    document.dispatchEvent(press('pointermove', { pointerType: 'mouse', clientX: 20 }));
    expect(drag(press('pointerdown', { pointerType: 'mouse', pointerId: 2 }))).toBeDefined();
  });

  test('a new press of the same kind ends a drag that missed its release', () => {
    const { drag } = session();
    const stale = drag(press('pointerdown', { pointerType: 'mouse' }))!;
    const next = drag(press('pointerdown', { pointerType: 'mouse', pointerId: 2 }));
    expect(stale).toHaveBeenCalledWith(expect.anything(), true);
    expect(next).toBeDefined();
  });

  test('a press that lifts before startOnMove picks is a tap, and nothing starts', () => {
    const { drags, el } = session();
    const onTap = vi.fn();
    const onEnd = vi.fn();
    const down = press('pointerdown');
    drags.accepts(down);
    drags.startOnMove(el, down, {
      pick: () => undefined,
      onTap,
      onMove: () => undefined,
      onEnd,
    });
    document.dispatchEvent(press('pointermove', { clientX: 4 }));
    document.dispatchEvent(press('pointerup'));
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
    expect(drags.accepts(press('pointerdown', { pointerId: 2 }))).toBe(true);
  });

  test('a press startOnMove lets go of, like a scroll, leaves the way clear for the next', () => {
    const { drags, el } = session();
    const onEnd = vi.fn();
    const down = press('pointerdown');
    drags.accepts(down);
    drags.startOnMove(el, down, { pick: () => false, onMove: () => undefined, onEnd });
    expect(drags.accepts(press('pointerdown', { pointerId: 2, isPrimary: false }))).toBe(false);
    document.dispatchEvent(press('pointermove', { clientY: 20 }));
    expect(onEnd).not.toHaveBeenCalled();
    expect(drags.accepts(press('pointerdown', { pointerId: 2 }))).toBe(true);
  });
});

// bindDrag's contract: a release after the pointer moved past `dragThreshold` swallows its click.
test('a swipe startOnMove picks swallows the click its release sends, like any drag', () => {
  const { drags, el } = session();
  const button = el.appendChild(document.createElement('button'));
  const clicked = vi.fn();
  button.addEventListener('click', clicked);
  const down = press('pointerdown', { pointerType: 'mouse', clientX: 0 });
  drags.accepts(down);
  drags.startOnMove(el, down, {
    pick: move => (Math.abs(move.clientX) < 8 ? undefined : true),
    onMove: () => undefined,
    onEnd: () => undefined,
  });
  document.dispatchEvent(press('pointermove', { pointerType: 'mouse', clientX: 10 }));
  document.dispatchEvent(press('pointerup', { pointerType: 'mouse', clientX: 11 }));
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(clicked).not.toHaveBeenCalled();
});
