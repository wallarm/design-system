import { afterEach, describe, expect, rs, test } from '@rstest/core';

import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mount } from '../../testing/mount';
import { ofType } from '../../tests/dom';
import { createDragSession, dragThreshold } from './drag';
import { createDragPreview } from './dragPreview';

const box = (el: Element, left: number, top: number, width = 200, height = 32) => {
  el.getBoundingClientRect = () => new DOMRect(left, top, width, height);
};
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
// jsdom has no `animate`, `matchMedia` or constructed sheets: a test puts in its own.
const stub = (target: object, key: string, value: unknown) =>
  Object.defineProperty(target, key, { value, configurable: true, writable: true });
const sheetClass = Object.getOwnPropertyDescriptor(window, 'CSSStyleSheet');

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.style.cursor = '';
  rs.restoreAllMocks();
  if (sheetClass) Object.defineProperty(window, 'CSSStyleSheet', sheetClass);
  Reflect.deleteProperty(document, 'adoptedStyleSheets');
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('createDragPreview', () => {
  test('the copy fills its box wherever the source sat, like an event placed absolutely', () => {
    const source = document.createElement('div');
    source.style.position = 'absolute';
    source.style.top = '40%';
    document.body.append(source);
    box(source, 10, 100);
    const preview = createDragPreview();
    preview.start(source, 30, 110);
    const copy = ofType(preview.element?.firstElementChild?.firstElementChild, HTMLElement);
    expect([copy.style.position, copy.style.top]).toEqual(['relative', 'auto']);
    preview.stop();
  });

  test('floats a hidden copy sized like the source that follows the pointer from its grab point', () => {
    const source = document.createElement('div');
    source.innerHTML =
      '<span id="name" data-testid="row--name">Rule A</span><input type="radio" name="pick" checked>';
    source.dataset.testid = 'row';
    document.body.append(source);
    box(source, 10, 100);
    // jsdom has no constructed sheets: stand them in.
    class Sheet {
      text = '';
      replaceSync(text: string) {
        this.text = text;
      }
    }
    stub(window, 'CSSStyleSheet', Sheet);
    Object.defineProperty(document, 'adoptedStyleSheets', {
      value: [],
      writable: true,
      configurable: true,
    });
    const preview = createDragPreview({ className: 'shadow-lg' });

    preview.start(source, 30, 110);
    const el = document.querySelector<HTMLElement>('[data-drag-preview]');
    expect(el).toBe(preview.element);
    // The classes sit inside the moving box, so a `scale` among them doesn't scale the offset.
    expect(el?.className).toBe('');
    expect(el?.firstElementChild?.className).toBe('shadow-lg');
    expect(el?.getAttribute('aria-hidden')).toBe('true');
    expect(el?.inert).toBe(true);
    expect(el?.textContent).toBe('Rule A');
    expect(el?.querySelector('[id],[data-testid],[name]')).toBeNull();
    // A radio copy outside a group leaves the source checked.
    expect(source.querySelector('input')?.checked).toBe(true);
    expect(document.querySelectorAll('[data-testid="row"]')).toHaveLength(1);
    expect(el?.style).toMatchObject({ left: '10px', top: '100px', width: '200px', height: '32px' });
    expect(document.documentElement.style.cursor).toBe('grabbing');
    // Over parts with their own cursor too.
    expect(document.adoptedStyleSheets).toHaveLength(1);
    expect(document.adoptedStyleSheets[0]).toMatchObject({
      text: '* { cursor: grabbing !important; }',
    });

    preview.move(50, 170);
    expect(el?.style.transform).toBe('translate3d(20px, 60px, 0px)');

    preview.stop();
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
    expect(document.documentElement.style.cursor).toBe('');
    expect(document.adoptedStyleSheets).toHaveLength(0);
  });

  test('drop flies the copy to where the item landed, then removes it', async () => {
    const source = document.createElement('div');
    const landed = document.createElement('div');
    document.body.append(source, landed);
    box(source, 0, 0);
    box(landed, 0, 96);
    const flights: (() => void)[] = [];
    const finish = () => flights.forEach(land => land());
    const animate = rs.fn(() => ({
      finished: new Promise<void>(resolve => {
        flights.push(resolve);
      }),
    }));
    stub(HTMLElement.prototype, 'animate', animate);
    const preview = createDragPreview({ duration: 120 });
    preview.start(source, 5, 5);
    preview.move(5, 80);

    const dropped = preview.drop(() => landed);
    await frame();
    expect(animate).toHaveBeenCalledWith(
      [{ transform: 'translate3d(0px, 75px, 0px)' }, { transform: 'translate3d(0px, 96px, 0)' }],
      expect.objectContaining({ duration: 120 }),
    );
    // Ours: an offset off the pointer or a scale in `className` settles as it lands.
    expect(animate).toHaveBeenCalledWith(
      { translate: 'none', scale: 'none' },
      expect.objectContaining({ duration: 120 }),
    );
    expect(document.querySelector('[data-drag-preview]')).not.toBeNull();
    finish();
    await dropped;
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
  });

  test('with reduced motion the copy is removed without flying', async () => {
    const source = document.createElement('div');
    document.body.append(source);
    const animate = rs.fn();
    stub(HTMLElement.prototype, 'animate', animate);
    stub(window, 'matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    const preview = createDragPreview();
    preview.start(source, 0, 0);
    await preview.drop();
    expect(animate).not.toHaveBeenCalled();
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
  });

  test('a mounted drag shows the copy while it runs and drops it at the end', async () => {
    const seen: (string | null)[] = [];
    const rows = definePrimitive({
      name: 'rows',
      state: (): { dragging: string | null } => ({ dragging: null }),
      api: ctx => {
        const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
        const preview = createDragPreview();
        return {
          pointerdown: (event: PointerEvent, key: string, el: HTMLElement) => {
            if (!drags.accepts(event)) return;
            drags.start(el, event, {
              threshold: dragThreshold,
              onStart: () => {
                preview.start(el, event.clientX, event.clientY);
                ctx.store.set({ dragging: key });
              },
              onMove: ({ x, y }) => {
                preview.move(x, y);
                seen.push(preview.element?.style.transform ?? null);
              },
              onEnd: () => {
                preview.drop().then(() => ctx.store.set({ dragging: null }));
              },
            });
          },
        };
      },
      slots: {
        row: {
          props: slotProps<{ value: string }>({ value: true }),
          on: { pointerdown: (event, { api, key, el }) => api.pointerdown(event, String(key), el) },
        },
      },
    });
    const view = mount(rows, {}, '<row value="a">A</row><row value="b">B</row>');
    try {
      await view.drag('row:a', { by: { x: 60, y: 60 } });
      expect(seen.length).toBeGreaterThan(0);
      expect(seen.at(-1)).toMatch(/^translate3d\(/);
      // The drop waited a frame for the render, then removed the copy (jsdom doesn't animate).
      await frame();
      expect(document.querySelector('[data-drag-preview]')).toBeNull();
      expect(view.state.dragging).toBeNull();
    } finally {
      view.unmount();
    }
  });
});
