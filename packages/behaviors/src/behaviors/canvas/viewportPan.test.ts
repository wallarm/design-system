// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.

import { createElement } from 'react';
import { afterEach, expect, rs, test } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createParts } from '../../react/createParts';
import { createViewport, type Viewport } from './viewport';

let cleanups: (() => void)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  // A pan's release arms a click swallower until the next task: let it go before the next test.
  await new Promise(resolve => setTimeout(resolve));
  document.body.innerHTML = '';
});

type CanvasState = { viewport: Viewport };

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
const pointer = (type: string, x: number, y: number, init: MouseEventInit = {}) =>
  Object.assign(
    new MouseEvent(type, {
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
    { pointerId: 1, pointerType: 'mouse', isPrimary: true },
  ) as PointerEvent;

const space = (type: 'keydown' | 'keyup') =>
  new KeyboardEvent(type, { key: ' ', bubbles: true, cancelable: true });

const pad = definePrimitive({
  name: 'pan-canvas',
  state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
  api: ctx => {
    let surface: HTMLElement | null = null;
    const viewport = createViewport<CanvasState>(ctx, { key: 'viewport', surface: () => surface });
    return {
      viewport,
      bind(el: HTMLElement) {
        surface = el;
        const unpan = viewport.bindPan(el);
        return () => {
          surface = null;
          unpan();
        };
      },
    };
  },
  slots: {
    root: {
      bind: (el, { api }) => api.bind(el),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event);
        },
      },
    },
  },
});

function canvas() {
  const onItemPress = rs.fn();
  const instance = pad.create({}, 'canvas');
  instance.connect();
  const { viewport } = instance.api;
  const surface = document.createElement('div');
  surface.tabIndex = 0;
  surface.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }) as DOMRect;
  const item = document.createElement('div');
  item.tabIndex = 0;
  const button = document.createElement('button');
  surface.append(item, button);
  document.body.append(surface);
  surface.addEventListener('pointerdown', event => {
    if (event.target === surface) viewport.pointerdown(event);
  });
  item.addEventListener('pointerdown', onItemPress);
  const unbind = instance.api.bind(surface);
  cleanups.push(unbind, () => instance.disconnect());
  return { viewport, surface, item, button, onItemPress, unbind, get: instance.store.get };
}

test('fit centers a box in the room a padding per side leaves', () => {
  const { viewport, get } = canvas();
  viewport.fit(
    { left: 0, top: 0, right: 200, bottom: 100 },
    { padding: { bottom: 100 }, maxZoom: 4 },
  );
  expect(get().viewport).toEqual({ x: 0, y: 0, zoom: 2 });
});

test('fit with one padding number keeps that much clear on every side', () => {
  const { viewport, get } = canvas();
  viewport.fit({ left: 0, top: 0, right: 300, bottom: 200 }, { padding: 50 });
  expect(get().viewport).toEqual({ x: 50, y: 50, zoom: 1 });
});

test('reveal keeps a box clear of a padded side', () => {
  const { viewport, get } = canvas();
  viewport.reveal({ left: 0, top: 260, right: 40, bottom: 290 }, { padding: { bottom: 60 } });
  expect(get().viewport).toEqual({ x: 0, y: -50, zoom: 1 });
});

test("a press on an item pans while Space is held, and the item doesn't hear it", () => {
  const { get, surface, item, onItemPress } = canvas();
  surface.dispatchEvent(space('keydown'));
  expect(surface.hasAttribute('data-panning')).toBe(true);
  item.dispatchEvent(pointer('pointerdown', 100, 100));
  surface.dispatchEvent(pointer('pointermove', 130, 90));
  surface.dispatchEvent(pointer('pointerup', 130, 90));
  expect(onItemPress).not.toHaveBeenCalled();
  expect(get().viewport).toEqual({ x: 30, y: -10, zoom: 1 });
  document.dispatchEvent(space('keyup'));
  expect(surface.hasAttribute('data-panning')).toBe(false);
  item.dispatchEvent(pointer('pointerdown', 100, 100));
  expect(onItemPress).toHaveBeenCalledTimes(1);
});

test('the middle button pans from an item', () => {
  const { get, surface, item, onItemPress } = canvas();
  item.dispatchEvent(pointer('pointerdown', 10, 10, { button: 1, buttons: 4 }));
  surface.dispatchEvent(pointer('pointermove', 50, 10, { buttons: 4 }));
  surface.dispatchEvent(pointer('pointerup', 50, 10, { button: 1 }));
  expect(onItemPress).not.toHaveBeenCalled();
  expect(get().viewport.x).toBe(40);
});

test("Space on a button inside the canvas stays the button's", () => {
  const { surface, button } = canvas();
  const down = space('keydown');
  button.dispatchEvent(down);
  expect(down.defaultPrevented).toBe(false);
  expect(surface.hasAttribute('data-panning')).toBe(false);
});

test("Space in a field inside a shadow root stays the field's", () => {
  const { surface, item } = canvas();
  const input = document.createElement('input');
  item.attachShadow({ mode: 'open' }).append(input);
  const down = new KeyboardEvent('keydown', {
    key: ' ',
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  input.dispatchEvent(down);
  expect(down.defaultPrevented).toBe(false);
  expect(surface.hasAttribute('data-panning')).toBe(false);
});

test("a middle button pan doesn't press what it ends on", () => {
  const { surface, item } = canvas();
  const onAuxClick = rs.fn();
  item.addEventListener('auxclick', onAuxClick);
  item.dispatchEvent(pointer('pointerdown', 10, 10, { button: 1, buttons: 4 }));
  surface.dispatchEvent(pointer('pointermove', 50, 10, { buttons: 4 }));
  surface.dispatchEvent(pointer('pointerup', 50, 10, { button: 1 }));
  item.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
  expect(onAuxClick).not.toHaveBeenCalled();
});

test('the surface has data-panning while a drag pans it', () => {
  const { surface } = canvas();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  expect(surface.hasAttribute('data-panning')).toBe(false);
  surface.dispatchEvent(pointer('pointermove', 140, 100));
  expect(surface.hasAttribute('data-panning')).toBe(true);
  surface.dispatchEvent(pointer('pointerup', 140, 100));
  expect(surface.hasAttribute('data-panning')).toBe(false);
});

test("Space on a role button inside the canvas stays the button's", () => {
  const { surface, item } = canvas();
  item.setAttribute('role', 'button');
  const down = space('keydown');
  item.dispatchEvent(down);
  expect(down.defaultPrevented).toBe(false);
  expect(surface.hasAttribute('data-panning')).toBe(false);
});

test('a padding side left undefined counts as none', () => {
  const { viewport, get } = canvas();
  viewport.fit(
    { left: 0, top: 0, right: 200, bottom: 100 },
    { padding: { top: undefined, bottom: 100 }, maxZoom: 4 },
  );
  expect(get().viewport).toEqual({ x: 0, y: 0, zoom: 2 });
});

test("a press that pans doesn't click the surface, and one that stays put does", () => {
  const { surface } = canvas();
  const onClick = rs.fn();
  surface.addEventListener('click', onClick);
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  surface.dispatchEvent(pointer('pointermove', 140, 100));
  surface.dispatchEvent(pointer('pointerup', 140, 100));
  surface.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(onClick).not.toHaveBeenCalled();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  surface.dispatchEvent(pointer('pointerup', 100, 100));
  surface.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

// Ours from here on.
test('unbinding while Space is held clears data-panning, though the surface is gone by then', () => {
  const { surface, unbind } = canvas();
  surface.dispatchEvent(space('keydown'));
  unbind();
  expect(surface.hasAttribute('data-panning')).toBe(false);
});

test("Space a React handler inside used stays that handler's", () => {
  const Pad = createParts(pad, { root: 'div' });
  render(
    createElement(
      Pad.Root,
      { 'data-testid': 'pad' },
      createElement('div', {
        'data-testid': 'item',
        tabIndex: 0,
        onKeyDown: event => event.preventDefault(),
      }),
    ),
  );
  fireEvent.keyDown(screen.getByTestId('item'), { key: ' ' });
  expect(screen.getByTestId('pad').hasAttribute('data-panning')).toBe(false);
  fireEvent.keyDown(screen.getByTestId('pad'), { key: ' ' });
  expect(screen.getByTestId('pad').hasAttribute('data-panning')).toBe(true);
});
