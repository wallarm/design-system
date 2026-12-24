// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK has no unit test for its canvas experiment: these pin what `canvas.tsx` measured on the
// oracle (Task 10 report). jsdom lays nothing out, so `layOut` gives the surface the oracle's
// 1200 × 420 box and every node and port the box its canvas position and the viewport put it at.
import { Profiler } from 'react';

import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import type { Viewport, ViewportReason } from '../../../behaviors/canvas/viewport';
import type { MovePoint } from '../../../behaviors/moving-and-resizing/move';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import type { ChangeDetails } from '../../../kernel/types';
import type {
  CanvasEdgeData,
  CanvasEdgesReason,
  CanvasNodeData,
  CanvasOptions,
  CanvasSelectionReason,
} from '../../../primitives/canvas/canvasPrimitive';
import type { Equals } from '../../../testing/typeEquals';
import { defined, query } from '../../../tests/dom';
import {
  Controls,
  Edge as EdgePart,
  Fit,
  Instructions,
  Lasso,
  Node,
  Port,
  Root,
  Unlink,
  Wire,
  World,
  Zoom,
  ZoomIn,
  ZoomOut,
} from './Canvas';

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
  // A drag's release arms a click swallower until the next task: let it go before the next test.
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
const positions: Record<string, MovePoint> = {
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

type Props = Partial<CanvasOptions> & { shown?: CanvasEdgeData[] };

/** canvas.tsx's Example, with the edges it renders passed in (UI SDK's root render prop). */
function Example({ shown = edges, ...options }: Props) {
  return (
    <Root
      nodes={nodes}
      defaultPositions={positions}
      defaultEdges={edges}
      data-testid='canvas'
      {...options}
    >
      <World>
        <svg data-slot='canvas-edges'>
          {shown.map(edge => (
            <EdgePart key={edge.id} value={edge.id} />
          ))}
          <Wire />
        </svg>
        {shown.map(edge => (
          <Unlink key={edge.id} value={edge.id}>
            ×
          </Unlink>
        ))}
        {nodes.map(node => (
          <Node key={node.id} value={node.id}>
            {node.label}
            {node.inputs && <Port side='in' />}
            {node.outputs && <Port side='out' />}
          </Node>
        ))}
      </World>
      <Lasso />
      <Controls>
        <ZoomOut />
        <Zoom />
        <ZoomIn />
        <Fit />
      </Controls>
      <Instructions>Arrow keys move to the nearest node.</Instructions>
    </Root>
  );
}

const surface = () => screen.getByTestId('canvas');
const world = () => screen.getByTestId('canvas--world');
const node = (id: string) =>
  defined(
    screen
      .getAllByTestId('canvas--node')
      .find(el => el.textContent === nodes.find(n => n.id === id)?.label),
    `node ${id}`,
  );
const port = (id: string, side: 'left' | 'right') =>
  query(node(id), `[data-side=${side}]`, HTMLElement);
const view = () => {
  const [x = 0, y = 0, zoom = 1] = (world().style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
  return { x, y, zoom };
};
const at = (id: string) => ({
  x: Number.parseFloat(node(id).style.left),
  y: Number.parseFloat(node(id).style.top),
});
const selected = () =>
  screen
    .getAllByTestId('canvas--node')
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.textContent);

/** Boxes on screen, as the oracle lays them out: the surface 1200 × 420, nodes 140 × 48, ports 12 × 12. */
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
    for (const p of el.querySelectorAll<HTMLElement>('[data-slot=canvas-port]')) {
      p.getBoundingClientRect = () => {
        const b = box();
        const zoom = view().zoom;
        const left = p.dataset.side === 'left' ? b.left - 6 * zoom : b.right - 6 * zoom;
        return new DOMRect(left, b.top + 18 * zoom, 12 * zoom, 12 * zoom);
      };
    }
  }
}

function pointer(type: string, x: number, y: number, init: { shiftKey?: boolean } = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
    shiftKey: init.shiftKey,
  });
  // jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
  return Object.assign(event, { pointerId: 1, pointerType: 'mouse', isPrimary: true });
}
const frame = () =>
  act(() => {
    rs.advanceTimersByTime(20);
  });
const center = (el: HTMLElement) => {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};
/** Press on `el`, move the pointer in `steps` frames, release. */
function drag(
  el: HTMLElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
  init: { shiftKey?: boolean; release?: boolean } = {},
) {
  act(() => {
    el.dispatchEvent(pointer('pointerdown', from.x, from.y, init));
  });
  // On the pressed element, as the pointer is captured there (the viewport listens on the surface).
  for (let i = 1; i <= 4; i++) {
    act(() => {
      el.dispatchEvent(
        pointer(
          'pointermove',
          from.x + ((to.x - from.x) * i) / 4,
          from.y + ((to.y - from.y) * i) / 4,
          init,
        ),
      );
    });
    frame();
  }
  if (init.release === false) return;
  act(() => {
    el.dispatchEvent(pointer('pointerup', to.x, to.y));
  });
}
const key = (el: HTMLElement, name: string, init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(el, { key: name, ...init });
  });

function mount(props: Props = {}) {
  const result = render(<Example {...props} />);
  layOut();
  // canvas.tsx fits every node a frame after mounting.
  frame();
  return result;
}

describe('canvas primitive (UI SDK canvas.tsx)', () => {
  test('fits every node a frame after mounting, and paints nodes, edges and ports', () => {
    mount();
    expect(world().style.transform).toBe('translate(266px,74px) scale(1)');
    expect(at('search')).toEqual({ x: 176, y: 24 });
    expect(node('search').style.width).toBe('140px');
    expect(node('prompt')).toHaveAttribute('aria-description', 'Connected to search, to draft.');
    expect(node('reply')).toHaveAttribute('aria-description', 'Not connected.');
    expect(node('prompt')).toHaveAttribute('role', 'option');
    expect(world()).toHaveAttribute('role', 'listbox');
    expect(world()).toHaveAttribute('aria-describedby', screen.getByText(/Arrow keys/).id);
    const paths = screen.getAllByTestId('canvas--edge').map(el => el.getAttribute('d'));
    expect(paths).toEqual([
      'M140,136 C187.54,136 128.46,48 176,48',
      'M316,48 C363.54,48 304.46,136 352,136',
      'M140,136 C246,136 246,136 352,136',
      'M492,136 C539.54,136 480.46,48 528,48',
    ]);
    expect(screen.getAllByTestId('canvas--unlink')[0]).toHaveAttribute(
      'aria-label',
      'Disconnect prompt from search',
    );
    expect(screen.getByTestId('canvas--zoom').textContent).toBe('100%');
    expect(port('prompt', 'right').style.touchAction).toBe('none');
  });

  test('control row zooms and fits', () => {
    mount();
    const controls = screen.getByRole('group', { name: 'Zoom' });
    expect(controls).toHaveAttribute('data-slot', 'canvas-controls');
    // A press on the controls neither pans nor clears the selection.
    const before = view();
    act(() => {
      controls.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    });
    expect(view()).toEqual(before);
    act(() => screen.getByTestId('canvas--zoom-in').click());
    expect(world().style.transform).toBe('translate(182.5px,40px) scale(1.25)');
    expect(screen.getByTestId('canvas--zoom').textContent).toBe('125%');
    act(() => screen.getByTestId('canvas--zoom-out').click());
    act(() => screen.getByTestId('canvas--zoom-out').click());
    expect(view().x).toBeCloseTo(332.8);
    expect(view().y).toBeCloseTo(101.2);
    expect(view().zoom).toBe(0.8);
    expect(screen.getByTestId('canvas--zoom').textContent).toBe('80%');
    act(() => screen.getByTestId('canvas--fit').click());
    expect(world().style.transform).toBe('translate(266px,74px) scale(1)');
    expect(screen.getByTestId('canvas--zoom-in')).toHaveAttribute('aria-label', 'Zoom in');
    expect(screen.getByTestId('canvas--fit')).toHaveAttribute('aria-label', 'Fit all nodes');
  });

  test('a press on empty space pans and clears the selection; a click selects, Shift adds', () => {
    mount();
    drag(surface(), { x: 60, y: 30 }, { x: 100, y: 50 });
    expect(world().style.transform).toBe('translate(306px,94px) scale(1)');
    act(() => screen.getByTestId('canvas--fit').click());
    const prompt = center(node('prompt'));
    drag(node('prompt'), prompt, prompt);
    expect(selected()).toEqual(['User prompt']);
    act(() => {
      node('search').dispatchEvent(pointer('pointerdown', 10, 10, { shiftKey: true }));
      document.dispatchEvent(pointer('pointerup', 10, 10));
    });
    expect(selected()).toEqual(['User prompt', 'Search docs']);
    drag(surface(), { x: 60, y: 30 }, { x: 60, y: 30 });
    expect(selected()).toEqual([]);
  });

  test('dragging a selected node moves the group on the 8 px grid; an unselected one alone', () => {
    mount();
    act(() => {
      node('prompt').dispatchEvent(pointer('pointerdown', 340, 210));
      document.dispatchEvent(pointer('pointerup', 340, 210));
      node('search').dispatchEvent(pointer('pointerdown', 520, 120, { shiftKey: true }));
      document.dispatchEvent(pointer('pointerup', 520, 120));
    });
    const from = center(node('search'));
    drag(node('search'), from, { x: from.x + 37, y: from.y + 21 });
    expect(at('prompt')).toEqual({ x: 40, y: 136 });
    expect(at('search')).toEqual({ x: 216, y: 48 });
    expect(said.at(-1)).toBe('2 items moved to 40, 136.');
    // The edges follow the committed positions.
    expect(screen.getAllByTestId('canvas--edge')[0]).toHaveAttribute(
      'd',
      'M180,160 C227.54,160 168.46,72 216,72',
    );
    drag(surface(), { x: 60, y: 30 }, { x: 60, y: 30 });
    const reply = center(node('reply'));
    drag(node('reply'), reply, { x: reply.x - 20, y: reply.y + 11 });
    expect(at('reply')).toEqual({ x: 512, y: 208 });
    expect(selected()).toEqual(['Reply']);
    expect(said.at(-1)).toBe('Reply moved to 512, 208.');
  });

  test('lasso then move moves the group', () => {
    mount();
    const draft = center(node('draft'));
    const check = center(node('check'));
    drag(
      surface(),
      { x: draft.x - 260, y: draft.y + 40 },
      { x: check.x + 10, y: check.y - 40 },
      { shiftKey: true, release: false },
    );
    // Drawing selects nothing yet; the rectangle and the touched nodes paint without a render.
    expect(selected()).toEqual([]);
    expect(node('search')).toHaveAttribute('data-lassoed');
    expect(screen.getByTestId('canvas--lasso').style.display).toBe('');
    act(() => {
      document.dispatchEvent(pointer('pointerup', check.x + 10, check.y - 40));
    });
    expect(selected()).toEqual(['Search docs', 'Draft answer', 'Check facts']);
    expect(said.at(-1)).toBe('3 items selected.');
    const from = center(node('check'));
    drag(node('check'), from, { x: from.x - 30, y: from.y + 30 });
    expect(at('search')).toEqual({ x: 144, y: 56 });
    expect(at('draft')).toEqual({ x: 320, y: 144 });
    expect(at('check')).toEqual({ x: 496, y: 56 });
    expect(at('prompt')).toEqual({ x: 0, y: 112 });
    expect(said.at(-1)).toBe('3 items moved to 144, 56.');
  });

  test('Escape mid-drag puts the node back, and mid-lasso selects nothing', () => {
    mount();
    const from = center(node('draft'));
    drag(node('draft'), from, { x: from.x + 50, y: from.y + 50 }, { release: false });
    expect(node('draft').style.translate).toBe('50px 50px');
    key(node('draft'), 'Escape');
    act(() => {
      document.dispatchEvent(pointer('pointerup', from.x + 50, from.y + 50));
    });
    expect(at('draft')).toEqual({ x: 352, y: 112 });
    expect(node('draft').style.translate).toBe('');
    // The Escape went to the drag, not to clearing the selection.
    expect(selected()).toEqual(['Draft answer']);
    drag(surface(), { x: 20, y: 20 }, { x: 900, y: 400 }, { shiftKey: true, release: false });
    key(document.body, 'Escape');
    act(() => {
      document.dispatchEvent(pointer('pointerup', 900, 400));
    });
    expect(selected()).toEqual(['Draft answer']);
  });

  test('a port drag snaps onto an input and connects; an existing pair stays; the unlink removes it', () => {
    const onEdgesChange = rs.fn();
    mount({ onEdgesChange });
    const from = center(port('check', 'right'));
    const to = center(port('reply', 'left'));
    drag(port('check', 'right'), from, { x: to.x + 10, y: to.y }, { release: false });
    expect(port('reply', 'left')).toHaveAttribute('data-connect', 'target');
    expect(surface()).toHaveAttribute('data-connecting');
    expect(screen.getByTestId('canvas--wire')).toHaveAttribute('data-snapped');
    act(() => {
      document.dispatchEvent(pointer('pointerup', to.x + 10, to.y));
    });
    expect(onEdgesChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'drag' });
    expect(onEdgesChange.mock.calls.at(-1)?.[0].at(-1)).toEqual({
      id: 'check:out->reply:in',
      from: 'check:out',
      to: 'reply:in',
    });
    expect(said.at(-1)).toBe('Connected Check facts output to Reply input.');
    expect(screen.getByTestId('canvas--wire').getAttribute('d')).toBe('');
    expect(surface()).not.toHaveAttribute('data-connecting');
    // The pressed node stays as it was: a port press neither selects nor moves it.
    expect(selected()).toEqual([]);
    onEdgesChange.mockClear();
    act(() => {
      fireEvent.pointerDown(defined(screen.getAllByTestId('canvas--unlink')[0]));
      screen.getAllByTestId('canvas--unlink')[0]?.click();
    });
    expect(onEdgesChange.mock.calls[0]?.[0].map((e: CanvasEdgeData) => e.id)).toEqual([
      'search:out->draft:in',
      'prompt:out->draft:in',
      'draft:out->check:in',
      'check:out->reply:in',
    ]);
    expect(onEdgesChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'remove-press' });
  });

  test('the controls and the 1 key report their own viewport reason; the mount fit stays imperative (R222)', () => {
    const onViewportChange = rs.fn();
    mount({ onViewportChange });
    const reasons = () => onViewportChange.mock.calls.map(call => call[1].reason);
    // The mount fit: the component's own call, with no user event.
    expect(reasons()).toEqual(['imperative']);
    for (const id of ['zoom-in', 'zoom-out', 'zoom-out', 'fit']) {
      act(() => screen.getByTestId(`canvas--${id}`).click());
    }
    expect(reasons()).toEqual([
      'imperative',
      'zoom-press',
      'zoom-press',
      'zoom-press',
      'fit-press',
    ]);
    for (const call of onViewportChange.mock.calls.slice(1)) {
      expect(call[1].event).toBeInstanceOf(MouseEvent);
    }
    act(() => screen.getByTestId('canvas--zoom-in').click());
    act(() => node('draft').focus());
    key(node('draft'), '1');
    expect(onViewportChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'zoom-key',
      event: expect.any(KeyboardEvent),
    });
  });

  test('keys: arrows go spatially, Space selects, Alt moves, zoom keys, C connects and again disconnects, Delete', () => {
    const onEdgesChange = rs.fn();
    mount({ onEdgesChange });
    act(() => node('prompt').focus());
    key(node('prompt'), 'ArrowRight');
    expect(document.activeElement).toBe(node('search'));
    // Search's right: Draft and Check score the same, and the first in the document wins.
    key(node('search'), 'ArrowRight');
    expect(document.activeElement).toBe(node('draft'));
    key(node('draft'), ' ');
    expect(selected()).toEqual(['Draft answer']);
    key(node('draft'), 'ArrowRight', { altKey: true });
    expect(at('draft')).toEqual({ x: 360, y: 112 });
    expect(said.at(-1)).toBe('Draft answer moved to 360, 112.');
    key(node('draft'), 'ArrowDown', { altKey: true, shiftKey: true });
    expect(at('draft')).toEqual({ x: 360, y: 192 });
    key(node('draft'), 'Escape');
    expect(selected()).toEqual([]);
    key(node('draft'), '+');
    expect(view().zoom).toBe(1.25);
    expect(said.at(-1)).toBe('Zoom 125%');
    key(node('draft'), '0');
    expect(view().zoom).toBe(1);
    key(node('draft'), '-');
    expect(view().zoom).toBe(0.8);
    key(node('draft'), '1');
    expect(world().style.transform).toBe('translate(266px,74px) scale(1)');
    act(() => node('search').focus());
    key(node('search'), 'c');
    expect(said.at(-1)).toBe(
      'Connecting from Search docs output. Arrows choose a port, Enter connects, Escape cancels.',
    );
    key(node('search'), 'ArrowRight');
    expect(said.at(-1)).toBe('To Check facts input.');
    key(node('search'), 'ArrowDown');
    expect(said.at(-1)).toBe('To Reply input.');
    key(node('search'), 'Enter');
    expect(said.at(-1)).toBe('Connected Search docs output to Reply input.');
    expect(onEdgesChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'connect-key' });
    // Connecting a pair again disconnects it. UI SDK still says "Connected …" here (not copied).
    key(node('search'), 'c');
    key(node('search'), 'ArrowDown');
    expect(said.at(-1)).toBe('To Draft answer input.');
    key(node('search'), 'Enter');
    expect(said.at(-1)).toBe('Disconnected Search docs output from Draft answer input.');
    expect(
      onEdgesChange.mock.calls
        .at(-1)?.[0]
        .some((e: CanvasEdgeData) => e.id === 'search:out->draft:in'),
    ).toBe(false);
    key(node('search'), 'c');
    key(node('search'), 'Escape');
    expect(said.at(-1)).toBe('Canceled.');
    key(node('search'), 'Delete');
    expect(onEdgesChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'remove-press' });
    expect(onEdgesChange.mock.calls.at(-1)?.[0].map((e: CanvasEdgeData) => e.id)).toEqual([
      'prompt:out->draft:in',
      'draft:out->check:in',
    ]);
    key(node('search'), 'Home');
    expect(document.activeElement).toBe(node('prompt'));
    key(node('prompt'), 'End');
    expect(document.activeElement).toBe(node('reply'));
  });

  test('Tab order matches the oracle: one stop for the nodes, then the controls; unlinks are skipped', () => {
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
    expect(stops[0]).toBe(node('prompt'));
    for (const el of screen.getAllByTestId('canvas--unlink')) {
      expect(el.tabIndex).toBe(-1);
      // Hidden: a pointer's Delete, and the nodes' listbox holds only options.
      expect(el).toHaveAttribute('aria-hidden', 'true');
    }
    // The stop follows focus.
    act(() => node('check').focus());
    expect(node('check').tabIndex).toBe(0);
    expect(node('prompt').tabIndex).toBe(-1);
  });

  test('controlled viewport/selection/positions/edges', () => {
    const viewport: Viewport = { x: 10, y: 20, zoom: 2 };
    const onViewportChange = rs.fn();
    const onSelectionChange = rs.fn();
    const onPositionsChange = rs.fn();
    const onEdgesChange = rs.fn();
    const { rerender } = mount({
      viewport,
      onViewportChange,
      selection: ['reply'],
      onSelectionChange,
      positions,
      onPositionsChange,
      edges: [],
      shown: [],
      onEdgesChange,
    });
    // A controlled viewport is not fitted on mount.
    expect(onViewportChange).not.toHaveBeenCalled();
    expect(world().style.transform).toBe('translate(10px,20px) scale(2)');
    expect(selected()).toEqual(['Reply']);
    expect(node('prompt')).toHaveAttribute('aria-description', 'Not connected.');
    act(() => screen.getByTestId('canvas--zoom-in').click());
    expect(onViewportChange.mock.calls[0]?.[0]).toEqual({ x: -137.5, y: -27.5, zoom: 2.5 });
    expect(world().style.transform).toBe('translate(10px,20px) scale(2)');
    key(node('reply'), 'Escape');
    expect(onSelectionChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(selected()).toEqual(['Reply']);
    key(node('reply'), 'ArrowUp', { altKey: true });
    expect(onPositionsChange.mock.calls[0]?.[0].reply).toEqual({ x: 528, y: 192 });
    expect(at('reply')).toEqual({ x: 528, y: 200 });
    rerender(
      <Example
        viewport={{ x: 0, y: 0, zoom: 1 }}
        selection={[]}
        positions={{ ...positions, reply: { x: 0, y: 0 } }}
        edges={[defined(edges[0], 'the first edge')]}
        shown={[defined(edges[0], 'the first edge')]}
      />,
    );
    expect(world().style.transform).toBe('translate(0px,0px) scale(1)');
    expect(selected()).toEqual([]);
    expect(at('reply')).toEqual({ x: 0, y: 0 });
    expect(node('prompt')).toHaveAttribute('aria-description', 'Connected to search.');
    expect(screen.getByTestId('canvas--zoom').textContent).toBe('100%');
  });

  test('cancel() vetoes each', () => {
    const cancel = (_value: unknown, details: ChangeDetails) => details.cancel();
    mount({
      onViewportChange: cancel,
      onSelectionChange: cancel,
      onPositionsChange: cancel,
      onEdgesChange: cancel,
    });
    // Even the fit on mount.
    expect(world().style.transform).toBe('translate(0px,0px) scale(1)');
    act(() => screen.getByTestId('canvas--zoom-in').click());
    expect(view().zoom).toBe(1);
    act(() => node('draft').focus());
    key(node('draft'), ' ');
    expect(selected()).toEqual([]);
    key(node('draft'), 'ArrowRight', { altKey: true });
    expect(at('draft')).toEqual({ x: 352, y: 112 });
    key(node('draft'), 'Delete');
    expect(node('draft')).toHaveAttribute(
      'aria-description',
      'Connected from search, from prompt, to check.',
    );
  });

  test('0 renders while panning, dragging a node, drawing a lasso or a wire', () => {
    const onRender = rs.fn();
    render(
      <Profiler id='canvas' onRender={onRender}>
        <Example />
      </Profiler>,
    );
    layOut();
    frame();
    const watch = (start: () => void, moves: () => void, end: () => void) => {
      start();
      onRender.mockClear();
      moves();
      expect(onRender).not.toHaveBeenCalled();
      end();
    };
    const move = (x: number, y: number) => {
      for (let i = 1; i <= 10; i++) {
        act(() => {
          document.dispatchEvent(pointer('pointermove', x + i * 5, y + i * 3));
        });
        frame();
      }
    };
    const up = () =>
      act(() => {
        document.dispatchEvent(pointer('pointerup', 0, 0));
      });
    // Panning.
    watch(
      () => act(() => surface().dispatchEvent(pointer('pointerdown', 60, 30))),
      () => {
        for (let i = 1; i <= 10; i++) {
          act(() => {
            surface().dispatchEvent(pointer('pointermove', 60 + i * 5, 30));
          });
        }
        expect(world().style.transform).toBe('translate(316px,74px) scale(1)');
      },
      () => act(() => surface().dispatchEvent(pointer('pointerup', 110, 30))),
    );
    // A node (its press selects it, which renders; the moves don't).
    const prompt = center(node('prompt'));
    watch(
      () => {
        act(() => node('prompt').dispatchEvent(pointer('pointerdown', prompt.x, prompt.y)));
        act(() => {
          document.dispatchEvent(pointer('pointermove', prompt.x + 10, prompt.y));
        });
        frame();
      },
      () => move(prompt.x + 10, prompt.y),
      up,
    );
    // A lasso.
    watch(
      () => {
        act(() => surface().dispatchEvent(pointer('pointerdown', 20, 20, { shiftKey: true })));
      },
      () => move(20, 20),
      up,
    );
    // A wire.
    const out = center(port('draft', 'right'));
    watch(
      () => act(() => port('draft', 'right').dispatchEvent(pointer('pointerdown', out.x, out.y))),
      () => move(out.x, out.y),
      up,
    );
  });
});

describe('CanvasEdgesReason and ViewportReason', () => {
  test('list exactly the words their senders send', () => {
    const edges: Equals<CanvasEdgesReason, 'drag' | 'connect-key' | 'remove-press' | 'imperative'> =
      true;
    const viewport: Equals<
      ViewportReason,
      | 'wheel'
      | 'drag'
      | 'pinch'
      | 'zoom-key'
      | 'zoom-press'
      | 'fit-press'
      | 'focus-in'
      | 'find-in-page'
      | 'imperative'
    > = true;
    expect([edges, viewport]).toEqual([true, true]);
  });
});

describe('CanvasSelectionReason', () => {
  test('lists exactly the words its senders send', () => {
    const exact: Equals<
      CanvasSelectionReason,
      'item-press' | 'escape-key' | 'lasso' | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });
});
