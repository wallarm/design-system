import { useState } from 'react';
import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';
import { dashboardGrid } from './dashboardGridPrimitive';
import {
  DashboardGrid,
  type DashboardGridChangeDetails,
  type DashboardLayout,
  DashboardWidget,
  DashboardWidgetHandle,
  DashboardWidgetResize,
  placeWidget,
} from './index';

const LAYOUT: DashboardLayout = {
  traffic: { x: 0, y: 0, w: 6, h: 2 },
  attacks: { x: 6, y: 0, w: 6, h: 2 },
  hosts: { x: 0, y: 2, w: 4, h: 1 },
};
const LABELS: Record<string, string> = { traffic: 'Traffic', attacks: 'Attacks', hosts: 'Hosts' };

type Change = [DashboardLayout, DashboardGridChangeDetails];

function Board({
  onValueChange,
  extra,
  dir,
}: {
  onValueChange?: (value: DashboardLayout, details: DashboardGridChangeDetails) => void;
  extra?: object;
  dir?: 'rtl' | undefined;
}) {
  return (
    <div dir={dir}>
      <DashboardGrid
        aria-label='Dashboard'
        defaultValue={LAYOUT}
        onValueChange={onValueChange}
        {...extra}
      >
        {Object.keys(LAYOUT).map(id => (
          <DashboardWidget key={id} value={id} label={LABELS[id]!}>
            <DashboardWidgetHandle />
            <h3>{LABELS[id]}</h3>
            <DashboardWidgetResize />
          </DashboardWidget>
        ))}
      </DashboardGrid>
    </div>
  );
}

const widget = (id: string) => screen.getByTestId(`dash--widget-${id}`);
const area = (id: string) => [
  widget(id).style.getPropertyValue('--dashboard-column'),
  widget(id).style.getPropertyValue('--dashboard-row'),
];

async function setup(dir?: 'rtl') {
  const changes: Change[] = [];
  const heard: string[] = [];
  setAnnouncer(text => heard.push(text));
  render(
    <Board
      dir={dir}
      extra={{ 'data-testid': 'dash' }}
      onValueChange={(v, d) => changes.push([v, d])}
    />,
  );
  await act(() => settle());
  return { changes, heard };
}

it('places widgets on the grid from the layout and names every control', async () => {
  await setup();
  expect(area('traffic')).toEqual(['1 / span 6', '1 / span 2']);
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
  expect(screen.getByRole('group', { name: 'Dashboard' })).toBeTruthy();
  expect(screen.getByRole('group', { name: 'Traffic' })).toBeTruthy();
  const move = screen.getByRole('button', { name: 'Move Traffic' });
  expect(move.getAttribute('aria-describedby')).toBe(screen.getByTestId('dash--hint-move').id);
  expect(screen.getByRole('button', { name: 'Resize Hosts' })).toBeTruthy();
  expect(screen.getByTestId('dash--widget-traffic--handle')).toBe(move);
});

it('arrows on the handle move a widget a cell, and widgets in the way move down', async () => {
  const { changes, heard } = await setup();
  const move = screen.getByRole('button', { name: 'Move Hosts' });
  move.focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(area('hosts')).toEqual(['2 / span 4', '3 / span 1']);
  expect(changes.at(-1)?.[1]).toMatchObject({
    reason: 'step-key',
    widget: 'hosts',
    action: 'move',
    source: 'keyboard',
  });
  expect(heard.at(-1)).toBe('Hosts moved to column 2, row 3');

  await act(() => keys(document, ['ArrowUp']));
  // Hosts now covers rows 2..2 under Traffic: Traffic is pushed down below it.
  expect(changes.at(-1)?.[0]).toEqual({
    traffic: { x: 0, y: 2, w: 6, h: 2 },
    attacks: { x: 6, y: 0, w: 6, h: 2 },
    hosts: { x: 1, y: 1, w: 4, h: 1 },
  });
  expect(document.activeElement).toBe(move);
});

it('stops at the edges and leaves other keys alone', async () => {
  const { changes } = await setup();
  screen.getByRole('button', { name: 'Move Attacks' }).focus();
  await act(() => keys(document, ['ArrowRight', 'ArrowUp', 'Alt+ArrowLeft', 'Home']));
  expect(changes).toEqual([]);
  expect(area('attacks')).toEqual(['7 / span 6', '1 / span 2']);
});

it('arrows on the corner resize a widget, never past the last column', async () => {
  const { changes, heard } = await setup();
  screen.getByRole('button', { name: 'Resize Hosts' }).focus();
  await act(() => keys(document, ['ArrowRight', 'ArrowDown']));
  expect(area('hosts')).toEqual(['1 / span 5', '3 / span 2']);
  expect(changes.at(-1)?.[1]).toMatchObject({
    reason: 'step-key',
    action: 'resize',
    widget: 'hosts',
  });
  expect(heard.at(-1)).toBe('Hosts resized to 5 columns by 2 rows');
  await act(() =>
    keys(document, [
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowUp',
      'ArrowUp',
    ]),
  );
  expect(area('hosts')).toEqual(['1 / span 1', '3 / span 1']);
  screen.getByRole('button', { name: 'Resize Attacks' }).focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(area('attacks')).toEqual(['7 / span 6', '1 / span 2']);
});

it('swaps left and right in a right-to-left page', async () => {
  await setup('rtl');
  screen.getByRole('button', { name: 'Move Hosts' }).focus();
  await act(() => keys(document, ['ArrowLeft']));
  expect(area('hosts')).toEqual(['2 / span 4', '3 / span 1']);
});

// jsdom has no layout: give the grid and each widget a box, 100px a column, 50px a row, no gap.
function stubBoxes() {
  const proto = HTMLElement.prototype;
  const original = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function (this: HTMLElement) {
    const id = this.getAttribute('data-testid')?.match(/^dash--widget-(\w+)$/)?.[1];
    const box = id ? LAYOUT[id] : undefined;
    if (box) return new DOMRect(box.x * 100, box.y * 50, box.w * 100, box.h * 50);
    if (this.getAttribute('data-testid') === 'dash') return new DOMRect(0, 0, 1200, 600);
    return original.call(this);
  };
  return () => {
    proto.getBoundingClientRect = original;
  };
}

const pointer = (type: string, target: EventTarget, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerId: 1,
      isPrimary: true,
      clientX: x,
      clientY: y,
      pointerType: 'mouse',
    }),
  );
const frame = () => act(() => new Promise(resolve => setTimeout(resolve, 40)));

it('dragging the handle shows a preview and a drop slot, and commits once on release', async () => {
  const restore = stubBoxes();
  try {
    const { changes } = await setup();
    const handle = screen.getByRole('button', { name: 'Move Hosts' });
    await act(async () => {
      pointer('pointerdown', handle, 10, 110);
    });
    await act(async () => {
      pointer('pointermove', document, 30, 112);
    });
    await frame();
    await act(async () => {
      pointer('pointermove', document, 410, 10);
    });
    await frame();
    // The widget stays in the grid as the dashed slot where it will land, and a copy follows the pointer.
    expect(widget('hosts').hasAttribute('data-dragging')).toBe(true);
    expect(area('hosts')).toEqual(['5 / span 4', '1 / span 1']);
    expect(document.querySelector('[data-drag-preview]')).toBeTruthy();
    expect(area('attacks')).toEqual(['7 / span 6', '2 / span 2']);
    expect(changes).toEqual([]);

    await act(async () => {
      pointer('pointerup', document, 410, 10);
    });
    await frame();
    expect(changes).toHaveLength(1);
    expect(changes[0]?.[1]).toMatchObject({ reason: 'drag', widget: 'hosts', action: 'move' });
    expect(changes[0]?.[0].hosts).toEqual({ x: 4, y: 0, w: 4, h: 1 });
  } finally {
    restore();
  }
});

it('Escape during a drag puts every widget back and commits nothing', async () => {
  const restore = stubBoxes();
  try {
    const { changes } = await setup();
    const corner = screen.getByRole('button', { name: 'Resize Hosts' });
    await act(async () => {
      pointer('pointerdown', corner, 390, 140);
    });
    await act(async () => {
      pointer('pointermove', document, 600, 240);
    });
    await frame();
    expect(widget('hosts').hasAttribute('data-resizing')).toBe(true);
    expect(area('hosts')).toEqual(['1 / span 6', '3 / span 3']);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await frame();
    expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
    expect(widget('hosts').hasAttribute('data-resizing')).toBe(false);
    expect(changes).toEqual([]);
  } finally {
    restore();
  }
});

it('a controlled grid shows only the layout its parent keeps', async () => {
  const seen = rstest.fn();
  function Controlled() {
    const [value, setValue] = useState(LAYOUT);
    return (
      <DashboardGrid
        aria-label='Dashboard'
        data-testid='dash'
        value={value}
        onValueChange={(next, details) => {
          seen(details.widget);
          if (details.widget !== 'traffic') setValue(next);
        }}
      >
        {Object.keys(value).map(id => (
          <DashboardWidget key={id} value={id} label={LABELS[id]!}>
            <DashboardWidgetHandle />
          </DashboardWidget>
        ))}
      </DashboardGrid>
    );
  }
  render(<Controlled />);
  await act(() => settle());
  screen.getByRole('button', { name: 'Move Traffic' }).focus();
  await act(() => keys(document, ['ArrowDown']));
  expect(area('traffic')).toEqual(['1 / span 6', '1 / span 2']);
  screen.getByRole('button', { name: 'Move Hosts' }).focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(area('hosts')).toEqual(['2 / span 4', '3 / span 1']);
  expect(seen.mock.calls).toEqual([['traffic'], ['hosts']]);
});

it('placeWidget pushes a chain of widgets down and keeps the rest', () => {
  const layout = {
    a: { x: 0, y: 0, w: 4, h: 1 },
    b: { x: 0, y: 1, w: 4, h: 1 },
    c: { x: 4, y: 0, w: 4, h: 1 },
  };
  expect(placeWidget(layout, 'c', { x: 2, y: 0, w: 4, h: 2 })).toEqual({
    a: { x: 0, y: 2, w: 4, h: 1 },
    b: { x: 0, y: 3, w: 4, h: 1 },
    c: { x: 2, y: 0, w: 4, h: 2 },
  });
});

it('an agent can find the grid and move and resize its widgets', async () => {
  const agent = createAgent();
  const { changes } = await setup();
  const entries = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of entries)
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  expect(entries.map(entry => entry.label)).toContain('Dashboard');
  const result = await agent.act({
    steps: [
      { ref: 'Dashboard', action: 'move', args: ['hosts', 8, 2] },
      { ref: 'Dashboard', action: 'resize', args: ['traffic', 3, 1] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(area('hosts')).toEqual(['9 / span 4', '3 / span 1']);
  expect(area('traffic')).toEqual(['1 / span 3', '1 / span 1']);
  expect(changes.at(-1)?.[1].source).toBe('agent');
});

it('DashboardGrid passes checkComponent', async () => {
  const root = (element: { container: Element }) => element.container.firstElementChild as Element;
  const markup =
    '<root aria-label="Dashboard"><widget value="a" label="A"><handle value="a" label="A"></handle><resize value="a" label="A"></resize></widget><hint kind="move">Move</hint><hint kind="resize">Resize</hint></root>';
  const report = await checkComponent(
    extra =>
      root(
        render(
          <DashboardGrid aria-label='Dashboard' defaultValue={LAYOUT} {...extra}>
            {Object.keys(LAYOUT).map(id => (
              <DashboardWidget key={id} value={id} label={LABELS[id]!}>
                <DashboardWidgetHandle />
                <DashboardWidgetResize />
              </DashboardWidget>
            ))}
          </DashboardGrid>,
        ),
      ),
    {
      name: 'DashboardGrid',
      act,
      parts: {
        DashboardWidget: (extra, part) =>
          root(
            render(
              <DashboardGrid aria-label='Dashboard' defaultValue={LAYOUT} {...extra}>
                <DashboardWidget value='traffic' label='Traffic' {...part}>
                  <DashboardWidgetHandle />
                </DashboardWidget>
              </DashboardGrid>,
            ),
          ),
        DashboardWidgetHandle: (extra, part) =>
          root(
            render(
              <DashboardGrid aria-label='Dashboard' defaultValue={LAYOUT} {...extra}>
                <DashboardWidget value='traffic' label='Traffic'>
                  <DashboardWidgetHandle {...part} />
                </DashboardWidget>
              </DashboardGrid>,
            ),
          ),
        DashboardWidgetResize: (extra, part) =>
          root(
            render(
              <DashboardGrid aria-label='Dashboard' defaultValue={LAYOUT} {...extra}>
                <DashboardWidget value='traffic' label='Traffic'>
                  <DashboardWidgetResize {...part} />
                </DashboardWidget>
              </DashboardGrid>,
            ),
          ),
      },
      primitive: fixture(
        dashboardGrid,
        { defaultValue: { a: { x: 0, y: 0, w: 2, h: 1 } } },
        markup,
        ['ArrowRight', 'ArrowLeft'],
      ),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok, formatReport(report)).toBe(true);
});

it('an agent layout lands only when every box fits', async () => {
  const agent = createAgent();
  const { changes } = await setup();
  const overlapping = { ...LAYOUT, hosts: { x: 2, y: 0, w: 4, h: 1 } };
  const r0 = await agent.act({
    steps: [{ ref: 'Dashboard', action: 'setValue', args: [overlapping] }],
  });
  expect(r0.ok).toBe(false);
  expect(r0.error?.message).toMatch(/didn't take/);
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
  expect(changes).toEqual([]);
  const moved = { ...LAYOUT, hosts: { x: 8, y: 2, w: 4, h: 1 } };
  const result = await agent.act({
    steps: [{ ref: 'Dashboard', action: 'setValue', args: [moved] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(area('hosts')).toEqual(['9 / span 4', '3 / span 1']);
});

it('a disabled grid refuses moves and disables its handles', async () => {
  const agent = createAgent();
  const changes: Change[] = [];
  render(
    <DashboardGrid
      aria-label='Dashboard'
      data-testid='dash'
      disabled
      defaultValue={LAYOUT}
      onValueChange={(v, d) => changes.push([v, d])}
    >
      <DashboardWidget value='hosts' label='Hosts'>
        <DashboardWidgetHandle />
      </DashboardWidget>
    </DashboardGrid>,
  );
  await act(() => settle());
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Move Hosts' }).disabled).toBe(true);
  await agent.act({ steps: [{ ref: 'Dashboard', action: 'move', args: ['hosts', 8, 2] }] });
  expect(changes).toEqual([]);
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
});
