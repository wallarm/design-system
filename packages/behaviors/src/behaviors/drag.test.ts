// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The threshold-capture case is UI SDK's (packages/core/test/drag-session.test.ts, 7bb89c29);
// the rest are ours.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { userEvent } from '@testing-library/user-event';
import {
  type BindDragOptions,
  bindDrag,
  createDragSession,
  dragThreshold,
  isDrag,
  type PointerSample,
} from './drag';

function pointer(type: string, init: PointerEventInit = {}) {
  return new MouseEvent(type, { bubbles: true, cancelable: true, ...init }) as PointerEvent;
}
// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
function ev(type: string, init: { x?: number; y?: number; id?: number; buttons?: number } = {}) {
  const e = pointer(type, {
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    buttons: init.buttons ?? 1,
  });
  Object.assign(e, { pointerId: init.id ?? 1, pointerType: 'mouse', isPrimary: true });
  return e;
}

let el: HTMLElement;
let captured: boolean;
beforeEach(() => {
  rs.useFakeTimers();
  el = document.body.appendChild(document.createElement('div'));
  captured = false;
  el.setPointerCapture = () => {
    captured = true;
  };
  el.releasePointerCapture = () => {
    captured = false;
  };
  el.hasPointerCapture = () => captured;
});
afterEach(() => {
  rs.runAllTimers();
  rs.useRealTimers();
  document.body.replaceChildren();
});

const frame = () => rs.advanceTimersByTime(20);

function start(options: Partial<BindDragOptions> = {}) {
  const onMove = rs.fn();
  const onEnd = rs.fn();
  const stop = bindDrag(el, ev('pointerdown'), { onMove, onEnd, ...options });
  return { onMove, onEnd, stop };
}
const move = (x: number, y = 0, id = 1) => document.dispatchEvent(ev('pointermove', { x, y, id }));
const up = (x = 0) => document.dispatchEvent(ev('pointerup', { x, buttons: 0 }));

describe('bindDrag', () => {
  it('reports at most once per frame', () => {
    // The sample is one reused object, so copy it as it arrives.
    const seen: { x: number; movementX: number; locked: boolean }[] = [];
    const onMove = rs.fn((s: PointerSample) =>
      seen.push({ x: s.x, movementX: s.movementX, locked: s.locked }),
    );
    start({ onMove });
    move(5);
    move(9);
    expect(onMove).not.toHaveBeenCalled();
    frame();
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(seen[0]).toEqual({ x: 9, movementX: 9, locked: false });
    move(12);
    frame();
    expect(onMove).toHaveBeenCalledTimes(2);
    expect(seen[1]).toEqual({ x: 12, movementX: 3, locked: false });
  });

  it('coalesce: false reports every move as it comes', () => {
    const xs: number[] = [];
    const onMove = rs.fn((s: PointerSample) => xs.push(s.x));
    start({ onMove, coalesce: false });
    move(5);
    move(9);
    expect(xs).toEqual([5, 9]);
    frame();
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it('capture: false leaves the pointer uncaptured and still follows it on the document', () => {
    const { onMove, onEnd } = start({ capture: false, coalesce: false });
    expect(captured).toBe(false);
    move(5);
    up(5);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), false);
  });

  it('swallowClick: false lets the click after a drag through', () => {
    const onClick = rs.fn();
    document.addEventListener('click', onClick);
    start({ swallowClick: false });
    move(20);
    up(20);
    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    document.removeEventListener('click', onClick);
  });

  it('flushes the pending move before onEnd', () => {
    const { onMove, onEnd } = start();
    move(7);
    up(7);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), false);
  });

  it('short press stays a click', () => {
    const { onMove, onEnd } = start({ threshold: dragThreshold });
    const click = rs.fn();
    document.addEventListener('click', click);
    move(dragThreshold - 1, dragThreshold - 1);
    frame();
    up();
    document.dispatchEvent(pointer('click'));
    expect(onMove).not.toHaveBeenCalled();
    expect(click).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), false);
    document.removeEventListener('click', click);
  });

  it('drag swallows the release click', () => {
    start({ threshold: dragThreshold });
    const click = rs.fn();
    document.body.addEventListener('click', click);
    move(10);
    frame();
    up(10);
    document.body.dispatchEvent(pointer('click'));
    expect(click).not.toHaveBeenCalled();
    // The swallow lapses after the release's task, so a later click goes through.
    rs.runAllTimers();
    document.body.dispatchEvent(pointer('click'));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('pointercancel ends as canceled', () => {
    const { onEnd } = start();
    document.dispatchEvent(ev('pointercancel'));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });

  // Ours: an image or a link under the press would start the browser's own drag, and its
  // pointercancel would end ours after the first move.
  it("keeps the browser's own drag of an image or a link from starting", () => {
    const { stop } = start();
    const image = document.body.appendChild(document.createElement('img'));
    const native = new Event('dragstart', { bubbles: true, cancelable: true });
    image.dispatchEvent(native);
    expect(native.defaultPrevented).toBe(true);
    stop();
    const after = new Event('dragstart', { bubbles: true, cancelable: true });
    image.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it('capture lost ends the drag', () => {
    // The pointer left the window with no buttons down: the missed pointerup.
    const { onEnd } = start();
    document.dispatchEvent(ev('pointermove', { x: 4, buttons: 0 }));
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), false);
    expect(captured).toBe(false);
  });

  it('ignores other pointers', () => {
    const { onMove, onEnd } = start();
    move(5, 0, 2);
    document.dispatchEvent(ev('pointerup', { id: 2 }));
    frame();
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('cancelOnEscape ends as canceled and stops the key', () => {
    const { onEnd } = start({ cancelOnEscape: true });
    const outer = rs.fn();
    document.body.addEventListener('keydown', outer);
    const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    el.dispatchEvent(key);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
    expect(key.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
  });

  it('onStart returning false stops following', () => {
    const onStart = rs.fn(() => false);
    const { onMove, onEnd } = start({ threshold: dragThreshold, onStart });
    move(10);
    move(20);
    frame();
    up(20);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('cleanup mid-drag removes listeners', () => {
    const { onMove, onEnd, stop } = start();
    move(5);
    stop();
    move(9);
    frame();
    up(9);
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    expect(captured).toBe(false);
  });
});

describe('createDragSession', () => {
  it('runs one drag at a time and accepts again after the release', () => {
    const session = createDragSession();
    const down = ev('pointerdown');
    expect(session.accepts(down)).toBe(true);
    session.start(el, down, { onMove: rs.fn(), onEnd: rs.fn() });
    // A press of another kind, like a pen, leaves the running drag alone.
    const pen = Object.assign(ev('pointerdown', { id: 2 }), { pointerType: 'pen' });
    expect(session.accepts(pen)).toBe(false);
    // The same kind means the running one missed its release.
    expect(session.accepts(ev('pointerdown', { id: 3 }))).toBe(true);
    session.start(el, ev('pointerdown'), { onMove: rs.fn(), onEnd: rs.fn() });
    up();
    expect(session.accepts(ev('pointerdown'))).toBe(true);
  });

  it('ignores secondary buttons', () => {
    const e = ev('pointerdown');
    Object.defineProperty(e, 'button', { value: 2 });
    expect(createDragSession().accepts(e)).toBe(false);
  });

  it('destroy ends a running drag as canceled', () => {
    let destroy: () => void = () => undefined;
    const session = createDragSession(cleanup => {
      destroy = cleanup;
    });
    const onEnd = rs.fn();
    session.start(el, ev('pointerdown'), { onMove: rs.fn(), onEnd });
    destroy();
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });
});

describe('a drag that waits for its threshold', () => {
  it('a drag with a threshold captures the pointer once it starts, so a press that lifts first clicks what was pressed', () => {
    const drags = createDragSession();
    const setPointerCapture = rs.fn();
    el.setPointerCapture = setPointerCapture;
    const down = ev('pointerdown', { x: 0 });
    drags.accepts(down);
    drags.start(el, down, { threshold: 3, onMove: rs.fn(), onEnd: rs.fn() });
    move(2);
    expect(setPointerCapture).not.toHaveBeenCalled();
    move(4);
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    up();

    const slide = ev('pointerdown', { id: 2 });
    drags.accepts(slide);
    drags.start(el, slide, { onMove: rs.fn(), onEnd: rs.fn() });
    expect(setPointerCapture).toHaveBeenLastCalledWith(2);
  });

  it('a press that lifts before the threshold clicks the pressed child button', async () => {
    // user-event waits on real timers; the file's afterEach wants fake ones back.
    rs.useRealTimers();
    const original = HTMLElement.prototype.setPointerCapture;
    const setPointerCapture = rs.fn();
    HTMLElement.prototype.setPointerCapture = setPointerCapture;
    try {
      const node = document.body.appendChild(document.createElement('div'));
      const button = node.appendChild(document.createElement('button'));
      const onClick = rs.fn();
      button.addEventListener('click', onClick);
      node.addEventListener('pointerdown', event =>
        bindDrag(node, event, { threshold: 4, onMove: rs.fn(), onEnd: rs.fn() }),
      );
      await userEvent.setup().pointer([{ keys: '[MouseLeft]', target: button }]);
      expect(setPointerCapture).not.toHaveBeenCalled();
      expect(onClick).toHaveBeenCalledTimes(1);
    } finally {
      HTMLElement.prototype.setPointerCapture = original;
      rs.useFakeTimers();
    }
  });
});

describe('isDrag', () => {
  it('is true from dragThreshold on either axis', () => {
    expect(isDrag(dragThreshold - 1, 0)).toBe(false);
    expect(isDrag(0, -dragThreshold)).toBe(true);
  });
});
