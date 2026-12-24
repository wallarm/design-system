// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// No DS canvas exists: the behavior is UI SDK's canvas.tsx (pinned in depth by the behaviors
// canvas primitive's tests). These pin what the lab component adds: the triads, the test-id
// cascade, the edges it renders, and the control row (plain buttons, as UI SDK's).
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { type ChangeDetails, setAnnouncer } from '@wallarm-org/behaviors';

import { defined } from '../../testing/dom';
import type { Equals } from '../../testing/typeEquals';
import {
  Canvas,
  type CanvasEdgeData,
  type CanvasEdgesChangeDetails,
  type CanvasEdgesChangeReason,
  type CanvasNodeData,
  type CanvasPositionsChangeDetails,
  type CanvasPositionsChangeReason,
  type CanvasProps,
  type CanvasSelectionChangeDetails,
  type CanvasSelectionChangeReason,
  type CanvasViewportChangeDetails,
  type CanvasViewportChangeReason,
} from './index';

let said: string[] = [];
beforeEach(() => {
  said = [];
  setAnnouncer(text => said.push(text));
  rs.useFakeTimers();
});
afterEach(async () => {
  act(() => {
    rs.runAllTimers();
  });
  rs.useRealTimers();
  // A drag's release arms a click swallower until the next task.
  await new Promise(resolve => setTimeout(resolve));
  setAnnouncer(undefined);
});

const nodes: CanvasNodeData[] = [
  { id: 'prompt', label: 'User prompt', inputs: false, outputs: true },
  { id: 'search', label: 'Search docs', inputs: true, outputs: true },
  { id: 'draft', label: 'Draft answer', inputs: true, outputs: true },
  { id: 'check', label: 'Check facts', inputs: true, outputs: true },
  { id: 'reply', label: 'Reply', inputs: true, outputs: false },
];
const positions = {
  prompt: { x: 0, y: 112 },
  search: { x: 176, y: 24 },
  draft: { x: 352, y: 112 },
  check: { x: 528, y: 24 },
  reply: { x: 528, y: 200 },
};
const edges: CanvasEdgeData[] = [
  { id: 'prompt:out->search:in', from: 'prompt:out', to: 'search:in' },
  { id: 'search:out->draft:in', from: 'search:out', to: 'draft:in' },
  { id: 'prompt:out->draft:in', from: 'prompt:out', to: 'draft:in' },
  { id: 'draft:out->check:in', from: 'draft:out', to: 'check:in' },
];

const surface = () => screen.getByTestId('canvas');
const world = () => screen.getByTestId('canvas--world');
const node = (label: string) =>
  defined(
    screen.getAllByTestId('canvas--node').find(el => el.textContent === label),
    `node ${label}`,
  );
const view = () => {
  const [x = 0, y = 0, zoom = 1] = (world().style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
  return { x, y, zoom };
};
const at = (label: string) => ({
  x: Number.parseFloat(node(label).style.left),
  y: Number.parseFloat(node(label).style.top),
});
const selected = () =>
  screen
    .getAllByTestId('canvas--node')
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.textContent);

/** The oracle's boxes: the surface 1200 × 420, nodes 140 × 48 placed by the viewport, ports 12 × 12. */
function layOut() {
  surface().getBoundingClientRect = () => new DOMRect(0, 0, 1200, 420);
  for (const el of screen.getAllByTestId('canvas--node')) {
    const box = () => {
      const { x, y, zoom } = view();
      const [dx = 0, dy = 0] = (el.style.translate.match(/-?[\d.]+/g) ?? []).map(Number);
      const left = Number.parseFloat(el.style.left) + dx;
      const top = Number.parseFloat(el.style.top) + dy;
      return new DOMRect(x + left * zoom, y + top * zoom, 140 * zoom, 48 * zoom);
    };
    el.getBoundingClientRect = box;
    for (const port of el.querySelectorAll<HTMLElement>('[data-slot=canvas-port]')) {
      port.getBoundingClientRect = () => {
        const b = box();
        const left = port.dataset.side === 'left' ? b.left - 6 : b.right - 6;
        return new DOMRect(left, b.top + 18, 12, 12);
      };
    }
  }
}

function pointer(type: string, x: number, y: number, shiftKey = false) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
    shiftKey,
  });
  // jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
  return Object.assign(event, { pointerId: 1, pointerType: 'mouse', isPrimary: true });
}
const center = (el: HTMLElement) => {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};
function drag(
  el: HTMLElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
  shiftKey = false,
) {
  act(() => {
    el.dispatchEvent(pointer('pointerdown', from.x, from.y, shiftKey));
  });
  for (let i = 1; i <= 4; i++) {
    act(() => {
      el.dispatchEvent(
        pointer(
          'pointermove',
          from.x + ((to.x - from.x) * i) / 4,
          from.y + ((to.y - from.y) * i) / 4,
          shiftKey,
        ),
      );
      rs.advanceTimersByTime(20);
    });
  }
  act(() => {
    el.dispatchEvent(pointer('pointerup', to.x, to.y));
  });
}
const key = (el: HTMLElement, name: string, init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(el, { key: name, ...init });
  });

function mount(props: Partial<CanvasProps> = {}) {
  const result = render(
    <Canvas
      nodes={nodes}
      defaultPositions={positions}
      defaultEdges={edges}
      data-testid='canvas'
      {...props}
    />,
  );
  layOut();
  act(() => {
    rs.advanceTimersByTime(20);
  });
  return result;
}

describe('lab Canvas', () => {
  it('cascades test ids to every part, and the control row holds three plain buttons', () => {
    mount();
    for (const id of ['world', 'lasso', 'instructions', 'zoom', 'zoom-in', 'zoom-out', 'fit']) {
      expect(screen.getByTestId(`canvas--${id}`)).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('canvas--node')).toHaveLength(5);
    expect(screen.getAllByTestId('canvas--port')).toHaveLength(8);
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(4);
    expect(screen.getAllByTestId('canvas--unlink')).toHaveLength(4);
    expect(screen.getByTestId('canvas--controls')).toHaveAttribute('data-slot', 'canvas-controls');
    expect(screen.getByTestId('canvas--controls')).toHaveAttribute('role', 'group');
    expect(screen.getByTestId('canvas--controls')).toHaveAttribute('aria-label', 'Zoom');
    expect(screen.getByTestId('canvas--zoom-in')).toHaveAttribute('data-slot', 'canvas-zoom-in');
    expect(screen.getByTestId('canvas--zoom-in')).toHaveAttribute('aria-label', 'Zoom in');
    expect(screen.getByTestId('canvas--world')).toHaveAttribute('role', 'listbox');
  });

  it('renders no test ids without a base', () => {
    const { container } = render(<Canvas nodes={nodes} defaultPositions={positions} />);
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('control row zooms and fits', () => {
    mount();
    expect(world().style.transform).toBe('translate(266px,74px) scale(1)');
    act(() => screen.getByTestId('canvas--zoom-in').click());
    expect(view()).toEqual({ x: 182.5, y: 40, zoom: 1.25 });
    expect(screen.getByTestId('canvas--zoom').textContent).toBe('125%');
    act(() => screen.getByTestId('canvas--zoom-out').click());
    act(() => screen.getByTestId('canvas--zoom-out').click());
    expect(view().zoom).toBe(0.8);
    act(() => screen.getByTestId('canvas--fit').click());
    expect(view()).toEqual({ x: 266, y: 74, zoom: 1 });
  });

  it('Tab order matches the oracle: one stop for the nodes, then zoom out, zoom in and fit', () => {
    mount();
    const stops = [...surface().querySelectorAll<HTMLElement>('[tabindex], button')].filter(
      el => el.tabIndex >= 0,
    );
    expect(stops.map(el => el.dataset.testid)).toEqual([
      'canvas--node',
      'canvas--zoom-out',
      'canvas--zoom-in',
      'canvas--fit',
    ]);
    for (const el of screen.getAllByTestId('canvas--unlink')) expect(el.tabIndex).toBe(-1);
  });

  it('lasso then move moves the group', () => {
    const onSelectionChange = rs.fn();
    const onPositionsChange = rs.fn();
    mount({ onSelectionChange, onPositionsChange });
    const draft = center(node('Draft answer'));
    const check = center(node('Check facts'));
    drag(
      surface(),
      { x: draft.x - 260, y: draft.y + 40 },
      { x: check.x + 10, y: check.y - 40 },
      true,
    );
    expect(selected()).toEqual(['Search docs', 'Draft answer', 'Check facts']);
    expect(onSelectionChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'lasso' });
    const from = center(node('Check facts'));
    drag(node('Check facts'), from, { x: from.x - 30, y: from.y + 30 });
    expect(at('Search docs')).toEqual({ x: 144, y: 56 });
    expect(at('Draft answer')).toEqual({ x: 320, y: 144 });
    expect(at('Check facts')).toEqual({ x: 496, y: 56 });
    expect(onPositionsChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'drag' });
    expect(said.at(-1)).toBe('3 items moved to 144, 56.');
  });

  it('controlled viewport/selection/positions/edges', () => {
    const onViewportChange = rs.fn();
    const onSelectionChange = rs.fn();
    const onPositionsChange = rs.fn();
    const onEdgesChange = rs.fn();
    const props = {
      viewport: { x: 10, y: 20, zoom: 2 },
      onViewportChange,
      selection: ['reply'],
      onSelectionChange,
      positions,
      onPositionsChange,
      edges: [],
      onEdgesChange,
    };
    const { rerender } = mount(props);
    expect(onViewportChange).not.toHaveBeenCalled();
    expect(world().style.transform).toBe('translate(10px,20px) scale(2)');
    expect(selected()).toEqual(['Reply']);
    expect(screen.queryAllByTestId('canvas--edge')).toHaveLength(0);
    act(() => screen.getByTestId('canvas--zoom-in').click());
    expect(onViewportChange.mock.calls[0]?.[0]).toEqual({ x: -137.5, y: -27.5, zoom: 2.5 });
    expect(view().zoom).toBe(2);
    key(node('Reply'), 'Escape');
    expect(onSelectionChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'escape-key' });
    expect(selected()).toEqual(['Reply']);
    key(node('Reply'), 'ArrowUp', { altKey: true });
    expect(onPositionsChange.mock.calls[0]?.[0].reply).toEqual({ x: 528, y: 192 });
    expect(at('Reply')).toEqual({ x: 528, y: 200 });
    act(() => node('Check facts').focus());
    key(node('Check facts'), 'c');
    key(node('Check facts'), 'ArrowDown');
    key(node('Check facts'), 'Enter');
    expect(onEdgesChange.mock.calls[0]?.[0]).toEqual([
      { id: 'check:out->reply:in', from: 'check:out', to: 'reply:in' },
    ]);
    expect(screen.queryAllByTestId('canvas--edge')).toHaveLength(0);
    rerender(
      <Canvas
        nodes={nodes}
        data-testid='canvas'
        {...props}
        viewport={{ x: 0, y: 0, zoom: 1 }}
        selection={[]}
        positions={{ ...positions, reply: { x: 0, y: 0 } }}
        edges={[defined(edges[0], 'the first edge')]}
      />,
    );
    expect(world().style.transform).toBe('translate(0px,0px) scale(1)');
    expect(selected()).toEqual([]);
    expect(at('Reply')).toEqual({ x: 0, y: 0 });
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(1);
  });

  it('cancel() vetoes each, and a vetoed edge is not drawn', () => {
    const cancel = (_value: unknown, details: { cancel(): void }) => details.cancel();
    mount({
      onViewportChange: cancel,
      onSelectionChange: cancel,
      onPositionsChange: cancel,
      onEdgesChange: cancel,
    });
    expect(world().style.transform).toBe('translate(0px,0px) scale(1)');
    act(() => screen.getByTestId('canvas--fit').click());
    expect(view().zoom).toBe(1);
    expect(view().x).toBe(0);
    act(() => node('Reply').focus());
    key(node('Reply'), ' ');
    expect(selected()).toEqual([]);
    key(node('Reply'), 'ArrowUp', { altKey: true });
    expect(at('Reply')).toEqual({ x: 528, y: 200 });
    act(() => node('Check facts').focus());
    key(node('Check facts'), 'c');
    key(node('Check facts'), 'ArrowDown');
    key(node('Check facts'), 'Enter');
    key(node('Check facts'), 'Delete');
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(4);
    expect(node('Check facts')).toHaveAttribute('aria-description', 'Connected from draft.');
  });

  it('user paths report their action; only the mount fit reports imperative (R222)', () => {
    const onViewportChange = rs.fn();
    const onEdgesChange = rs.fn();
    mount({ onViewportChange, onEdgesChange });
    const reasons = () => onViewportChange.mock.calls.map(call => call[1].reason);
    expect(reasons()).toEqual(['imperative']);
    act(() => screen.getByTestId('canvas--zoom-in').click());
    act(() => screen.getByTestId('canvas--zoom-out').click());
    act(() => screen.getByTestId('canvas--zoom-out').click());
    act(() => screen.getByTestId('canvas--fit').click());
    expect(reasons()).toEqual([
      'imperative',
      'zoom-press',
      'zoom-press',
      'zoom-press',
      'fit-press',
    ]);
    act(() => screen.getByTestId('canvas--zoom-in').click());
    act(() => node('Draft answer').focus());
    key(node('Draft answer'), '1');
    expect(onViewportChange.mock.lastCall?.[1]).toMatchObject({ reason: 'zoom-key' });
    act(() => screen.getAllByTestId('canvas--unlink')[0]?.click());
    expect(onEdgesChange.mock.lastCall?.[1]).toMatchObject({ reason: 'remove-press' });
  });

  it('draws an edge it connects (uncontrolled), and drops one its unlink removes', () => {
    mount();
    act(() => node('Check facts').focus());
    key(node('Check facts'), 'c');
    key(node('Check facts'), 'ArrowDown');
    key(node('Check facts'), 'Enter');
    expect(said.at(-1)).toBe('Connected Check facts output to Reply input.');
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(5);
    act(() => screen.getAllByTestId('canvas--unlink')[0]?.click());
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(4);
    expect(node('User prompt')).toHaveAttribute('aria-description', 'Connected to draft.');
  });

  it('mirrors only a committed edge change: one superseded by a change asked from its callback is not drawn', () => {
    // From inside the connection's callback, press an unlink: that inner change (the four edges
    // minus one) wins, and the connection, superseded, is never committed.
    let nested = false;
    const onEdgesChange = (_edges: CanvasEdgeData[], details: { reason: string }) => {
      if (details.reason !== 'connect-key' || nested) return;
      nested = true;
      screen.getAllByTestId('canvas--unlink')[0]?.click();
    };
    mount({ onEdgesChange });
    act(() => node('Check facts').focus());
    key(node('Check facts'), 'c');
    key(node('Check facts'), 'ArrowDown');
    key(node('Check facts'), 'Enter');
    expect(screen.getAllByTestId('canvas--edge')).toHaveLength(3);
    // What's drawn agrees with the store the descriptions read.
    expect(node('Reply')).toHaveAttribute('aria-description', 'Not connected.');
    expect(node('User prompt')).toHaveAttribute('aria-description', 'Connected to draft.');
  });
});

describe('Keyed details names', () => {
  it('pins each reason union to its senders and each details type to its reason', () => {
    type Pins = [
      // No public api: `setPositions` / `moveTo` (the `imperative` senders) are kernel only.
      Equals<CanvasPositionsChangeReason, 'drag' | 'move-key'>,
      Equals<CanvasPositionsChangeDetails, ChangeDetails<CanvasPositionsChangeReason>>,
      Equals<CanvasEdgesChangeReason, 'drag' | 'connect-key' | 'remove-press'>,
      Equals<CanvasEdgesChangeDetails, ChangeDetails<CanvasEdgesChangeReason>>,
      // `imperative` is an agent's `select`.
      Equals<CanvasSelectionChangeReason, 'item-press' | 'escape-key' | 'lasso' | 'imperative'>,
      Equals<CanvasSelectionChangeDetails, ChangeDetails<CanvasSelectionChangeReason>>,
      // `imperative` is the mount auto-fit (R222).
      Equals<
        CanvasViewportChangeReason,
        | 'wheel'
        | 'drag'
        | 'pinch'
        | 'zoom-key'
        | 'zoom-press'
        | 'fit-press'
        | 'focus-in'
        | 'find-in-page'
        | 'imperative'
      >,
      Equals<CanvasViewportChangeDetails, ChangeDetails<CanvasViewportChangeReason>>,
      Equals<
        CanvasProps['onPositionsChange'],
        | ((
            positions: Record<string, { x: number; y: number }>,
            details: CanvasPositionsChangeDetails,
          ) => void)
        | undefined
      >,
    ];
    const pins: Pins = [true, true, true, true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });
});
