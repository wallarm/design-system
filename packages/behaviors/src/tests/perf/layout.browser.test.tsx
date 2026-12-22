// Real-browser count gates for the drags: per pointer move, the layout reads, style writes and
// frames asked for, and forced layouts (a geometry read after a write in the same frame). Each
// move waits a drawn frame, as a person's pointer does. Run with `pnpm test:browser`;
// PERF_REPORT=1 prints every move's counts. Measured in headless Chromium on 2026-12-09.

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { seriesModel } from '../../collections/chartModel';
import { pointScale } from '../../geometry/bandScale';
import { linearScale } from '../../geometry/linearScale';
import { cartesian } from '../../primitives/chart/chartLayout';
import { ChartCursor, ChartPlot, ChartRoot } from '../../react/parts/chart/index';
import * as Drawer from '../../react/parts/drawer/Drawer';
import * as Resizable from '../../react/parts/resizable/Resizable';
import * as ScrollArea from '../../react/parts/scrollArea/ScrollArea';
import * as Slider from '../../react/parts/slider/Slider';
import { trustedEvent } from '../../testing';
import { countLayout, type LayoutCounter } from './layout';

// The most one pointer move may do: layout reads, style writes (`style` attribute changes) and
// frames asked for. No move may force a layout, except a named gap's `forced` on the first move.
// Each gate also checks the counts don't grow: the last move does what the middle one did.
type Budget = { reads: number; writes: number; frames: number; forced?: number; why: string };

const budgets = {
  'slider.drag': {
    reads: 4,
    writes: 2,
    frames: 0,
    why: 'Zag measures the control box and the thumb size (offsetWidth/Height) on each move, then writes the thumb and range vars.',
  },
  'resizable.drag': {
    reads: 0,
    writes: 2,
    frames: 1,
    why: 'The panel sizes were read when the drag started; a move writes the two panel sizes, in a frame.',
  },
  'scrollArea.thumb-drag': {
    reads: 22,
    writes: 3,
    frames: 0,
    forced: 1,
    why: "The move reads the viewport and the bar (Zag), the scroll event that follows reads them again for the thumb and the edges before writing. Gap: the first move turns `data-scrolling` on before that scroll event's reads, which lays out once per gesture (the drag sets it so jsdom, which fires no scroll, sees it too); scrollAreaPrimitive.ts `drag`.",
  },
  'scrollArea.wheel': {
    reads: 18,
    writes: 3,
    frames: 0,
    why: 'Each scroll event reads the viewport metrics and the bar, then writes the thumb and the overflow vars.',
  },
  'drawer.sheet-drag': {
    reads: 1,
    writes: 2,
    frames: 1,
    why: 'The drag start reads where the sheet is drawn (getComputedStyle) once; a move writes the translate and the backdrop opacity, in a frame.',
  },
  'chart.hover': {
    reads: 0,
    writes: 3,
    frames: 0,
    why: 'The plot rect was read when the pointer came in; a move into a new column picks through the layout (no DOM) and writes the three --chart-* vars that changed (x, left, y); a move inside a column writes none.',
  },
} satisfies Record<string, Budget>;

let counter: LayoutCounter | undefined;
afterEach(() => {
  counter?.restore();
  counter = undefined;
});

const center = (el: Element) => {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

const pointer = (type: string, x: number, y: number, pointerType = 'mouse', buttons = 1) =>
  trustedEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: x,
      clientY: y,
      button: type === 'pointermove' ? -1 : 0,
      buttons: type === 'pointerup' ? 0 : buttons,
      pointerId: 1,
      pointerType,
      isPrimary: true,
    }),
  );

const settle = async () => {
  for (let i = 0; i < 3; i++) await act(() => new Promise(resolve => setTimeout(resolve, 20)));
};

/**
 * Presses `el`, sends `steps` moves of `step` px (each in its own frame), releases, and checks
 * each move's counts against the budget.
 */
async function drag(
  name: keyof typeof budgets,
  el: Element,
  step: { x: number; y: number },
  steps: number,
  pointerType = 'mouse',
) {
  let { x, y } = center(el);
  await act(async () => {
    // The pointer comes over the part before it presses, as a person's does.
    if (pointerType === 'mouse') el.dispatchEvent(pointer('pointermove', x, y, pointerType, 0));
    el.dispatchEvent(pointer('pointerdown', x, y, pointerType));
  });
  await settle();
  // A capturing drag listens on the pressed part; what bubbles from it reaches the document too.
  const at = () => (el.isConnected ? el : document);
  const active = counter ?? countLayout();
  counter = active;
  const moves: Record<string, number>[] = [];
  for (let i = 0; i < steps; i++) {
    x += step.x;
    y += step.y;
    active.reset();
    await act(async () => {
      at().dispatchEvent(pointer('pointermove', x, y, pointerType));
      await active.frame();
    });
    moves.push(active.read());
  }
  active.restore();
  counter = undefined;
  await act(async () => {
    at().dispatchEvent(pointer('pointerup', x, y, pointerType));
  });
  await settle();
  check(name, moves);
}

function check(name: keyof typeof budgets, moves: Record<string, number>[]) {
  // biome-ignore lint/suspicious/noConsole: the report PERF_REPORT asks for
  if (process.env.PERF_REPORT) console.log(`[layout] ${name}`, JSON.stringify(moves));
  const budget: Budget = budgets[name];
  const most = (key: string, list = moves) => Math.max(...list.map(move => move[key] ?? 0));
  expect({ name, forced: most('forced', moves.slice(1)), first: moves[0]?.forced }).toEqual({
    name,
    forced: 0,
    first: budget.forced ?? 0,
  });
  expect({ name, reads: most('reads'), writes: most('writes'), frames: most('frames') }).toEqual({
    name,
    reads: budget.reads,
    writes: budget.writes,
    frames: budget.frames,
  });
  expect(moves.at(-1)).toEqual(moves[Math.floor(moves.length / 2)]);
}

describe('layout per pointer move (real browser)', () => {
  it('slider: a 50-step thumb drag', async () => {
    render(
      <Slider.Root data-testid='slider' defaultValue={[0]} min={0} max={100}>
        <Slider.Control style={{ position: 'relative', width: 400, height: 20 }}>
          <Slider.Track style={{ height: 4 }}>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumb
            index={0}
            aria-label='Value'
            data-testid='thumb'
            style={{ position: 'absolute', width: 16, height: 16 }}
          />
        </Slider.Control>
        <Slider.HiddenInput index={0} />
      </Slider.Root>,
    );
    await settle();
    await drag('slider.drag', screen.getByTestId('thumb'), { x: 6, y: 0 }, 50);
    expect(Number(screen.getByRole('slider').getAttribute('aria-valuenow'))).toBeGreaterThan(50);
  });

  it('resizable: a 50-step separator drag', async () => {
    render(
      <Resizable.Root data-testid='root' style={{ width: 600, height: 100 }}>
        <Resizable.Panel id='a' />
        <Resizable.Handle id='h' data-testid='h' aria-label='Resize' style={{ width: 4 }} />
        <Resizable.Panel id='b' />
      </Resizable.Root>,
    );
    await settle();
    const before = screen.getByTestId('h').getAttribute('aria-valuenow');
    await drag('resizable.drag', screen.getByTestId('h'), { x: 3, y: 0 }, 50);
    expect(screen.getByTestId('h').getAttribute('aria-valuenow')).not.toBe(before);
  });

  const area = () => (
    <ScrollArea.Root data-testid='area' style={{ position: 'relative', width: 300, height: 200 }}>
      <ScrollArea.Viewport
        data-testid='viewport'
        style={{ width: '100%', height: '100%', overflow: 'scroll' }}
      >
        <ScrollArea.Content>
          <div style={{ height: 4000 }}>long</div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        data-testid='bar'
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 10 }}
      >
        <ScrollArea.Thumb
          data-testid='thumb'
          style={{ width: 10, height: 'var(--thumb-height)', background: 'gray' }}
        />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );

  it('scroll area: a 50-step thumb drag', async () => {
    render(area());
    await settle();
    await drag('scrollArea.thumb-drag', screen.getByTestId('thumb'), { x: 0, y: 2 }, 50);
    expect(screen.getByTestId('viewport').scrollTop).toBeGreaterThan(0);
  });

  it('scroll area: 50 wheel steps', async () => {
    render(area());
    await settle();
    const viewport = screen.getByTestId('viewport');
    counter = countLayout();
    const moves: Record<string, number>[] = [];
    for (let i = 0; i < 50; i++) {
      counter.reset();
      await act(async () => {
        viewport.dispatchEvent(
          new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 20 }),
        );
        // A wheel the page doesn't prevent scrolls natively; the scroll event follows.
        viewport.scrollBy(0, 20);
        await counter?.frame();
      });
      moves.push(counter.read());
    }
    check('scrollArea.wheel', moves);
    expect(viewport.scrollTop).toBeGreaterThan(0);
  });

  it('drawer: opens, then a 50-step sheet drag', async () => {
    render(
      <Drawer.Root data-testid='drawer' snapPoints={[0.5, 1]}>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content style={{ position: 'fixed', left: 0, right: 0, bottom: 0, height: 400 }}>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.Close>Done</Drawer.Close>
          </Drawer.Content>
        </Drawer.Positioner>
      </Drawer.Root>,
    );
    await act(async () => {
      screen.getByRole('button', { name: 'Open' }).click();
    });
    await settle();
    await drag('drawer.sheet-drag', screen.getByRole('heading'), { x: 0, y: 2 }, 50, 'touch');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('chart: 50 pointer moves across a line chart', async () => {
    const model = seriesModel(
      Array.from({ length: 100 }, (_, i) => i),
      { x: i => i, series: [{ key: 'a', label: 'A', value: i => (i * 37) % 100 }] },
    );
    render(
      <ChartRoot model={model} label='A'>
        <ChartPlot
          data-testid='plot'
          style={{ position: 'relative', width: 400, height: 200 }}
          layout={(size, m, rows) =>
            cartesian(m, {
              x: pointScale(m.columns.length, [0, size.width]).center,
              y: linearScale([0, 100], [size.height, 0]),
              visibleRows: rows,
            })
          }
        >
          <ChartCursor />
        </ChartPlot>
      </ChartRoot>,
    );
    await settle();
    const plot = screen.getByTestId('plot');
    let { x, y } = center(plot);
    await act(async () => {
      plot.dispatchEvent(pointer('pointermove', x - 1, y, 'mouse', 0));
    });
    await settle();
    counter = countLayout();
    const moves: Record<string, number>[] = [];
    for (let i = 0; i < 50; i++) {
      x += 2;
      counter.reset();
      await act(async () => {
        plot.dispatchEvent(pointer('pointermove', x, y, 'mouse', 0));
        await counter?.frame();
      });
      moves.push(counter.read());
    }
    check('chart.hover', moves);
    expect(plot.getAttribute('aria-activedescendant')).toBeTruthy();
  });
});
