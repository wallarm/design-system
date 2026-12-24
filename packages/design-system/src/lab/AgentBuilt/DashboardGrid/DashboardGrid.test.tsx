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

import { defined } from '../../testing/dom';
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
          <DashboardWidget key={id} value={id} label={LABELS[id] ?? id}>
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

it('Space picks a widget up, arrows move it through a draft, and Space drops it as one change', async () => {
  const { changes, heard } = await setup();
  const move = screen.getByRole('button', { name: 'Move Hosts' });
  move.focus();
  // Arrows do nothing until the widget is picked up.
  await act(() => keys(document, ['ArrowRight']));
  expect(changes).toEqual([]);
  await act(() => keys(document, ['Space']));
  expect(widget('hosts').hasAttribute('data-moving')).toBe(true);
  expect(widget('hosts').hasAttribute('data-dragging')).toBe(false);
  expect(heard.at(-1)).toBe('Picked up Hosts, column 1, row 3.');

  await act(() => keys(document, ['ArrowRight', 'ArrowUp']));
  // The draft shows where it lands: Hosts covers row 2 under Traffic, which moves down below it.
  expect(area('hosts')).toEqual(['2 / span 4', '2 / span 1']);
  expect(area('traffic')).toEqual(['1 / span 6', '3 / span 2']);
  expect(heard.at(-1)).toBe('Hosts, column 2, row 2.');
  expect(changes).toEqual([]);

  await act(() => keys(document, ['Space']));
  expect(changes).toHaveLength(1);
  expect(changes[0]?.[0]).toEqual({
    traffic: { x: 0, y: 2, w: 6, h: 2 },
    attacks: { x: 6, y: 0, w: 6, h: 2 },
    hosts: { x: 1, y: 1, w: 4, h: 1 },
  });
  expect(changes[0]?.[1]).toMatchObject({
    reason: 'move-key',
    widget: 'hosts',
    action: 'move',
    source: 'keyboard',
  });
  expect(heard.at(-1)).toBe('Dropped Hosts at column 2, row 2.');
  expect(widget('hosts').hasAttribute('data-moving')).toBe(false);
  expect(document.activeElement).toBe(move);
});

it('Escape puts a picked-up widget back, and Enter drops a widget that did not move with no change', async () => {
  const { changes, heard } = await setup();
  screen.getByRole('button', { name: 'Move Hosts' }).focus();
  await act(() => keys(document, ['Enter', 'ArrowRight', 'ArrowRight', 'Escape']));
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
  expect(heard.at(-1)).toBe('Moved Hosts back to column 1, row 3.');
  await act(() => keys(document, ['Enter', 'Enter']));
  expect(heard.at(-1)).toBe('Dropped Hosts at column 1, row 3.');
  expect(changes).toEqual([]);
});

it('scrolls a widget the keyboard moves into view, so its focused control stays visible', async () => {
  // jsdom has no scrollIntoView.
  const scroll = rstest.fn();
  Element.prototype.scrollIntoView = scroll;
  try {
    await setup();
    screen.getByRole('button', { name: 'Move Hosts' }).focus();
    await act(() => keys(document, ['Space', 'ArrowUp']));
    expect(scroll.mock.contexts.at(-1)).toBe(widget('hosts'));
    expect(scroll.mock.calls.at(-1)).toEqual([{ block: 'nearest', inline: 'nearest' }]);
  } finally {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
});

it('Tab or leaving the control puts a picked-up widget back', async () => {
  const { changes } = await setup();
  const move = screen.getByRole('button', { name: 'Move Hosts' });
  move.focus();
  await act(() => keys(document, ['Space', 'ArrowRight']));
  expect(area('hosts')).toEqual(['2 / span 4', '3 / span 1']);
  await act(() => keys(document, ['Tab']));
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
  move.focus();
  await act(() => keys(document, ['Space', 'ArrowRight']));
  await act(async () => move.blur());
  expect(area('hosts')).toEqual(['1 / span 4', '3 / span 1']);
  expect(widget('hosts').hasAttribute('data-moving')).toBe(false);
  expect(changes).toEqual([]);
});

it('stops at the edges and swallows other keys while picked up', async () => {
  const { changes } = await setup();
  screen.getByRole('button', { name: 'Move Attacks' }).focus();
  await act(() => keys(document, ['Space', 'ArrowRight', 'ArrowUp', 'Alt+ArrowLeft', 'Home']));
  expect(area('attacks')).toEqual(['7 / span 6', '1 / span 2']);
  await act(() => keys(document, ['Space']));
  expect(changes).toEqual([]);
});

it('the corner picks up a resize, never past the last column', async () => {
  const { changes, heard } = await setup();
  screen.getByRole('button', { name: 'Resize Hosts' }).focus();
  await act(() => keys(document, ['Space']));
  expect(heard.at(-1)).toBe('Resizing Hosts, 4 columns by 1 row.');
  expect(widget('hosts').hasAttribute('data-resizing')).toBe(true);
  await act(() => keys(document, ['ArrowRight', 'ArrowDown']));
  expect(area('hosts')).toEqual(['1 / span 5', '3 / span 2']);
  expect(heard.at(-1)).toBe('Hosts, 5 columns by 2 rows.');
  await act(() => keys(document, ['Enter']));
  expect(changes.at(-1)?.[1]).toMatchObject({
    reason: 'move-key',
    action: 'resize',
    widget: 'hosts',
  });
  expect(heard.at(-1)).toBe('Resized Hosts to 5 columns by 2 rows.');
  await act(() =>
    keys(document, [
      'Space',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowUp',
      'ArrowUp',
      'Space',
    ]),
  );
  expect(area('hosts')).toEqual(['1 / span 1', '3 / span 1']);
  screen.getByRole('button', { name: 'Resize Attacks' }).focus();
  await act(() => keys(document, ['Space', 'ArrowRight', 'Space']));
  expect(area('attacks')).toEqual(['7 / span 6', '1 / span 2']);
  expect(changes).toHaveLength(2);
});

it('swaps left and right in a right-to-left page', async () => {
  await setup('rtl');
  screen.getByRole('button', { name: 'Move Hosts' }).focus();
  await act(() => keys(document, ['Space', 'ArrowLeft', 'Space']));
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

it('dragging the handle keeps the widget under the pointer, draws its drop slot, and commits once on release', async () => {
  const restore = stubBoxes();
  try {
    const { changes, heard } = await setup();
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
    // The draft puts Hosts at its new cell, the grid draws the slot there, and the widget rides the pointer.
    expect(widget('hosts').hasAttribute('data-dragging')).toBe(true);
    expect(area('hosts')).toEqual(['5 / span 4', '1 / span 1']);
    const grid = screen.getByTestId('dash');
    expect(grid.hasAttribute('data-dropping')).toBe(true);
    expect(grid.style.getPropertyValue('--dashboard-drop-column')).toBe('5 / span 4');
    expect(widget('hosts').style.getPropertyValue('--drag-x')).toBe('400px');
    expect(widget('hosts').style.getPropertyValue('--drag-y')).toBe('-100px');
    expect(area('attacks')).toEqual(['7 / span 6', '2 / span 2']);
    expect(heard).toContain('Picked up Hosts, column 1, row 3.');
    expect(changes).toEqual([]);

    await act(async () => {
      pointer('pointerup', document, 410, 10);
    });
    await frame();
    expect(changes).toHaveLength(1);
    expect(changes[0]?.[1]).toMatchObject({ reason: 'drag', widget: 'hosts', action: 'move' });
    expect(changes[0]?.[0].hosts).toEqual({ x: 4, y: 0, w: 4, h: 1 });
    expect(widget('hosts').style.getPropertyValue('--drag-x')).toBe('');
    expect(grid.hasAttribute('data-dropping')).toBe(false);
    expect(heard.at(-1)).toBe('Dropped Hosts at column 5, row 1.');
  } finally {
    restore();
  }
});

it('with preview, a copy rides the pointer and the widget stays as the slot it lands in', async () => {
  const restore = stubBoxes();
  try {
    const changes: Change[] = [];
    render(
      <Board
        extra={{ 'data-testid': 'dash', preview: true }}
        onValueChange={(v, d) => changes.push([v, d])}
      />,
    );
    await act(() => settle());
    const handle = screen.getByRole('button', { name: 'Move Hosts' });
    await act(async () => {
      pointer('pointerdown', handle, 10, 110);
    });
    await act(async () => {
      pointer('pointermove', document, 410, 10);
    });
    await frame();
    const copy = document.querySelector<HTMLElement>('[data-drag-preview]');
    expect(copy?.getAttribute('aria-hidden')).toBe('true');
    expect(copy?.hasAttribute('data-dragging')).toBe(false);
    expect(copy?.style.translate).toBe('400px -100px');
    expect(widget('hosts').hasAttribute('data-dragging')).toBe(true);
    expect(widget('hosts').style.getPropertyValue('--drag-x')).toBe('');
    expect(screen.getByTestId('dash').hasAttribute('data-dropping')).toBe(false);
    expect(area('hosts')).toEqual(['5 / span 4', '1 / span 1']);
    await act(async () => {
      pointer('pointerup', document, 410, 10);
    });
    await frame();
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
    expect(changes).toHaveLength(1);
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
    // Two rows down, but a resize grows the grid by at most the widget's own height (one row) per drag.
    expect(area('hosts')).toEqual(['1 / span 6', '3 / span 2']);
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
          <DashboardWidget key={id} value={id} label={LABELS[id] ?? id}>
            <DashboardWidgetHandle />
          </DashboardWidget>
        ))}
      </DashboardGrid>
    );
  }
  render(<Controlled />);
  await act(() => settle());
  screen.getByRole('button', { name: 'Move Traffic' }).focus();
  await act(() => keys(document, ['Space', 'ArrowDown', 'Space']));
  // The old value shows again once the late-value wait (1 s) passes.
  await act(() => new Promise(resolve => setTimeout(resolve, 1000)));
  expect(area('traffic')).toEqual(['1 / span 6', '1 / span 2']);
  screen.getByRole('button', { name: 'Move Hosts' }).focus();
  await act(() => keys(document, ['Space', 'ArrowRight', 'Space']));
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
  for (const entry of entries) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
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
  const root = (element: { container: Element }) =>
    defined(element.container.firstElementChild, 'the root');
  const markup =
    '<root aria-label="Dashboard"><widget value="a" label="A"><handle value="a" label="A"></handle><resize value="a" label="A"></resize></widget><hint kind="move">Move</hint><hint kind="resize">Resize</hint></root>';
  const report = await checkComponent(
    extra =>
      root(
        render(
          <DashboardGrid aria-label='Dashboard' defaultValue={LAYOUT} {...extra}>
            {Object.keys(LAYOUT).map(id => (
              <DashboardWidget key={id} value={id} label={LABELS[id] ?? id}>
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
        // No direction keys: arrows move only a picked-up widget. The right-to-left test covers them.
        markup,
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
