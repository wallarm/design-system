// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Ranges on tracks: UI SDK's `stackSpans`, `isSpanFree` and `createSpans` cases from
// `editor-blocks.test.ts`.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { setAnnouncer } from '../platform/announce';
import { createSpans, isSpanFree, type Span, type SpansDraft, stackSpans } from './spans';

const vi = rs;
let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  document.body.innerHTML = '';
});

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', {
    key,
    cancelable: true,
    bubbles: true,
    ...init,
  });

const pointer = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    bubbles: true,
    cancelable: true,
  });

// An element at a fixed place, as jsdom has no layout.
function box(
  left: number,
  top: number,
  width: number,
  height: number,
  parent: Element = document.body,
) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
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
  parent.append(el);
  return el;
}

describe('stackSpans and isSpanFree', () => {
  test("overlapping spans share their track's width, and touching ones don't overlap", () => {
    const lanes = stackSpans([
      { id: 'a', track: 'mon', start: 0, end: 60 },
      { id: 'b', track: 'mon', start: 30, end: 90 },
      { id: 'c', track: 'mon', start: 60, end: 120 },
      { id: 'd', track: 'mon', start: 120, end: 180 },
      { id: 'e', track: 'tue', start: 30, end: 60 },
    ]);
    expect(Object.fromEntries(lanes)).toEqual({
      a: { lane: 0, lanes: 2 },
      b: { lane: 1, lanes: 2 },
      // c starts where a ends, so it takes a's lane.
      c: { lane: 0, lanes: 2 },
      d: { lane: 0, lanes: 1 },
      e: { lane: 0, lanes: 1 },
    });
    const spans = [{ id: 'a', track: 'mon', start: 0, end: 60 }];
    expect(isSpanFree(spans, { id: 'b', track: 'mon', start: 60, end: 90 })).toBe(true);
    expect(isSpanFree(spans, { id: 'b', track: 'mon', start: 59, end: 90 })).toBe(false);
    expect(isSpanFree(spans, { id: 'b', track: 'tue', start: 0, end: 90 })).toBe(true);
  });
});

describe('createSpans', () => {
  type Event = Span & { title: string };
  type CalendarState = { events: Event[]; draft: SpansDraft<Event> | null };
  let made = 0;
  type CalendarOptions = { events: Event[]; overlap?: boolean };
  const primitive = definePrimitive({
    name: 'calendar',
    state: (options: CalendarOptions): CalendarState => ({
      events: options.events,
      draft: null,
    }),
    sync: options => ({ events: options.events }),
    api: context => {
      const set = vi.fn((value: Event[], _details: object) => {
        context.store.set({ events: value });
        return true;
      });
      const spans = createSpans<CalendarState, Event>(context, {
        key: 'events',
        draft: 'draft',
        set,
        min: () => 0,
        max: () => 1440,
        step: () => 15,
        size: () => 60,
        tracks: () => ['mon', 'tue', 'wed'],
        overlap: context.options().overlap,
        createAutoScroll: false,
        create: span => ({
          ...span,
          id: `new-${++made}`,
          title: 'New event',
        }),
        label: span => `${span.title}, ${span.track} ${span.start} to ${span.end}`,
      });
      return { spans, set };
    },
    slots: { span: { props: slotProps<{ value: string }>({ value: true }) } },
  });
  // Ours: `create` and `connect` in place of UI SDK's calling the primitive, and
  // `disconnect` in place of `destroy`.
  const calendar = ({ id, ...options }: CalendarOptions & { id: string }) => {
    const instance = primitive.create(options, id);
    instance.connect();
    return {
      ...instance,
      get: () => instance.store.get(),
      destroy: () => instance.disconnect(),
      setOptions: ({ id: _id, ...next }: CalendarOptions & { id: string }) =>
        instance.setOptions(next),
    };
  };

  const standup: Event = {
    id: 'a',
    track: 'mon',
    start: 540,
    end: 570,
    title: 'Standup',
  };

  test('arrows move a span a step, Shift moves its end, across moves its day, each in one change', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    spans.keydown(key('ArrowDown'), 'a');
    expect(instance.get().events[0]).toMatchObject({ start: 555, end: 585 });
    spans.keydown(key('ArrowDown', { shiftKey: true }), 'a');
    expect(instance.get().events[0]).toMatchObject({ start: 555, end: 600 });
    // The end never comes closer to the start than a step.
    spans.keydown(key('ArrowUp', { shiftKey: true }), 'a');
    spans.keydown(key('ArrowUp', { shiftKey: true }), 'a');
    spans.keydown(key('ArrowUp', { shiftKey: true }), 'a');
    expect(instance.get().events[0]).toMatchObject({ start: 555, end: 570 });
    spans.keydown(key('ArrowRight'), 'a');
    expect(instance.get().events[0]?.track).toBe('tue');
    expect(set).toHaveBeenCalledTimes(5);
    expect(set.mock.calls.at(-1)![1]).toMatchObject({
      reason: 'move-key',
      id: 'a',
      action: 'move',
    });
    spans.keydown(key('Delete'), 'a');
    expect(instance.get().events).toEqual([]);
  });

  test("a span can't overlap another when overlap is off", () => {
    const instance = calendar({
      id: 'c',
      overlap: false,
      events: [standup, { id: 'b', track: 'mon', start: 600, end: 660, title: 'Review' }],
    });
    cleanups.push(() => instance.destroy());
    const { spans } = instance.api;
    spans.keydown(key('ArrowDown'), 'a');
    spans.keydown(key('ArrowDown'), 'a');
    expect(instance.get().events[0]).toMatchObject({ start: 570, end: 600 });
    // Touching Review, so the next step would overlap it.
    spans.keydown(key('ArrowDown'), 'a');
    expect(instance.get().events[0]).toMatchObject({ start: 570, end: 600 });
  });

  test('a drag moves a span across days in a draft, and only the drop commits', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    // Three days side by side, each 1440 pixels tall: a pixel a minute.
    const days = ['mon', 'tue', 'wed'].map((day, i) => {
      const el = box(i * 100, 0, 100, 1440);
      cleanups.push(spans.bindTrack(el, day));
      return el;
    });
    const event = box(0, 540, 100, 30, days[0]);
    cleanups.push(spans.bindSpan(event, 'a'));
    spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
    // Down 62 pixels, in Tuesday: 9:00 plus 62 minutes snaps to 10:00.
    document.dispatchEvent(pointer('pointermove', 150, 612));
    document.dispatchEvent(pointer('pointerup', 150, 612));
    expect(set).toHaveBeenCalledTimes(1);
    expect(set.mock.calls[0]?.[1]).toMatchObject({
      reason: 'drag',
      id: 'a',
      action: 'move',
    });
    expect(instance.get().events[0]).toMatchObject({
      track: 'tue',
      start: 600,
      end: 630,
    });
  });

  test("a span dropped while its owner saves can be dragged again, and the first drop's wait leaves that drag alone", () => {
    vi.useFakeTimers();
    try {
      const instance = calendar({ id: 'c', events: [standup] });
      cleanups.push(() => instance.destroy());
      const { spans, set } = instance.api;
      const days = ['mon', 'tue', 'wed'].map((day, i) => {
        const el = box(i * 100, 0, 100, 1440);
        cleanups.push(spans.bindTrack(el, day));
        return el;
      });
      cleanups.push(spans.bindSpan(box(0, 540, 100, 30, days[0]), 'a'));
      set.mockImplementationOnce(() => true);
      spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
      document.dispatchEvent(pointer('pointermove', 150, 612));
      document.dispatchEvent(pointer('pointerup', 150, 612));
      expect(instance.get().draft?.spans[0]).toMatchObject({ track: 'tue' });

      spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
      document.dispatchEvent(pointer('pointermove', 250, 612));
      vi.advanceTimersByTime(1000);
      expect(instance.get().draft).not.toBeNull();
      document.dispatchEvent(pointer('pointerup', 250, 612));
      expect(set).toHaveBeenCalledTimes(2);
      expect(instance.get().events[0]).toMatchObject({ track: 'wed' });
    } finally {
      vi.useRealTimers();
    }
  });

  test("a span dropped while its owner saves isn't dragging, keys move it from where it shows, and a destroy stops the wait", () => {
    vi.useFakeTimers();
    try {
      const instance = calendar({ id: 'c', events: [standup] });
      const { spans, set } = instance.api;
      const days = ['mon', 'tue', 'wed'].map((day, i) => {
        const el = box(i * 100, 0, 100, 1440);
        cleanups.push(spans.bindTrack(el, day));
        return el;
      });
      cleanups.push(spans.bindSpan(box(0, 540, 100, 30, days[0]), 'a'));
      set.mockImplementation(() => true);
      spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
      document.dispatchEvent(pointer('pointermove', 150, 612));
      document.dispatchEvent(pointer('pointerup', 150, 612));
      expect(spans.spansOn(instance.get(), 'tue')).toHaveLength(1);
      expect(spans.action(instance.get(), 'a')).toBeUndefined();
      expect(spans.spanAttrs(instance.get(), 'a')['data-dragging']).toBe(undefined);

      spans.keydown(key('ArrowDown'), 'a');
      expect(set.mock.calls.at(-1)![0][0]).toMatchObject({
        track: 'tue',
        start: 615,
        end: 645,
      });
      const dropped = instance.get().draft;
      instance.destroy();
      vi.advanceTimersByTime(1000);
      expect(instance.get().draft).toBe(dropped);
    } finally {
      vi.useRealTimers();
    }
  });

  // Ours: a disconnect stops the wait and a reconnect, like a hidden `<Activity>` shown again, resumes it.
  test('a span dropped while its owner saves stops waiting on disconnect, and a reconnect waits again', () => {
    vi.useFakeTimers();
    try {
      const instance = calendar({ id: 'c', events: [standup] });
      const { spans, set } = instance.api;
      const days = ['mon', 'tue', 'wed'].map((day, i) => {
        const el = box(i * 100, 0, 100, 1440);
        cleanups.push(spans.bindTrack(el, day));
        return el;
      });
      cleanups.push(spans.bindSpan(box(0, 540, 100, 30, days[0]), 'a'));
      set.mockImplementation(() => true);
      spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
      document.dispatchEvent(pointer('pointermove', 150, 612));
      document.dispatchEvent(pointer('pointerup', 150, 612));
      const dropped = instance.get().draft;
      expect(dropped).not.toBeNull();
      instance.destroy();
      vi.advanceTimersByTime(1000);
      expect(instance.get().draft).toBe(dropped);
      instance.connect();
      vi.advanceTimersByTime(1000);
      expect(instance.get().draft).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test('a drop keeps the spans the owner changed during the drag, and a deleted span ends it', async () => {
    const review: Event = {
      id: 'b',
      track: 'wed',
      start: 600,
      end: 660,
      title: 'Review',
    };
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    const days = ['mon', 'tue', 'wed'].map((day, i) => {
      const el = box(i * 100, 0, 100, 1440);
      cleanups.push(spans.bindTrack(el, day));
      return el;
    });
    cleanups.push(spans.bindSpan(box(0, 540, 100, 30, days[0]), 'a'));
    spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
    document.dispatchEvent(pointer('pointermove', 150, 612));
    await new Promise(resolve => requestAnimationFrame(resolve));
    instance.setOptions({ id: 'c', events: [standup, review] });
    document.dispatchEvent(pointer('pointerup', 150, 612));
    expect(set.mock.calls[0]?.[0]).toEqual([
      { ...standup, track: 'tue', start: 600, end: 630 },
      review,
    ]);

    spans.spanPointerdown(pointer('pointerdown', 150, 610), 'a');
    document.dispatchEvent(pointer('pointermove', 250, 700));
    await new Promise(resolve => requestAnimationFrame(resolve));
    instance.setOptions({ id: 'c', events: [review] });
    expect(instance.get().draft).toBeNull();
    document.dispatchEvent(pointer('pointerup', 250, 700));
    expect(set).toHaveBeenCalledTimes(1);
    expect(instance.get().events).toEqual([review]);
  });

  test('a span the owner puts where a drag would drop ends the drag when overlap is off', async () => {
    const review: Event = {
      id: 'b',
      track: 'tue',
      start: 600,
      end: 660,
      title: 'Review',
    };
    const instance = calendar({ id: 'c', overlap: false, events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    const days = ['mon', 'tue', 'wed'].map((day, i) => {
      const el = box(i * 100, 0, 100, 1440);
      cleanups.push(spans.bindTrack(el, day));
      return el;
    });
    cleanups.push(spans.bindSpan(box(0, 540, 100, 30, days[0]), 'a'));
    spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
    document.dispatchEvent(pointer('pointermove', 150, 612));
    await new Promise(resolve => requestAnimationFrame(resolve));
    instance.setOptions({ id: 'c', overlap: false, events: [standup, review] });
    expect(instance.get().draft).toBeNull();
    document.dispatchEvent(pointer('pointerup', 150, 612));
    expect(set).not.toHaveBeenCalled();
  });

  test('a drag on an edge resizes, and Escape puts it back', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    cleanups.push(spans.bindTrack(box(0, 0, 100, 1440), 'mon'));
    const event = box(0, 540, 100, 30);
    const edge = box(0, 566, 100, 4, event);
    edge.dataset.spanEdge = 'end';
    cleanups.push(spans.bindSpan(event, 'a'));
    spans.spanPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 568), 'target', {
        value: edge,
      }),
      'a',
    );
    document.dispatchEvent(pointer('pointermove', 50, 640));
    document.dispatchEvent(pointer('pointerup', 50, 640));
    expect(instance.get().events[0]).toMatchObject({ start: 540, end: 645 });
    expect(set.mock.calls[0]?.[1]).toMatchObject({ action: 'resize' });

    spans.spanPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 640), 'target', {
        value: edge,
      }),
      'a',
    );
    document.dispatchEvent(pointer('pointermove', 50, 700));
    document.dispatchEvent(key('Escape'));
    expect(instance.get().draft).toBeNull();
    expect(instance.get().events[0]).toMatchObject({ end: 645 });
  });

  test('a drag on an empty track draws a span, and a click makes one of the default size', async () => {
    made = 0;
    const instance = calendar({ id: 'c', events: [] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    const day = box(0, 0, 100, 1440);
    cleanups.push(spans.bindTrack(day, 'mon'));
    spans.trackPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 487), 'target', {
        value: day,
      }),
      'mon',
    );
    // Upward from 8:07: from the slot it started in, 8:00, back to 7:00.
    document.dispatchEvent(pointer('pointermove', 50, 425));
    await new Promise(resolve => requestAnimationFrame(resolve));
    // The draft renders the span before anything commits.
    expect(set).not.toHaveBeenCalled();
    expect(spans.spans(instance.get())[0]).toMatchObject({
      start: 420,
      end: 495,
    });
    document.dispatchEvent(pointer('pointermove', 50, 560));
    document.dispatchEvent(pointer('pointerup', 50, 560));
    expect(instance.get().events).toEqual([
      { id: 'new-1', track: 'mon', start: 480, end: 570, title: 'New event' },
    ]);
    expect(set.mock.calls[0]?.[1]).toMatchObject({ action: 'draw' });

    spans.trackPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 905), 'target', {
        value: day,
      }),
      'mon',
    );
    document.dispatchEvent(pointer('pointerup', 50, 905));
    expect(instance.get().events[1]).toMatchObject({ start: 900, end: 960 });
  });

  test('a press on a span that bubbles to its track still moves the span', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    const { spans } = instance.api;
    const day = box(0, 0, 100, 1440);
    cleanups.push(spans.bindTrack(day, 'mon'));
    const event = box(0, 540, 100, 30, day);
    cleanups.push(spans.bindSpan(event, 'a'));
    const down = Object.defineProperty(pointer('pointerdown', 50, 550), 'target', { value: event });
    spans.spanPointerdown(down, 'a');
    spans.trackPointerdown(down, 'mon');
    document.dispatchEvent(pointer('pointermove', 50, 612));
    document.dispatchEvent(pointer('pointerup', 50, 612));
    expect(instance.get().events[0]).toMatchObject({
      track: 'mon',
      start: 600,
      end: 630,
    });
  });

  test('a press the browser takes over for a scroll makes no span', () => {
    const instance = calendar({ id: 'c', events: [] });
    cleanups.push(() => instance.destroy());
    const { spans, set } = instance.api;
    const day = box(0, 0, 100, 1440);
    cleanups.push(spans.bindTrack(day, 'mon'));
    spans.trackPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 905), 'target', {
        value: day,
      }),
      'mon',
    );
    document.dispatchEvent(pointer('pointercancel', 50, 905));
    expect(set).not.toHaveBeenCalled();
    expect(instance.get().events).toEqual([]);
    // A tap on the still-empty track then makes one span of the default size.
    spans.trackPointerdown(
      Object.defineProperty(pointer('pointerdown', 50, 905), 'target', {
        value: day,
      }),
      'mon',
    );
    document.dispatchEvent(pointer('pointerup', 50, 905));
    expect(set).toHaveBeenCalledTimes(1);
    expect(instance.get().events).toHaveLength(1);
  });

  test('a press on a span the browser takes over says nothing and changes nothing', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    const heard: string[] = [];
    setAnnouncer(text => heard.push(text));
    cleanups.push(
      () => instance.destroy(),
      () => setAnnouncer(undefined),
    );
    const { spans, set } = instance.api;
    const day = box(0, 0, 100, 1440);
    cleanups.push(spans.bindTrack(day, 'mon'));
    cleanups.push(spans.bindSpan(box(0, 540, 100, 30, day), 'a'));
    spans.spanPointerdown(pointer('pointerdown', 50, 550), 'a');
    document.dispatchEvent(pointer('pointercancel', 50, 550));
    expect(heard).toEqual([]);
    expect(set).not.toHaveBeenCalled();
    expect(instance.get().draft).toBeNull();
  });

  test('spanStyle places a span along its track and in its lane', () => {
    const instance = calendar({ id: 'c', events: [standup] });
    cleanups.push(() => instance.destroy());
    expect(instance.api.spans.spanStyle(standup, { lane: 1, lanes: 2 })).toBe(
      'position:absolute;top:37.5%;height:2.08%;inset-inline-start:50%;width:50%;--span-start:0.375;--span-size:0.020833333333333332',
    );
  });
});
