// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The createStickToBottom cases of UI SDK's packages/core/test/rebuilt-blocks.test.ts.
import { afterEach, describe, expect, test } from '@rstest/core';

import { createStickToBottom } from '../../index';
import { defined } from '../../tests/dom';

// The boxes of a row, as jsdom draws none.
class Rects implements DOMRectList {
  [index: number]: DOMRect;
  readonly length: number;
  constructor(private readonly rects: DOMRect[]) {
    this.length = rects.length;
    rects.forEach((rect, index) => {
      this[index] = rect;
    });
  }
  item(index: number) {
    return this.rects[index] ?? null;
  }
  [Symbol.iterator]() {
    return this.rects[Symbol.iterator]();
  }
}

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  document.body.innerHTML = '';
});

function scroller(height: number, contentHeight: () => number) {
  const el = document.createElement('div');
  let top = 0;
  Object.defineProperties(el, {
    clientHeight: { get: () => height },
    clientWidth: { get: () => 300 },
    scrollHeight: { get: () => Math.max(height, contentHeight()) },
    scrollTop: {
      get: () => top,
      set: (value: number) => {
        top = Math.max(0, Math.min(value, Math.max(0, contentHeight() - height)));
      },
    },
  });
  el.scrollTo = (options?: ScrollToOptions | number) => {
    if (typeof options === 'object') el.scrollTop = options.top ?? top;
  };
  document.body.append(el);
  return el;
}

describe('createStickToBottom', () => {
  test('starts at the end, stops following when scrolled up, and follows again from scrollToBottom', () => {
    const el = scroller(100, () => 500);
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    expect(el.scrollTop).toBe(400);
    // The reader scrolls up.
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -50 }));
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
    expect(log.get()).toMatchObject({ following: false, atBottom: false });
    log.scrollToBottom();
    expect(log.get().following).toBe(true);
    expect(el.scrollTop).toBe(400);
  });

  test('a key a field or a widget inside uses keeps following, and one for the scroller lets go', () => {
    const el = scroller(100, () => 500);
    const field = el.appendChild(document.createElement('input'));
    const widget = el.appendChild(document.createElement('div'));
    widget.addEventListener('keydown', event => event.preventDefault());
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    const press = (target: Element, key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press(field, 'ArrowUp');
    press(field, 'Home');
    press(widget, 'PageUp');
    expect(log.get().following).toBe(true);
    press(el, 'PageUp');
    expect(log.get().following).toBe(false);
  });

  test('content that pushes the end out of view while not following is unseen', async () => {
    let content = 500;
    const el = scroller(100, () => content);
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    log.release();
    expect(log.get()).toMatchObject({
      following: false,
      atBottom: true,
      unseen: false,
    });
    content = 600;
    el.append(document.createElement('p'));
    await Promise.resolve();
    expect(log.get()).toMatchObject({ atBottom: false, unseen: true });
  });

  test('rows removed or added above keep the rows in view still while not following', async () => {
    const el = scroller(100, () => el.children.length * 50);
    el.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    const row = () => {
      const p = document.createElement('p');
      p.getBoundingClientRect = () => {
        const top = [...el.children].indexOf(p) * 50 - el.scrollTop;
        return new DOMRect(0, top, 300, 50);
      };
      p.getClientRects = () => new Rects([p.getBoundingClientRect()]);
      return p;
    };
    for (let i = 0; i < 10; i++) {
      el.append(row());
    }
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -50 }));
    el.scrollTop = 220;
    el.dispatchEvent(new Event('scroll'));
    const first = el.children[4];
    defined(el.children[0], 'row').remove();
    defined(el.children[0], 'row').remove();
    el.append(row());
    await Promise.resolve();
    expect(el.scrollTop).toBe(120);
    expect(defined(first, 'first').getBoundingClientRect().top).toBe(-20);
    expect(log.get()).toMatchObject({ following: false, unseen: true });
    el.prepend(row());
    await Promise.resolve();
    expect(defined(first, 'first').getBoundingClientRect().top).toBe(-20);
    expect(log.get().unseen).toBe(true);
    // The page's own scroll as a row arrives stays where it went.
    el.scrollTop = 50;
    el.append(row());
    await Promise.resolve();
    expect(el.scrollTop).toBe(50);
    // Near the end, rows going above pull the scroll position back first.
    el.scrollTop = 370;
    el.dispatchEvent(new Event('scroll'));
    const last = el.children[8];
    defined(el.children[0], 'row').remove();
    defined(el.children[0], 'row').remove();
    // The browser clamps to the shorter content.
    // biome-ignore lint/correctness/noSelfAssign: the fake scroller's setter clamps, as a browser does (upstream's line)
    el.scrollTop = el.scrollTop;
    expect(el.scrollTop).toBe(350);
    await Promise.resolve();
    expect(el.scrollTop).toBe(270);
    expect(defined(last, 'last').getBoundingClientRect().top).toBe(30);
  });

  test("rows in a wrapper, like Scroll Area's content, stay still when rows above them go", async () => {
    const content = document.createElement('div');
    const el = scroller(100, () => content.children.length * 50);
    el.append(content);
    el.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    const row = () => {
      const p = document.createElement('p');
      p.getBoundingClientRect = () => {
        const top = [...content.children].indexOf(p) * 50 - el.scrollTop;
        return new DOMRect(0, top, 300, 50);
      };
      p.getClientRects = () => new Rects([p.getBoundingClientRect()]);
      return p;
    };
    for (let i = 0; i < 10; i++) {
      content.append(row());
    }
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -50 }));
    el.scrollTop = 220;
    el.dispatchEvent(new Event('scroll'));
    const first = content.children[4];
    defined(content.children[0], 'row').remove();
    defined(content.children[0], 'row').remove();
    content.append(row());
    await Promise.resolve();
    expect(el.scrollTop).toBe(120);
    expect(defined(first, 'first').getBoundingClientRect().top).toBe(-20);
    expect(log.get()).toMatchObject({ following: false, unseen: true });
  });

  test('one row alone stays still when a row goes in above it', async () => {
    const el = scroller(100, () => el.children.length * 300);
    el.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    const row = () => {
      const p = document.createElement('p');
      p.textContent = 'A long message';
      p.getBoundingClientRect = () => {
        const top = [...el.children].indexOf(p) * 300 - el.scrollTop;
        return new DOMRect(0, top, 300, 300);
      };
      p.getClientRects = () => new Rects([p.getBoundingClientRect()]);
      return p;
    };
    const first = row();
    el.append(first);
    const log = createStickToBottom();
    cleanups.push(log.connect(el));
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -50 }));
    el.scrollTop = 100;
    el.dispatchEvent(new Event('scroll'));
    el.prepend(row());
    await Promise.resolve();
    expect(defined(first, 'first').getBoundingClientRect().top).toBe(-100);
  });

  test('prepend called after older rows went in above leaves them where they are', async () => {
    const el = scroller(100, () => el.children.length * 50);
    el.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    const row = () => {
      const p = document.createElement('p');
      p.getBoundingClientRect = () => {
        const top = [...el.children].indexOf(p) * 50 - el.scrollTop;
        return new DOMRect(0, top, 300, 50);
      };
      p.getClientRects = () => new Rects([p.getBoundingClientRect()]);
      return p;
    };
    for (let i = 0; i < 10; i++) {
      el.append(row());
    }
    const log = createStickToBottom({ initial: false });
    cleanups.push(log.connect(el));
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
    const first = el.children[4];
    el.prepend(row(), row(), row());
    log.prepend();
    await Promise.resolve();
    expect(defined(first, 'first').getBoundingClientRect().top).toBe(0);
  });

  test('prepend keeps the distance from the end', () => {
    let content = 500;
    const el = scroller(100, () => content);
    const log = createStickToBottom({ initial: false });
    cleanups.push(log.connect(el));
    el.scrollTop = 100;
    el.dispatchEvent(new Event('scroll'));
    log.prepend();
    content = 800;
    // Older messages arrive as children; the mutation observer reads the new height.
    el.append(document.createElement('p'));
    return Promise.resolve().then(() => {
      expect(el.scrollTop).toBe(400);
    });
  });

  test('prepend while a change is still unmeasured keeps the distance it last measured', () => {
    let content = 500;
    const el = scroller(100, () => content);
    const log = createStickToBottom({ initial: false });
    cleanups.push(log.connect(el));
    el.scrollTop = 100;
    el.dispatchEvent(new Event('scroll'));
    content = 520;
    log.prepend();
    content = 820;
    el.append(document.createElement('p'));
    return Promise.resolve().then(() => {
      expect(el.scrollTop).toBe(420);
    });
  });

  test('prepend right after a scroll, before its event, keeps the new position', () => {
    let content = 500;
    const el = scroller(100, () => content);
    const log = createStickToBottom({ initial: false });
    cleanups.push(log.connect(el));
    el.scrollTop = 100;
    el.dispatchEvent(new Event('scroll'));
    el.scrollTop = 250;
    log.prepend();
    content = 800;
    el.append(document.createElement('p'));
    return Promise.resolve().then(() => {
      expect(el.scrollTop).toBe(550);
    });
  });
});
