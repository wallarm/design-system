import { afterEach, beforeEach, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  fixture,
  formatReport,
  keys,
  mount,
  settle,
} from '@wallarm-org/behaviors/testing';
import {
  EventScheduler,
  type EventSchedulerChangeDetails,
  EventSchedulerDay,
  EventSchedulerEvent,
  type EventSchedulerProps,
  EventSchedulerResizeHandle,
  EventSchedulerTimeAxis,
  eventScheduler,
  type SchedulerEvent,
} from './index';

const EVENTS: SchedulerEvent[] = [
  { id: 'standup', title: 'Standup', day: 'mon', start: 9 * 60, end: 9 * 60 + 30 },
  { id: 'review', title: 'Review', day: 'tue', start: 14 * 60, end: 15 * 60 },
];
const DAYS = [
  { value: 'mon', label: 'Mon' },
  { value: 'tue', label: 'Tue' },
  { value: 'wed', label: 'Wed' },
];

type Change = (value: SchedulerEvent[], details: EventSchedulerChangeDetails) => void;

function Week(props: Partial<EventSchedulerProps>) {
  return (
    <EventScheduler
      aria-label='Week'
      data-testid='week'
      {...(props.value ? {} : { defaultValue: EVENTS })}
      {...props}
    >
      <EventSchedulerTimeAxis />
      {DAYS.map(day => (
        <EventSchedulerDay key={day.value} value={day.value} label={day.label}>
          {events =>
            events.map(event => (
              <EventSchedulerEvent key={event.id} value={event.id}>
                {event.title}
                <EventSchedulerResizeHandle />
              </EventSchedulerEvent>
            ))
          }
        </EventSchedulerDay>
      ))}
    </EventScheduler>
  );
}

// Lanes are 100px wide side by side, 576px tall for 8:00 to 20:00: 1.25 minutes a pixel.
const PX = 576 / 720;
const box = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect;
let restoreRects: () => void = () => undefined;
beforeEach(() => {
  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const testId = this.getAttribute('data-testid') ?? '';
    const lane = /--day-(\w+)--lane$/.exec(testId);
    if (lane) return box(DAYS.findIndex(day => day.value === lane[1]) * 100, 0, 100, 576);
    const event = /--event-(\w+)$/.exec(testId);
    const column = this.closest('[data-testid$="--lane"]');
    if (event && column) {
      const lanes = column.getBoundingClientRect();
      const top = Number.parseFloat((this as HTMLElement).style.getPropertyValue('--event-top'));
      const height = Number.parseFloat(
        (this as HTMLElement).style.getPropertyValue('--event-height'),
      );
      return box(lanes.left, (top / 100) * 576, 100, (height / 100) * 576);
    }
    return original.call(this);
  };
  restoreRects = () => {
    Element.prototype.getBoundingClientRect = original;
  };
});
afterEach(() => restoreRects());

const announced: string[] = [];
beforeEach(() => {
  announced.length = 0;
  setAnnouncer(text => announced.push(text));
});
afterEach(() => setAnnouncer(undefined));

const pointer = (type: string, target: EventTarget, x: number, y: number, pointerType = 'mouse') =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerId: 1,
      pointerType,
      isPrimary: true,
    }),
  );
const frame = () => act(() => new Promise(resolve => setTimeout(resolve, 20)));

const root = (element: { container: Element }) => element.container.firstElementChild as Element;
const markup =
  '<root aria-label="Week"><day value="mon"><heading value="mon">Mon</heading><lane value="mon">' +
  '<event value="standup">Standup</event></lane></day><day value="tue"><heading value="tue">Tue</heading>' +
  '<lane value="tue"><event value="review">Review</event></lane></day></root>';

it('EventScheduler passes checkComponent', async () => {
  const one = (extra: object, part: object, slot: 'axis' | 'day' | 'event' | 'handle') =>
    root(
      render(
        <EventScheduler aria-label='Week' defaultValue={EVENTS} {...extra}>
          {slot === 'axis' ? <EventSchedulerTimeAxis {...part} /> : <EventSchedulerTimeAxis />}
          <EventSchedulerDay value='mon' label='Mon' {...(slot === 'day' ? part : {})}>
            {events =>
              events.map(event => (
                <EventSchedulerEvent
                  key={event.id}
                  value={event.id}
                  {...(slot === 'event' ? part : {})}
                >
                  {event.title}
                  <EventSchedulerResizeHandle {...(slot === 'handle' ? part : {})} />
                </EventSchedulerEvent>
              ))
            }
          </EventSchedulerDay>
        </EventScheduler>,
      ),
    );
  const report = await checkComponent(extra => root(render(<Week {...extra} />)), {
    name: 'EventScheduler',
    act,
    parts: {
      EventSchedulerTimeAxis: (extra, part) => one(extra, part, 'axis'),
      EventSchedulerDay: (extra, part) => one(extra, part, 'day'),
      EventSchedulerEvent: (extra, part) => one(extra, part, 'event'),
      EventSchedulerResizeHandle: (extra, part) => one(extra, part, 'handle'),
    },
    primitive: fixture(eventScheduler, { defaultValue: EVENTS }, markup),
  });
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('places events by time and names them with their times', () => {
  render(<Week />);
  const standup = screen.getByTestId('week--event-standup');
  expect(standup.style.getPropertyValue('--event-top')).toBe(`${(60 / 720) * 100}%`);
  expect(standup.style.getPropertyValue('--event-height')).toBe(`${(30 / 720) * 100}%`);
  expect(screen.getByRole('button', { name: 'Standup 9:00 – 9:30' })).toBe(standup);
  expect(screen.getByRole('group', { name: 'Mon' }).contains(standup)).toBe(true);
  expect(screen.getByTestId('week--hour-8').textContent).toBe('8:00');
  expect(screen.getByTestId('week--hour-19')).toBeTruthy();
  expect(screen.queryByTestId('week--hour-20')).toBeNull();
});

it('is one tab stop, and arrows move between events', async () => {
  render(<Week />);
  const standup = screen.getByTestId('week--event-standup');
  const review = screen.getByTestId('week--event-review');
  expect([standup.tabIndex, review.tabIndex]).toEqual([0, -1]);
  await act(() => keys(document, ['Tab']));
  expect(document.activeElement).toBe(standup);
  await act(() => keys(document, ['ArrowRight']));
  expect(document.activeElement).toBe(review);
  expect([standup.tabIndex, review.tabIndex]).toEqual([-1, 0]);
});

it('Alt and the arrows move an event by 15 minutes and between days, and say where', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', 'Alt+ArrowDown']));
  expect(onValueChange.mock.calls.at(-1)?.[0][0]).toMatchObject({
    day: 'mon',
    start: 9 * 60 + 15,
    end: 9 * 60 + 45,
  });
  expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({
    reason: 'keyboard',
    source: 'keyboard',
    id: 'standup',
  });
  expect(announced.at(-1)).toBe('Moved Standup to Mon, 9:15 to 9:45.');

  await act(() => keys(document, ['Alt+ArrowRight']));
  await act(() => settle());
  const moved = screen.getByTestId('week--event-standup');
  expect(screen.getByTestId('week--day-tue--lane').contains(moved)).toBe(true);
  expect(document.activeElement).toBe(moved);
  expect(announced.at(-1)).toBe('Moved Standup to Tue, 9:15 to 9:45.');

  await act(() => keys(document, ['Alt+ArrowUp', 'Alt+ArrowLeft']));
  await act(() => settle());
  expect(onValueChange.mock.calls.at(-1)?.[0][0]).toMatchObject({ day: 'mon', start: 9 * 60 });
  expect(document.activeElement).toBe(screen.getByTestId('week--event-standup'));
});

it('Shift, Alt and Up or Down change the end, never under one step', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', 'Shift+Alt+ArrowDown']));
  expect(onValueChange.mock.calls.at(-1)?.[0][0]).toMatchObject({ start: 540, end: 585 });
  await act(() => keys(document, ['Shift+Alt+ArrowUp', 'Shift+Alt+ArrowUp', 'Shift+Alt+ArrowUp']));
  expect(screen.getByTestId('week--event-standup--time').textContent).toBe('9:00 – 9:15');
  expect(announced.at(-1)).toBe('Moved Standup to Mon, 9:00 to 9:15.');
});

it('Space picks an event up, the arrows move it in a draft, Enter drops it in one change', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', ' ']));
  const standup = () => screen.getByTestId('week--event-standup');
  expect(standup().hasAttribute('data-moving')).toBe(true);
  expect(announced.at(-1)).toBe('Picked up Standup, Mon, 9:00 to 9:30.');

  await act(() => keys(document, ['ArrowDown', 'ArrowDown', 'ArrowRight']));
  await act(() => settle());
  expect(onValueChange).not.toHaveBeenCalled();
  expect(screen.getByTestId('week--day-tue--lane').contains(standup())).toBe(true);
  expect(screen.getByTestId('week--day-tue--lane').hasAttribute('data-drop-target')).toBe(true);
  expect(standup().textContent).toContain('9:30 – 10:00');
  expect(document.activeElement).toBe(standup());
  expect(announced.at(-1)).toBe('Standup, Tue, 9:30 to 10:00.');

  // Shift with Down changes the end of the picked-up event.
  await act(() => keys(document, ['Shift+ArrowDown', 'Enter']));
  await act(() => settle());
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0][0]).toMatchObject({ day: 'tue', start: 570, end: 615 });
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'keyboard', id: 'standup' });
  expect(announced.at(-1)).toBe('Dropped Standup at Tue, 9:30 to 10:15.');
  expect(standup().hasAttribute('data-moving')).toBe(false);
  expect(document.activeElement).toBe(standup());
});

it('Escape puts a picked-up event back, and Tab does too as focus moves on', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', 'Enter', 'ArrowRight', 'ArrowDown', 'Escape']));
  await act(() => settle());
  const standup = screen.getByTestId('week--event-standup');
  expect(screen.getByTestId('week--day-mon--lane').contains(standup)).toBe(true);
  expect(standup.textContent).toContain('9:00 – 9:30');
  expect(document.activeElement).toBe(standup);
  expect(announced.at(-1)).toBe('Moved Standup back to Mon, 9:00 to 9:30.');

  await act(() => keys(document, [' ', 'ArrowDown', 'Tab']));
  await act(() => settle());
  expect(onValueChange).not.toHaveBeenCalled();
  expect(screen.getByTestId('week--event-standup').hasAttribute('data-moving')).toBe(false);
  expect(screen.getByTestId('week--event-standup').textContent).toContain('9:00 – 9:30');
});

it('a refused drop puts the event back', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week value={EVENTS} onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', ' ', 'ArrowDown', ' ']));
  // The draft stays until the parent answers; it never does, so the event goes back.
  // It waits out the late-value wait (1 s).
  await act(() => new Promise(resolve => setTimeout(resolve, 1000)));
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('week--event-standup').textContent).toContain('9:00 – 9:30');
});

it('keeps a controlled value until the parent takes it', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week value={EVENTS} onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', 'Alt+ArrowRight']));
  await act(() => settle());
  expect(onValueChange).toHaveBeenCalledTimes(1);
  const standup = screen.getByTestId('week--event-standup');
  expect(screen.getByTestId('week--day-mon--lane').contains(standup)).toBe(true);
  expect(document.activeElement).toBe(standup);
  // It says where the event went, not where the value still has it.
  expect(announced.at(-1)).toBe('Moved Standup to Tue, 9:00 to 9:30.');
});

it('a drop the parent cancels puts the event back and says so', async () => {
  const onValueChange = rstest.fn<Change>((_value, details) => details.cancel());
  render(<Week value={EVENTS} onValueChange={onValueChange} />);
  await act(() => keys(document, ['Tab', ' ', 'ArrowDown', ' ']));
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('week--event-standup').textContent).toContain('9:00 – 9:30');
  expect(announced.at(-1)).toBe('Moved Standup back to Mon, 9:00 to 9:30.');
});

it('drags an event to another day and time with a preview, snapped to 15 minutes', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  const standup = screen.getByTestId('week--event-standup');
  // Pressed 15 minutes into the event, at 9:15.
  await act(async () => {
    pointer('pointerdown', standup, 50, 75 * PX);
    pointer('pointermove', document, 60, 75 * PX + 10);
  });
  await frame();
  // To Tuesday, 2 hours and 7 minutes later: the start snaps to 11:00.
  await act(async () => {
    pointer('pointermove', document, 150, (75 + 127) * PX);
  });
  await frame();
  const preview = document.querySelector('[data-drag-preview]');
  expect(preview).not.toBeNull();
  expect(preview?.querySelector('[data-testid]')).toBeNull();
  expect(preview?.textContent).toContain('11:00 – 11:30');
  expect(announced).toContain('Picked up Standup, Mon, 9:00 to 9:30.');
  const slot = screen.getByTestId('week--event-standup');
  expect(slot.hasAttribute('data-dragging')).toBe(true);
  expect(screen.getByTestId('week--day-tue--lane').contains(slot)).toBe(true);
  expect(screen.getByTestId('week--day-tue--lane').hasAttribute('data-drop-target')).toBe(true);
  expect(slot.textContent).toContain('11:00 – 11:30');
  expect(onValueChange).not.toHaveBeenCalled();

  await act(async () => {
    pointer('pointerup', document, 150, (75 + 127) * PX);
  });
  await frame();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0][0]).toMatchObject({ day: 'tue', start: 660, end: 690 });
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'drag', id: 'standup' });
  expect(announced.at(-1)).toBe('Dropped Standup at Tue, 11:00 to 11:30.');
  await act(() => new Promise(resolve => setTimeout(resolve, 300)));
  expect(document.querySelector('[data-drag-preview]')).toBeNull();
  expect(screen.getByTestId('week--event-standup').hasAttribute('data-dragging')).toBe(false);
});

it('Escape puts a drag back without a change', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  const standup = screen.getByTestId('week--event-standup');
  await act(async () => {
    pointer('pointerdown', standup, 50, 75 * PX);
    pointer('pointermove', document, 150, 200);
  });
  await frame();
  expect(
    screen.getByTestId('week--day-tue--lane').contains(screen.getByTestId('week--event-standup')),
  ).toBe(true);
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
  await act(async () => {
    pointer('pointerup', document, 150, 200);
  });
  await act(() => new Promise(resolve => setTimeout(resolve, 300)));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(
    screen.getByTestId('week--day-mon--lane').contains(screen.getByTestId('week--event-standup')),
  ).toBe(true);
  expect(document.querySelector('[data-drag-preview]')).toBeNull();
  expect(announced.at(-1)).toBe('Moved Standup back to Mon, 9:00 to 9:30.');
});

it('a finger drags an event too', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  const standup = screen.getByTestId('week--event-standup');
  await act(async () => {
    pointer('pointerdown', standup, 50, 75 * PX, 'touch');
    pointer('pointermove', document, 60, 75 * PX + 10, 'touch');
  });
  await frame();
  await act(async () => {
    pointer('pointermove', document, 250, (75 + 60) * PX, 'touch');
  });
  await frame();
  await act(async () => {
    pointer('pointerup', document, 250, (75 + 60) * PX, 'touch');
  });
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0][0]).toMatchObject({ day: 'wed', start: 600, end: 630 });
});

it('the bottom edge resizes an event, snapped, without moving it', async () => {
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  const handle = screen.getByTestId('week--event-standup--handle');
  await act(async () => {
    pointer('pointerdown', handle, 50, 90 * PX);
    pointer('pointermove', document, 50, 90 * PX + 10);
  });
  await frame();
  await act(async () => {
    pointer('pointermove', document, 80, 143 * PX); // 10:23
  });
  await frame();
  const standup = screen.getByTestId('week--event-standup');
  expect(standup.hasAttribute('data-resizing')).toBe(true);
  expect(standup.hasAttribute('data-dragging')).toBe(false);
  expect(document.querySelector('[data-drag-preview]')).toBeNull();
  await act(async () => {
    pointer('pointerup', document, 80, 143 * PX);
  });
  expect(onValueChange.mock.calls.at(-1)?.[0][0]).toMatchObject({
    day: 'mon',
    start: 540,
    end: 630,
  });
});

it('an agent finds the week and moves an event', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn<Change>();
  render(<Week onValueChange={onValueChange} />);
  const entry = agent.snapshot().find(item => item.label === 'Week');
  expect(entry?.actions).toEqual(expect.arrayContaining(['moveEvent', 'resizeEvent']));
  const result = await agent.act({
    steps: [
      { ref: 'Week', action: 'moveEvent', args: ['review', 'wed', 10 * 60] },
      { ref: 'Week', action: 'resizeEvent', args: ['review', 11 * 60 + 30] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(onValueChange.mock.calls[0]?.[1].source).toBe('agent');
  const review = screen.getByTestId('week--event-review');
  expect(screen.getByTestId('week--day-wed--lane').contains(review)).toBe(true);
  expect(review.textContent).toContain('10:00 – 11:30');
});

it('a primitive: Alt+ArrowDown moves the focused event', async () => {
  const view = mount(eventScheduler, { defaultValue: EVENTS }, markup);
  try {
    await view.keys('Tab', 'Alt+ArrowDown');
    expect(view.state.value[0]).toMatchObject({ start: 555, end: 585 });
    expect(view.changes.at(-1)).toMatchObject({ reason: 'keyboard' });
  } finally {
    view.unmount();
  }
});
