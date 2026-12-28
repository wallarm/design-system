import { describe, expect, it, rstest } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  type CheckProps,
  checkComponent,
  fixture,
  formatReport,
  mount,
  type PartCheckProps,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  ScheduleGrid,
  ScheduleGridCell,
  ScheduleGridColumnHeader,
  ScheduleGridRow,
  ScheduleGridRowHeader,
  scheduleGrid,
} from './index';

const DAYS = ['mon', 'tue'];
const HOURS = ['00', '01', '02'];
const id = (day: string, hour: string) => `${day}-${hour}`;

const markup = `<root aria-label="Schedule"><row value="hours"><column-header value="day">Day</column-header>${HOURS.map(
  (hour, col) => `<column-header value="${hour}" hour="${col}">${hour}</column-header>`,
).join('')}</row>${DAYS.map(
  (day, row) =>
    `<row value="${day}"><row-header value="${day}" day="${row}">${day}</row-header>${HOURS.map(
      (hour, col) =>
        `<cell value="${id(day, hour)}" day="${row}" hour="${col}" aria-label="${day} ${hour}:00"></cell>`,
    ).join('')}</row>`,
).join('')}</root>`;

const root = (view: { container: Element }) => defined(view.container.firstElementChild, 'root');

function Week(props: {
  extra?: Partial<CheckProps>;
  onValueChange?: (v: string[]) => void;
  value?: string[];
}) {
  const { extra, ...rest } = props;
  return (
    <ScheduleGrid aria-label='Schedule' defaultValue={['mon-01']} {...rest} {...extra}>
      <ScheduleGridRow value='hours'>
        <ScheduleGridColumnHeader value='day'>Day</ScheduleGridColumnHeader>
        {HOURS.map(hour => (
          <ScheduleGridColumnHeader key={hour} value={hour} hour={Number(hour)}>
            {hour}
          </ScheduleGridColumnHeader>
        ))}
      </ScheduleGridRow>
      {DAYS.map((day, row) => (
        <ScheduleGridRow key={day} value={day}>
          <ScheduleGridRowHeader value={day} day={row}>
            {day}
          </ScheduleGridRowHeader>
          {HOURS.map((hour, col) => (
            <ScheduleGridCell
              key={hour}
              value={id(day, hour)}
              day={row}
              hour={col}
              aria-label={`${day} ${hour}:00`}
            />
          ))}
        </ScheduleGridRow>
      ))}
    </ScheduleGrid>
  );
}

const one = (extra: CheckProps, part: PartCheckProps, which: string) =>
  root(
    render(
      <ScheduleGrid aria-label='Schedule' {...extra}>
        <ScheduleGridRow value='mon' {...(which === 'row' ? part : {})}>
          <ScheduleGridRowHeader value='mon' day={0} {...(which === 'rowHeader' ? part : {})}>
            Mon
          </ScheduleGridRowHeader>
          <ScheduleGridColumnHeader value='h' hour={0} {...(which === 'columnHeader' ? part : {})}>
            00
          </ScheduleGridColumnHeader>
          <ScheduleGridCell
            value='mon-00'
            day={0}
            hour={0}
            aria-label='mon 00:00'
            {...(which === 'cell' ? part : {})}
          />
        </ScheduleGridRow>
      </ScheduleGrid>,
    ),
  );

const center = (el: Element | null) => {
  const r = defined(el, 'element').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
const pointer = (type: string, at: { x: number; y: number }) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: at.x,
    clientY: at.y,
    button: 0,
    buttons: 1,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  });

describe('ScheduleGrid', () => {
  it('passes checkComponent', async () => {
    const report = await checkComponent(extra => root(render(<Week extra={extra} />)), {
      name: 'ScheduleGrid',
      pattern: 'grid',
      act,
      parts: {
        ScheduleGridRow: (extra, part) => one(extra, part, 'row'),
        ScheduleGridRowHeader: (extra, part) => one(extra, part, 'rowHeader'),
        ScheduleGridColumnHeader: (extra, part) => one(extra, part, 'columnHeader'),
        ScheduleGridCell: (extra, part) => one(extra, part, 'cell'),
      },
      primitive: fixture(scheduleGrid, { defaultValue: [] }, markup, [
        'ArrowRight',
        'ArrowLeft',
        'Home',
        'End',
      ]),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    expect(report.ok).toBe(true);
  });

  it('has one tab stop, arrows move it, Space toggles the focused slot', async () => {
    const view = mount(scheduleGrid, {}, markup);
    try {
      await view.keys('Tab');
      expect(document.activeElement).toBe(view.part('columnHeader', 'day'));
      expect(view.container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      await view.keys('ArrowDown', 'ArrowRight');
      expect(document.activeElement).toBe(view.part('cell', 'mon-00'));
      expect(view.container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      await view.keys('ArrowRight', 'ArrowDown', 'Space');
      expect(document.activeElement).toBe(view.part('cell', 'tue-01'));
      expect(view.state.value).toEqual(['tue-01']);
      expect(view.part('cell', 'tue-01')?.getAttribute('aria-selected')).toBe('true');
      expect(view.changes.at(-1)).toMatchObject({
        reason: 'keyboard',
        source: 'keyboard',
      });
      await view.keys('Space');
      expect(view.state.value).toEqual([]);
      expect(view.part('cell', 'tue-01')?.getAttribute('aria-selected')).toBe('false');
    } finally {
      view.unmount();
    }
  });

  it('Shift with arrows previews a range, Space paints it, Escape drops it', async () => {
    const view = mount(scheduleGrid, { defaultValue: ['mon-01'] }, markup);
    try {
      await view.keys('Tab', 'ArrowDown', 'ArrowRight', 'Shift+ArrowRight', 'Shift+ArrowRight');
      expect(view.part('cell', 'mon-00')?.getAttribute('data-preview')).toBe('on');
      expect(view.part('cell', 'mon-01')?.hasAttribute('data-preview')).toBe(false);
      expect(view.part('cell', 'mon-02')?.getAttribute('data-preview')).toBe('on');
      expect(view.state.value).toEqual(['mon-01']);
      await view.keys('Escape');
      expect(view.container.querySelector('[data-preview]')).toBeNull();
      expect(view.changes).toHaveLength(0);
      await view.keys('Shift+ArrowDown', 'Space');
      expect([...view.state.value].sort()).toEqual(['mon-00', 'mon-01', 'tue-00']);
      expect(view.announced.at(-1)).toBe('2 slots turned on');
    } finally {
      view.unmount();
    }
  });

  it('a range that starts on an on slot paints off', async () => {
    const view = mount(scheduleGrid, { defaultValue: ['mon-00', 'mon-01', 'tue-02'] }, markup);
    try {
      await view.keys('Tab', 'ArrowDown', 'ArrowRight', 'Shift+ArrowRight');
      expect(view.part('cell', 'mon-00')?.getAttribute('data-preview')).toBe('off');
      await view.keys('Space');
      expect(view.state.value).toEqual(['tue-02']);
    } finally {
      view.unmount();
    }
  });

  it('without headers, Tab still lands on the first slot', async () => {
    const view = mount(
      scheduleGrid,
      {},
      '<root aria-label="Schedule"><row value="mon"><cell value="mon-00" day="0" hour="0" aria-label="mon 00:00"></cell><cell value="mon-01" day="0" hour="1" aria-label="mon 01:00"></cell></row></root>',
    );
    try {
      await view.keys('Tab');
      expect(document.activeElement).toBe(view.part('cell', 'mon-00'));
      await view.keys('ArrowLeft');
      expect(document.activeElement).toBe(view.part('cell', 'mon-00'));
    } finally {
      view.unmount();
    }
  });

  it('a header paints its day or hour, then clears it', async () => {
    const view = mount(scheduleGrid, { defaultValue: ['tue-01'] }, markup);
    try {
      await view.keys('Tab', 'ArrowDown', 'Space');
      expect([...view.state.value].sort()).toEqual(['mon-00', 'mon-01', 'mon-02', 'tue-01']);
      await view.click('columnHeader:01');
      expect([...view.state.value].sort()).toEqual(['mon-00', 'mon-02']);
      expect(view.changes.at(-1)).toMatchObject({ reason: 'item-press' });
      await view.keys('ArrowUp', 'ArrowLeft', 'Enter');
      expect(document.activeElement).toBe(view.part('columnHeader', 'day'));
      expect(view.state.value).toHaveLength(6);
    } finally {
      view.unmount();
    }
  });

  it('a click toggles one slot', async () => {
    const view = mount(scheduleGrid, {}, markup);
    try {
      await view.click('cell:tue-02');
      expect(view.state.value).toEqual(['tue-02']);
      expect(view.changes.at(-1)).toMatchObject({
        reason: 'item-press',
        source: 'mouse',
      });
      await view.click('cell:tue-02');
      expect(view.state.value).toEqual([]);
    } finally {
      view.unmount();
    }
  });

  it('a drag paints the rectangle it covers, once, on release', async () => {
    const view = mount(scheduleGrid, {}, markup);
    try {
      await view.drag('cell:mon-00', { to: 'cell:tue-01' });
      expect([...view.state.value].sort()).toEqual(['mon-00', 'mon-01', 'tue-00', 'tue-01']);
      expect(view.changes).toHaveLength(1);
      expect(view.changes[0]).toMatchObject({ reason: 'drag' });
      expect(view.container.querySelector('[data-preview]')).toBeNull();
    } finally {
      view.unmount();
    }
  });

  it('shows the preview while dragging, and Escape puts it back', async () => {
    const view = mount(scheduleGrid, {}, markup);
    try {
      const start = defined(view.part('cell', 'mon-00'), 'cell mon-00');
      start.dispatchEvent(pointer('pointerdown', center(start)));
      document.dispatchEvent(pointer('pointermove', center(view.part('cell', 'tue-02') ?? null)));
      await frame();
      await settle();
      const previewed = [...view.container.querySelectorAll('[data-preview="on"]')].map(el =>
        el.getAttribute('aria-label'),
      );
      expect(previewed).toHaveLength(6);
      expect(view.container.querySelector('[role="grid"]')?.hasAttribute('data-painting')).toBe(
        true,
      );
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      document.dispatchEvent(pointer('pointerup', center(view.part('cell', 'tue-02') ?? null)));
      await settle();
      expect(view.container.querySelector('[data-preview]')).toBeNull();
      expect(view.changes).toHaveLength(0);
      expect(view.state.value).toEqual([]);
    } finally {
      view.unmount();
    }
  });

  it('a controlled grid keeps its value when the parent cancels', async () => {
    const onValueChange = rstest.fn((_v: string[], details: { cancel: () => void }) =>
      details.cancel(),
    );
    const view = mount(scheduleGrid, { value: ['mon-00'], onValueChange }, markup);
    try {
      await view.click('cell:mon-01');
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toEqual(['mon-00', 'mon-01']);
      expect(view.state.value).toEqual(['mon-00']);
    } finally {
      view.unmount();
    }
  });

  it('disabled refuses changes', async () => {
    const view = mount(scheduleGrid, { disabled: true }, markup);
    try {
      await view.click('cell:mon-00');
      await view.keys('Tab', 'Space');
      expect(view.state.value).toEqual([]);
      expect(view.part('cell', 'mon-00')?.getAttribute('aria-disabled')).toBe('true');
    } finally {
      view.unmount();
    }
  });

  it('React parts report the change and render the cascade', async () => {
    const onValueChange = rstest.fn();
    const view = render(<Week extra={{ 'data-testid': 'week' }} onValueChange={onValueChange} />);
    expect(view.getByTestId('week').getAttribute('role')).toBe('grid');
    expect(view.getByTestId('week--cell-mon-01').getAttribute('aria-selected')).toBe('true');
    expect(view.getByTestId('week--row-header-mon').getAttribute('role')).toBe('rowheader');
    expect(view.getByTestId('week--column-header-00').getAttribute('role')).toBe('columnheader');
  });

  it('an agent can find the grid and set its slots', async () => {
    const agent = createAgent();
    const onValueChange = rstest.fn();
    const view = render(<Week onValueChange={onValueChange} />);
    await act(() => settle());
    const entries = agent
      .snapshot()
      .filter(e => !e.offPage && e.component !== 'more' && e.component !== 'closed');
    for (const entry of entries) expect(entry.label, `${entry.component} has no name`).toBeTruthy();
    expect(entries.map(e => e.label)).toContain('Schedule');
    const result = await agent.act({
      steps: [{ ref: 'Schedule', action: 'setValue', args: [['tue-02']] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ source: 'agent' });
    expect(view.getByLabelText('tue 02:00').getAttribute('aria-selected')).toBe('true');
  });
});
