// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK has no unit test for connect: these pin what its connect and connect-patch examples
// measured on the oracle (Task 9 report). The ports sit where the connect (flow) example puts them,
// 10 × 10: Prompt's out port centered at 121, 90, Answer's and Summary's in ports at 175, 36 and
// 175, 144. The surface sits at 40, 100 on the page, and `point` turns client pixels into surface
// units, as the example's does.
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createParts } from '../../react/createParts';
import { setAnnouncer } from '../platform/announce';
import {
  type ConnectDraft,
  type ConnectOptions,
  type ConnectReason,
  connectMessage,
  createConnect,
} from './connect';

let cleanups: (() => void)[] = [];
let said: { text: string; priority: string }[] = [];
beforeEach(() => {
  said = [];
  setAnnouncer((text, priority) => said.push({ text, priority }));
});
afterEach(async () => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  // A drag's release arms a click swallower until the next task: let it go before the next test.
  await new Promise(resolve => setTimeout(resolve));
  setAnnouncer(undefined);
  document.body.innerHTML = '';
});
const texts = () => said.map(entry => entry.text);

const page = { x: 40, y: 100 };
const ports = [
  { key: 'prompt:out', x: 121, y: 90 },
  { key: 'answer:in', x: 175, y: 36 },
  { key: 'summary:in', x: 175, y: 144 },
];
const labels: Record<string, string> = { prompt: 'Prompt', answer: 'Answer', summary: 'Summary' };
const nodeOf = (port: string) => port.slice(0, port.lastIndexOf(':'));

/** Gives `el` a page box, as jsdom lays nothing out. */
function placeAt(el: Element, x: number, y: number, width: number, height: number) {
  el.getBoundingClientRect = () => new DOMRect(x, y, width, height);
}

type Edge = { from: string; to: string };
type FlowState = { edges: Edge[]; connecting: ConnectDraft | null };
type FlowOptions = {
  onEdgesChange?: (value: Edge[], details: ChangeDetails<ConnectReason>) => void;
};
type Extra = (ctx: PrimitiveContext<FlowOptions, FlowState>) => Partial<ConnectOptions<FlowState>>;

/** The connect example's flow; `zoom` scales the ports on screen and `point` divides it back out. */
function setup(extra: Extra = () => ({}), zoom = 1) {
  const onEdgesChange = rs.fn();
  const instance = definePrimitive({
    name: 'flow',
    state: (_options: FlowOptions): FlowState => ({ edges: [], connecting: null }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        connect: createConnect<FlowState>(ctx, {
          draft: 'connecting',
          canConnect: (from, to) =>
            from.endsWith(':out') &&
            to.endsWith(':in') &&
            nodeOf(from) !== nodeOf(to) &&
            !ctx.store.get().edges.some(edge => edge.from === from && edge.to === to),
          point: (clientX, clientY) => ({
            x: (clientX - page.x) / zoom,
            y: (clientY - page.y) / zoom,
          }),
          label: port => labels[nodeOf(port)] ?? port,
          connect: (from, to, details) =>
            change('edges', [...ctx.store.get().edges, { from, to }], details),
          ...extra(ctx),
        }),
      };
    },
    slots: {},
  }).create({ onEdgesChange }, 'f');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const surface = document.createElement('div');
  const els: Record<string, HTMLElement> = {};
  for (const port of ports) {
    const el = document.createElement('span');
    placeAt(el, page.x + (port.x - 5) * zoom, page.y + (port.y - 5) * zoom, 10 * zoom, 10 * zoom);
    surface.append(el);
    els[port.key] = el;
    cleanups.push(instance.api.connect.bindPort(el, port.key));
  }
  document.body.append(surface);
  const get = () => instance.store.get();
  return { instance, api: instance.api, els, get, onEdgesChange };
}

/** A pointer event at a surface point (screen pixels from the surface's corner). */
function pointer(type: string, x: number, y: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: page.x + x,
    clientY: page.y + y,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
  });
  // jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
  return Object.assign(event, {
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  }) as PointerEvent;
}

const frameOf = () => new Promise(resolve => requestAnimationFrame(resolve));

/** Presses `from`'s port at its center (screen pixels, `zoom` applied). */
function press(ctx: ReturnType<typeof setup>, from: string, zoom = 1) {
  const port = ports.find(other => other.key === from);
  if (!port) throw new Error(from);
  const down = pointer('pointerdown', port.x * zoom, port.y * zoom);
  ctx.api.connect.pointerdown(down, from, ctx.els[from] as HTMLElement);
  return down;
}

async function moveTo(x: number, y: number) {
  document.dispatchEvent(pointer('pointermove', x, y));
  await frameOf();
}

const roles = (ctx: ReturnType<typeof setup>) =>
  ports.map(port => ctx.els[port.key]?.getAttribute('data-connect') ?? '-');

const key = (name: string) =>
  new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });

describe('createConnect, as the UI SDK examples measured', () => {
  test('snaps to nearest accepting port: within 28 px the loose end lands on its center', async () => {
    const ctx = setup();
    const down = press(ctx, 'prompt:out');
    expect(down.defaultPrevented).toBe(true);
    expect(ctx.get().connecting).toEqual({
      from: 'prompt:out',
      to: null,
      x: 121,
      y: 90,
      keyboard: false,
    });
    expect(ctx.api.connect.active()).toBe(true);
    expect(roles(ctx)).toEqual(['source', 'candidate', 'candidate']);
    // 29 px left of Answer's port: loose, at the pointer.
    await moveTo(146, 36);
    expect(ctx.get().connecting).toMatchObject({ to: null, x: 146, y: 36 });
    // 28 px: snapped onto the port's center.
    await moveTo(147, 36);
    expect(ctx.get().connecting).toMatchObject({ to: 'answer:in', x: 175, y: 36 });
    expect(roles(ctx)).toEqual(['source', 'target', 'candidate']);
    expect(ctx.onEdgesChange).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointerup', 147, 36));
    expect(ctx.get().connecting).toBeNull();
    expect(roles(ctx)).toEqual(['-', '-', '-']);
    expect(ctx.get().edges).toEqual([{ from: 'prompt:out', to: 'answer:in' }]);
    expect(ctx.onEdgesChange).toHaveBeenCalledTimes(1);
    expect(ctx.onEdgesChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'drag' });
    expect(said).toEqual([{ text: 'Connected Prompt to Answer.', priority: 'assertive' }]);
  });

  test('the nearest of two ports in reach wins (connect-patch: radius 48)', async () => {
    const ctx = setup(() => ({ radius: () => 80 }));
    press(ctx, 'prompt:out');
    await moveTo(175, 80);
    expect(ctx.get().connecting?.to).toBe('answer:in');
    await moveTo(175, 100);
    expect(ctx.get().connecting?.to).toBe('summary:in');
  });

  test('drop on nothing connects nothing; nor does a port that refuses, or a press on an in port', async () => {
    const ctx = setup();
    press(ctx, 'prompt:out');
    await moveTo(100, 10);
    document.dispatchEvent(pointer('pointerup', 100, 10));
    expect(ctx.get().connecting).toBeNull();
    expect(ctx.get().edges).toEqual([]);

    press(ctx, 'prompt:out');
    await moveTo(175, 36);
    document.dispatchEvent(pointer('pointerup', 175, 36));
    // Answer is taken now: the same drop no longer counts.
    press(ctx, 'prompt:out');
    expect(roles(ctx)).toEqual(['source', '-', 'candidate']);
    await moveTo(175, 36);
    expect(ctx.get().connecting).toMatchObject({ to: null, x: 175, y: 36 });
    document.dispatchEvent(pointer('pointerup', 175, 36));

    // An in port can start nothing, but its loose line still follows the pointer.
    press(ctx, 'summary:in');
    expect(roles(ctx)).toEqual(['-', '-', 'source']);
    await moveTo(175, 36);
    expect(ctx.get().connecting).toMatchObject({ from: 'summary:in', to: null });
    document.dispatchEvent(pointer('pointerup', 175, 36));
    expect(ctx.get().connecting).toBeNull();
    expect(ctx.onEdgesChange).toHaveBeenCalledTimes(1);
    expect(texts()).toEqual(['Connected Prompt to Answer.']);
  });

  test('Escape, pointercancel or a disconnect mid-drag let go silently', async () => {
    const ctx = setup();
    press(ctx, 'prompt:out');
    await moveTo(180, 149);
    const esc = key('Escape');
    document.body.dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(ctx.get().connecting).toBeNull();
    document.dispatchEvent(pointer('pointerup', 180, 149));
    press(ctx, 'prompt:out');
    document.dispatchEvent(pointer('pointercancel', 121, 90));
    expect(ctx.get().connecting).toBeNull();
    press(ctx, 'prompt:out');
    ctx.instance.disconnect();
    expect(ctx.get().connecting).toBeNull();
    document.dispatchEvent(pointer('pointerup', 175, 144));
    expect(ctx.get().edges).toEqual([]);
    expect(said).toEqual([]);
  });

  test('keyboard: arrows pick port in direction, Enter connects, Escape lets go', async () => {
    const ctx = setup();
    const { connect } = ctx.api;
    expect(connect.keydown(key('ArrowRight'))).toBe(false);
    // A port that isn't there starts nothing.
    expect(connect.start('answer:out')).toBe(false);
    press(ctx, 'prompt:out');
    await moveTo(175, 36);
    document.dispatchEvent(pointer('pointerup', 175, 36));
    said = [];

    expect(connect.start('prompt:out')).toBe(true);
    expect(ctx.get().connecting).toEqual({
      from: 'prompt:out',
      to: null,
      x: 121,
      y: 90,
      keyboard: true,
    });
    // Answer is taken: Right goes to Summary, then Down and Up find nothing more.
    const right = key('ArrowRight');
    expect(connect.keydown(right)).toBe(true);
    expect(right.defaultPrevented).toBe(true);
    expect(ctx.get().connecting).toMatchObject({ to: 'summary:in', x: 175, y: 144 });
    expect(connect.keydown(key('ArrowDown'))).toBe(true);
    expect(connect.keydown(key('ArrowUp'))).toBe(true);
    expect(ctx.get().connecting?.to).toBe('summary:in');
    const enter = key('Enter');
    expect(connect.keydown(enter)).toBe(true);
    expect(enter.defaultPrevented).toBe(true);
    expect(ctx.get().connecting).toBeNull();
    expect(ctx.get().edges).toEqual([
      { from: 'prompt:out', to: 'answer:in' },
      { from: 'prompt:out', to: 'summary:in' },
    ]);
    expect(ctx.onEdgesChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'connect-key' });
    // Nothing is left to connect to.
    expect(connect.start('prompt:out')).toBe(false);
    expect(texts()).toEqual([
      'Connecting from Prompt. Arrows choose a port, Enter connects, Escape cancels.',
      'To Summary.',
      'Connected Prompt to Summary.',
    ]);
    expect(said.every(entry => entry.priority === 'assertive')).toBe(true);
  });

  test('keyboard: Space with no target does nothing, Escape and Tab let go with "Canceled."', () => {
    const ctx = setup();
    const { connect } = ctx.api;
    connect.start('prompt:out');
    expect(connect.keydown(key('ArrowDown'))).toBe(true);
    expect(ctx.get().connecting?.to).toBe('summary:in');
    expect(connect.keydown(key('ArrowUp'))).toBe(true);
    expect(ctx.get().connecting?.to).toBe('answer:in');
    expect(connect.keydown(key('a'))).toBe(false);
    const esc = key('Escape');
    expect(connect.keydown(esc)).toBe(true);
    expect(esc.defaultPrevented).toBe(true);
    expect(ctx.get().connecting).toBeNull();

    connect.start('prompt:out');
    expect(connect.keydown(key(' '))).toBe(true);
    expect(ctx.get().connecting).not.toBeNull();
    const tab = key('Tab');
    expect(connect.keydown(tab)).toBe(true);
    // Tab still moves focus.
    expect(tab.defaultPrevented).toBe(false);
    expect(ctx.get().connecting).toBeNull();
    expect(ctx.get().edges).toEqual([]);
    expect(texts()).toEqual([
      'Connecting from Prompt. Arrows choose a port, Enter connects, Escape cancels.',
      'To Summary.',
      'To Answer.',
      'Canceled.',
      'Connecting from Prompt. Arrows choose a port, Enter connects, Escape cancels.',
      'Canceled.',
    ]);
  });

  test('bindDraft cleanup removes the d it painted', () => {
    const { api } = setup();
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const unbind = api.connect.bindDraft(path, draft => `M0,0 L${draft.x},${draft.y}`);
    api.connect.start('prompt:out');
    expect(path.getAttribute('d')).toBe('M0,0 L121,90');
    unbind();
    expect(path.hasAttribute('d')).toBe(false);
    api.connect.cancel();
    expect(path.hasAttribute('d')).toBe(false);
  });

  test('start, target and commit chain from code (connect-patch "Synth into 3")', () => {
    const ctx = setup();
    const { connect } = ctx.api;
    expect(connect.target('answer:in')).toBe(false);
    expect(connect.commit()).toBe(false);
    connect.start('prompt:out');
    // A port that refuses is not a target.
    expect(connect.target('prompt:out')).toBe(false);
    expect(connect.target('summary:in')).toBe(true);
    expect(connect.commit()).toBe(true);
    expect(ctx.onEdgesChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'connect-key' });
    expect(texts().at(-1)).toBe('Connected Prompt to Summary.');
  });

  test('announcement text: English by default, `message` rewords it (connect-patch)', async () => {
    const label = (key: string) => key;
    expect(connectMessage({ type: 'start', from: 'a' }, label)).toBe(
      'Connecting from a. Arrows choose a port, Enter connects, Escape cancels.',
    );
    expect(connectMessage({ type: 'target', from: 'a', to: 'b' }, label)).toBe('To b.');
    expect(connectMessage({ type: 'connect', from: 'a', to: 'b' }, label)).toBe(
      'Connected a to b.',
    );
    expect(connectMessage({ type: 'cancel', from: 'a' }, label)).toBe('Canceled.');
    const ctx = setup(() => ({
      label: undefined,
      message: (message, name) =>
        message.type === 'connect'
          ? `${name(message.from)} into ${name(message.to)}.`
          : connectMessage(message, name),
    }));
    press(ctx, 'prompt:out');
    await moveTo(175, 144);
    document.dispatchEvent(pointer('pointerup', 175, 144));
    // No `label`: a port is named by its key.
    expect(texts()).toEqual(['prompt:out into summary:in.']);
  });

  test('at zoom 2 the loose end is in canvas units and the radius stays 28 screen pixels', async () => {
    const ctx = setup(undefined, 2);
    press(ctx, 'prompt:out', 2);
    expect(ctx.get().connecting).toMatchObject({ x: 121, y: 90 });
    // Answer's port is at 350, 72 on screen: 29 px left is loose, at the pointer over 2.
    await moveTo(321, 72);
    expect(ctx.get().connecting).toMatchObject({ to: null, x: 160.5, y: 36 });
    await moveTo(322, 72);
    expect(ctx.get().connecting).toMatchObject({ to: 'answer:in', x: 175, y: 36 });
    document.dispatchEvent(pointer('pointerup', 322, 72));
    expect(ctx.get().edges).toEqual([{ from: 'prompt:out', to: 'answer:in' }]);
  });
});

// The React adapter: the ports' roles and the loose edge painted from the store in `bind`.
type WireState = { connecting: ConnectDraft | null };
const wire = definePrimitive({
  name: 'wire',
  state: (): WireState => ({ connecting: null }),
  api: ctx => ({
    connect: createConnect<WireState>(ctx, {
      draft: 'connecting',
      connect: () => true,
    }),
  }),
  slots: {
    root: {},
    port: {
      props: slotProps<{ value: string }>({ value: true }),
      on: {
        pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => api.connect.bindPort(el, props.value),
    },
    draft: {
      bind: (el, { api }) => api.connect.bindDraft(el, draft => `M0,0 L${draft.x},${draft.y}`),
    },
  },
});
const Wire = createParts(wire, { root: 'div', port: 'span', draft: 'span' });

describe('createConnect on the React adapter', () => {
  test('0 renders while dragging: N pointermoves repaint the loose edge and roles without rendering', () => {
    const onRender = rs.fn();
    render(
      <Wire.Root>
        <Profiler id='parts' onRender={onRender}>
          <Wire.Port value='a' data-testid='a' />
          <Wire.Port value='b' data-testid='b' />
          <Wire.Draft data-testid='draft' />
        </Profiler>
      </Wire.Root>,
    );
    const a = screen.getByTestId('a');
    const b = screen.getByTestId('b');
    const draft = screen.getByTestId('draft');
    placeAt(a, page.x, page.y, 10, 10);
    placeAt(b, page.x + 200, page.y, 10, 10);
    // UI SDK's examples give every port `touch-action: none`, so a touch drags instead of scrolling.
    expect(a.style.touchAction).toBe('none');
    expect(draft.getAttribute('d')).toBe('');
    onRender.mockClear();
    rs.useFakeTimers();
    cleanups.push(() => {
      rs.runAllTimers();
      rs.useRealTimers();
    });
    fireEvent(a, pointer('pointerdown', 5, 5));
    for (let i = 1; i <= 10; i++) {
      fireEvent(a, pointer('pointermove', 5 + i * 10, 5));
      act(() => rs.advanceTimersByTime(20));
    }
    expect(draft.getAttribute('d')).toBe(`M0,0 L${page.x + 105},${page.y + 5}`);
    expect(a.getAttribute('data-connect')).toBe('source');
    expect(b.getAttribute('data-connect')).toBe('candidate');
    fireEvent(a, pointer('pointermove', 200, 5));
    act(() => rs.advanceTimersByTime(20));
    expect(b.getAttribute('data-connect')).toBe('target');
    expect(onRender).not.toHaveBeenCalled();
    fireEvent(a, pointer('pointerup', 200, 5));
    expect(draft.getAttribute('d')).toBe('');
    expect(a.hasAttribute('data-connect')).toBe(false);
    expect(b.hasAttribute('data-connect')).toBe(false);
  });
});
