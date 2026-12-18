// Every expected value comes from the Ark Slider measurements (Task 1, slider-ark.md). The tests
// lay the control out 100 px wide from x = 0, with min 0 and max 100, so x is the value.
import { type ComponentProps, Profiler, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { SliderReason } from '../../../primitives/slider/sliderPrimitive';
import {
  closestThumb,
  keyTarget,
  maxOnGrid,
  moveThumb,
  normalizeValues,
  snapToStep,
  thumbBounds,
} from '../../../primitives/slider/sliderValues';
import { checkPattern } from '../../../testing';
import type { Equals } from '../../../testing/typeEquals';
import { Control, HiddenInput, Marker, Range, Root, Thumb, Track, useSliderState } from './Slider';

type FixtureProps = ComponentProps<typeof Root> & {
  thumbs?: number;
  marks?: number[];
  onRangeRender?: () => void;
  onThumbRender?: () => void;
  extra?: ReactNode;
};

function Fixture({
  thumbs = 1,
  marks = [],
  onRangeRender,
  onThumbRender,
  extra,
  ...props
}: FixtureProps) {
  const indexes = Array.from({ length: thumbs }, (_, index) => index);
  const countRange = () => onRangeRender?.();
  const countThumb = () => onThumbRender?.();
  return (
    <Root data-testid='slider' {...props}>
      <Control>
        <Track>
          <Profiler id='range' onRender={countRange}>
            <Range />
          </Profiler>
        </Track>
        {indexes.map(index => (
          <Profiler key={index} id='thumb' onRender={countThumb}>
            <Thumb index={index} aria-label={`Thumb ${index}`} />
          </Profiler>
        ))}
      </Control>
      {marks.map(mark => (
        <Marker key={mark} value={mark} />
      ))}
      {indexes.map(index => (
        <HiddenInput key={index} index={index} />
      ))}
      <State />
      {extra}
    </Root>
  );
}

/** Calls `api.setThumbValue(index, value, 'input-commit')` on click, as a SliderInput commit does. */
function SetThumb({ index, value }: { index: number; value: number }) {
  const api = useSliderState((_state, sliderApi) => sliderApi);
  const set = () => api?.setThumbValue(index, value, 'input-commit');
  return (
    <button type='button' onClick={set}>
      set
    </button>
  );
}

function State() {
  const dragging = useSliderState(state => state.dragging);
  const focused = useSliderState(state => state.focusedIndex);
  return <output data-testid='state'>{`${dragging}:${focused}`}</output>;
}

const thumb = (index = 0) => screen.getByRole('slider', { name: `Thumb ${index}` });
const control = () => screen.getByTestId('slider--control');
const values = () =>
  screen.getAllByRole('slider').map(el => Number(el.getAttribute('aria-valuenow')));

/**
 * The control is 100 px wide from 0, so a pointer at x sits at value x (min 0, max 100). Each
 * thumb draws as a point at its value (zero size, so no contain inset).
 */
function layOut() {
  const box = { left: 0, top: 0, width: 100, height: 10, right: 100, bottom: 10, x: 0, y: 0 };
  control().getBoundingClientRect = () => ({ ...box, toJSON: () => box }) as DOMRect;
  for (const el of screen.queryAllByRole('slider')) {
    el.getBoundingClientRect = () => {
      const at = Number(el.getAttribute('aria-valuenow'));
      const rect = { left: at, top: 5, width: 0, height: 0, right: at, bottom: 5, x: at, y: 5 };
      return { ...rect, toJSON: () => rect } as DOMRect;
    };
  }
}

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
function pointer(type: string, x: number, init: { button?: number; buttons?: number } = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 5,
    button: init.button ?? 0,
    buttons: init.buttons ?? 1,
  });
  Object.assign(event, { pointerId: 1, pointerType: 'mouse', isPrimary: true });
  return event;
}
const press = (el: Element, x: number, init?: { button?: number }) =>
  act(() => {
    el.dispatchEvent(pointer('pointerdown', x, init));
  });
/** One pointermove, then a frame, so it is reported (bindDrag reports once per frame). */
const move = (x: number) =>
  act(() => {
    document.dispatchEvent(pointer('pointermove', x));
    rs.advanceTimersByTime(20);
  });
const release = (x: number) =>
  act(() => {
    document.dispatchEvent(pointer('pointerup', x, { buttons: 0 }));
  });
/** One frame: the thumb takes focus a frame after the press (zag). */
const frame = () =>
  act(() => {
    rs.advanceTimersByTime(20);
  });
const key = (el: Element, name: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(el, { key: name, ...init });

function renderSlider(props: FixtureProps = {}) {
  const onValueChange = rs.fn();
  const onValueCommit = rs.fn();
  const result = render(
    <Fixture onValueChange={onValueChange} onValueCommit={onValueCommit} {...props} />,
  );
  layOut();
  return { ...result, onValueChange, onValueCommit };
}
const changes = (fn: ReturnType<typeof rs.fn>) => fn.mock.calls.map(call => call[0]);

describe('slider values (ported from UI SDK, ruled by Ark)', () => {
  const range = { min: 0, max: 100, step: 1, largeStep: 10, minStepsBetweenThumbs: 0 };

  it('keeps thumbs between their neighbours, minSteps x step apart', () => {
    const spaced = { ...range, minStepsBetweenThumbs: 5 };
    expect(thumbBounds([20, 80], 0, spaced)).toEqual({ lower: 0, upper: 75 });
    expect(thumbBounds([20, 80], 1, spaced)).toEqual({ lower: 25, upper: 100 });
    expect(moveThumb([20, 80], 0, 90, spaced)).toEqual([75, 80]);
  });

  it('normalizes a controlled value as zag: snapped from its lower neighbour, kept under the upper', () => {
    const zoom = { min: 1, max: 3, step: 0.1, minStepsBetweenThumbs: 0 };
    expect(normalizeValues([1 + 0.1 + 0.1], zoom)).toEqual([1.2]);
    // zag's own float maths: (1.25 - 1) % 0.1 is 0.04999…, under half a step.
    expect(normalizeValues([1.25], zoom)).toEqual([1.2]);
    expect(normalizeValues([0.5], zoom)).toEqual([1]);
    expect(normalizeValues([3.5], zoom)).toEqual([3]);
    const spaced = { ...range, minStepsBetweenThumbs: 5 };
    expect(normalizeValues([20, 22], spaced)).toEqual([17, 25]);
  });

  it('keeps thumbs within the bounds when they are too close for the gap', () => {
    const spaced = { ...range, minStepsBetweenThumbs: 1 };
    expect(thumbBounds([0, 0], 0, spaced)).toEqual({ lower: 0, upper: 0 });
    expect(thumbBounds([100, 100, 100], 2, spaced)).toEqual({ lower: 100, upper: 100 });
  });

  it('returns the same array when a thumb does not move', () => {
    const value = [20, 80];
    expect(moveThumb(value, 0, 20.2, range)).toBe(value);
  });

  it('snaps half-way up and ends on the last grid value', () => {
    const ticks = { ...range, step: 25 };
    // Ark's Ticks presses (10, 13, 24, 38, 62, 63, 88) land about 1 lower or higher through its
    // contain alignment; these are the values under them.
    expect([10, 12, 24, 38, 62, 63, 88].map(v => snapToStep(v, ticks))).toEqual([
      0, 0, 25, 50, 50, 75, 100,
    ]);
    expect(maxOnGrid({ min: 1, max: 10, step: 2 })).toBe(9);
  });

  it('a key snaps to the step it moves by, counted from the thumb below (zag snapValueToStep)', () => {
    const at = (name: string, value: number, init = {}, base = 0, top = 100) =>
      keyTarget(name, init, value, { lower: 0, upper: 100 }, range, 'horizontal', base, top);
    // Ark TicksWithoutSnapping: 63 PageUp -> 70, Shift+ArrowRight -> 80 (measured).
    expect(at('PageUp', 63)).toBe(70);
    expect(at('ArrowRight', 70, { shiftKey: true })).toBe(80);
    // Ark WithInput: 9 Shift+ArrowRight -> 20, 19 PageDown -> 10 (Task 4 parity).
    expect(at('ArrowRight', 9, { shiftKey: true })).toBe(20);
    expect(at('PageDown', 19)).toBe(10);
    // Half-way goes up, away from the base; past the top, the last grid value; below the base, it.
    expect(at('PageUp', 5)).toBe(20);
    expect(at('PageUp', 95, {}, 0, 97)).toBe(90);
    expect(at('PageDown', 25, {}, 20)).toBe(20);
    // Counted from the thumb below: 22 + 10k.
    expect(at('PageUp', 50, {}, 22)).toBe(62);
    expect(at('ArrowRight', 50.5, {}, 0)).toBe(52);
  });

  it('a tie between two thumbs goes to the higher one', () => {
    expect(closestThumb([20, 80], 49, 100)).toBe(0);
    expect(closestThumb([20, 80], 50, 100)).toBe(1);
    expect(closestThumb([80, 80], 70, 100)).toBe(1);
    // From zag source (`selectMovableThumb`), confirm in Task 4 parity.
    expect(closestThumb([100, 100], 90, 100)).toBe(0);
  });

  it('maps keys as Ark: horizontal arrows only, Shift and Page by the large step', () => {
    const bounds = { lower: 0, upper: 100 };
    const at = (name: string, init = {}, value = 50) =>
      keyTarget(name, init, value, bounds, range, 'horizontal');
    expect(at('ArrowRight')).toBe(51);
    expect(at('ArrowLeft')).toBe(49);
    expect(at('ArrowUp')).toBeNull();
    expect(at('ArrowDown')).toBeNull();
    expect(at('ArrowRight', { shiftKey: true })).toBe(60);
    expect(at('ArrowRight', { ctrlKey: true })).toBe(51);
    expect(at('PageUp', {}, 95)).toBe(100);
    expect(at('PageDown')).toBe(40);
    expect(keyTarget('Home', {}, 50, { lower: 20, upper: 80 }, range, 'horizontal')).toBe(20);
    expect(at('Tab')).toBeNull();
  });
});

describe('Slider primitive: pointer', () => {
  beforeEach(() => {
    rs.useFakeTimers();
  });
  afterEach(() => {
    // A press focuses its thumb a frame later: flush that inside act, while still mounted.
    act(() => {
      rs.runAllTimers();
    });
    rs.useRealTimers();
  });

  it('drag on thumb keeps the grab offset (no jump)', () => {
    const { onValueChange } = renderSlider({ defaultValue: [50] });
    // 5 px off the thumb centre: the value stays 50.
    press(thumb(), 55);
    expect(values()).toEqual([50]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(thumb()).toHaveAttribute('data-dragging');
    move(65);
    expect(values()).toEqual([60]);
    release(65);
    expect(thumb()).not.toHaveAttribute('data-dragging');
  });

  it('the grab offset is in pixels from the thumb as drawn (zag thumbDragOffset)', () => {
    renderSlider({ defaultValue: [50] });
    // Hovered, Ark's thumb draws its centre 0.6 px left of its place (scale over translate).
    const drawn = {
      left: 49.4,
      top: 5,
      width: 0,
      height: 0,
      right: 49.4,
      bottom: 5,
      x: 49.4,
      y: 5,
    };
    thumb().getBoundingClientRect = () => ({ ...drawn, toJSON: () => drawn }) as DOMRect;
    press(thumb(), 55);
    move(65);
    release(65);
    // 65 - 5.6 = 59.4: 59, where a value offset would give 60.
    expect(values()).toEqual([59]);
  });

  it('a thumb press keeps its pointerdown default, a track press prevents it (zag: the browser focus modality follows)', () => {
    renderSlider({ defaultValue: [20, 80], thumbs: 2 });
    const onThumb = pointer('pointerdown', 80);
    act(() => {
      thumb(1).dispatchEvent(onThumb);
    });
    expect(onThumb.defaultPrevented).toBe(false);
    // The control does not take the press its thumb started.
    expect(values()).toEqual([20, 80]);
    frame();
    expect(document.activeElement).toBe(thumb(1));
    release(80);
    const onTrack = pointer('pointerdown', 50);
    act(() => {
      control().dispatchEvent(onTrack);
    });
    expect(onTrack.defaultPrevented).toBe(true);
    release(50);
  });

  it('a press on the high thumb stacked at max moves and keeps focus on the low one, after the browser focuses the pressed thumb', () => {
    renderSlider({ defaultValue: [100, 100], thumbs: 2 });
    press(thumb(1), 100);
    // The press's mousedown default focuses the pressed thumb; the next frame moves it on (zag).
    act(() => thumb(1).focus());
    act(() => {
      rs.advanceTimersByTime(20);
    });
    expect(document.activeElement).toBe(thumb(0));
    expect(thumb(0)).toHaveAttribute('data-dragging');
    move(60);
    release(60);
    expect(values()).toEqual([60, 100]);
  });

  it('track press jumps then drags', () => {
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    press(control(), 80);
    expect(values()).toEqual([80]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'track-press' });
    expect(control()).toHaveAttribute('data-dragging');
    expect(screen.getByTestId('state')).toHaveTextContent('true:0');
    // Focus comes a frame later, as Ark (measured: body right after the press, then the thumb).
    expect(document.activeElement).toBe(document.body);
    frame();
    expect(document.activeElement).toBe(thumb());
    move(70);
    expect(values()).toEqual([70]);
    expect(onValueChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'drag' });
    release(70);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([70]);
    expect(screen.getByTestId('state')).toHaveTextContent('false:0');
    // The thumb stays focused after release.
    expect(document.activeElement).toBe(thumb());
  });

  it('range press moves closest thumb, a tie to the higher one, and focuses it', () => {
    const cases: [number, number[]][] = [
      [30, [30, 80]],
      [47, [47, 80]],
      [49, [49, 80]],
      [50, [20, 50]],
      [51, [20, 51]],
      [60, [20, 60]],
      [10, [10, 80]],
      [95, [20, 95]],
    ];
    for (const [x, expected] of cases) {
      const { unmount } = renderSlider({ defaultValue: [20, 80], thumbs: 2 });
      press(control(), x);
      release(x);
      frame();
      expect(values()).toEqual(expected);
      const moved = expected[0] === 20 ? 1 : 0;
      expect(document.activeElement).toBe(thumb(moved));
      unmount();
    }
  });

  it('stacked thumbs pick like Ark', () => {
    // [80, 80]: a press below or on the stack picks the high thumb (tie), clamped at the low one.
    // Ark's row "81 -> NOTHING" is its 44 px ::before thumb hit area: 81 is within 22 px of the
    // thumb, so it was a thumb press there. A pure track press at 81 is [80, 81] by the zag rule;
    // Task 4 parity checks it with real geometry.
    for (const x of [70, 79, 80, 81]) {
      const { unmount, onValueChange } = renderSlider({ defaultValue: [80, 80], thumbs: 2 });
      press(control(), x);
      release(x);
      expect(values()).toEqual(x === 81 ? [80, 81] : [80, 80]);
      if (x !== 81) expect(onValueChange).not.toHaveBeenCalled();
      unmount();
    }
    const above = renderSlider({ defaultValue: [80, 80], thumbs: 2 });
    press(control(), 90);
    release(90);
    expect(values()).toEqual([80, 90]);
    above.unmount();

    // Pressing the low thumb of the stack and dragging left moves it; right, it stays.
    const left = renderSlider({ defaultValue: [80, 80], thumbs: 2 });
    press(thumb(0), 80);
    move(59);
    release(59);
    expect(values()).toEqual([59, 80]);
    left.unmount();
    const right = renderSlider({ defaultValue: [80, 80], thumbs: 2 });
    press(thumb(0), 80);
    move(95);
    release(95);
    expect(values()).toEqual([80, 80]);
    right.unmount();

    // From zag source (`selectMovableThumb`), confirm in Task 4 parity: both at max, the low one moves.
    renderSlider({ defaultValue: [100, 100], thumbs: 2 });
    press(control(), 90);
    release(90);
    expect(values()).toEqual([90, 100]);
  });

  it('thumbs never cross', () => {
    const high = renderSlider({ defaultValue: [20, 80], thumbs: 2 });
    press(thumb(1), 80);
    move(5);
    release(5);
    expect(values()).toEqual([20, 20]);
    high.unmount();
    renderSlider({ defaultValue: [20, 80], thumbs: 2 });
    press(thumb(0), 20);
    move(99);
    release(99);
    expect(values()).toEqual([80, 80]);
  });

  it('minStepsBetweenThumbs holds: the gap is minSteps x step', () => {
    const one = renderSlider({ defaultValue: [20, 80], thumbs: 2, minStepsBetweenThumbs: 10 });
    press(thumb(1), 80);
    move(0);
    release(0);
    expect(values()).toEqual([20, 30]);
    one.unmount();
    const low = renderSlider({ defaultValue: [20, 80], thumbs: 2, minStepsBetweenThumbs: 10 });
    press(thumb(0), 20);
    move(100);
    release(100);
    expect(values()).toEqual([70, 80]);
    low.unmount();
    const five = renderSlider({
      defaultValue: [20, 80],
      thumbs: 2,
      step: 5,
      minStepsBetweenThumbs: 10,
    });
    press(thumb(1), 80);
    move(0);
    release(0);
    expect(values()).toEqual([20, 70]);
    five.unmount();
    // A track press respects it the same way.
    renderSlider({ defaultValue: [20, 30], thumbs: 2, minStepsBetweenThumbs: 10 });
    press(control(), 27);
    release(27);
    press(control(), 24);
    release(24);
    expect(values()).toEqual([20, 30]);
  });

  it('contain alignment: the value maps across the control minus the thumb (Ark: press 80 -> 81, 30 -> 29; magnitudes here from the fixture 100 px control and 10 px thumb)', () => {
    renderSlider({ defaultValue: [50] });
    // A 10 px thumb travels from 5 to 95 on the 100 px control.
    const box = { left: 0, top: 0, width: 10, height: 10, right: 10, bottom: 10, x: 0, y: 0 };
    thumb().getBoundingClientRect = () => ({ ...box, toJSON: () => box }) as DOMRect;
    const at = (x: number) => {
      press(control(), x);
      release(x);
      return values()[0];
    };
    expect([at(5), at(50), at(95), at(80), at(30), at(0), at(100)]).toEqual([
      0, 50, 100, 83, 28, 0, 100,
    ]);
  });

  it('contain alignment reads the layout width (zag offsetWidth), not a scaled (hovered) rect', () => {
    renderSlider({ defaultValue: [50] });
    // Hovered, the 10 px thumb draws 11 px wide (scale-110); its layout width stays 10.
    const box = { left: 0, top: 0, width: 11, height: 11, right: 11, bottom: 11, x: 0, y: 0 };
    thumb().getBoundingClientRect = () => ({ ...box, toJSON: () => box }) as DOMRect;
    Object.defineProperty(thumb(), 'offsetWidth', { value: 10 });
    Object.defineProperty(thumb(), 'offsetHeight', { value: 10 });
    press(control(), 80);
    release(80);
    expect(values()).toEqual([83]);
  });

  it('keeps tracking outside the control, clamped, and ends once on release outside', () => {
    const { onValueCommit } = renderSlider({ defaultValue: [50] });
    press(thumb(), 50);
    move(300);
    expect(values()).toEqual([100]);
    move(-200);
    expect(values()).toEqual([0]);
    release(-200);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
  });

  it('with cancelDragOnEscape false, Escape mid-drag changes nothing: the drag goes on and the key reaches the document (Ark, measured)', () => {
    const { onValueChange, onValueCommit } = renderSlider({
      defaultValue: [50],
      cancelDragOnEscape: false,
    });
    const seen = rs.fn((event: KeyboardEvent) => event.defaultPrevented);
    document.addEventListener('keydown', seen);
    press(thumb(), 50);
    move(55);
    key(thumb(), 'Escape');
    move(66);
    release(66);
    expect(values()).toEqual([66]);
    expect(changes(onValueChange)).toEqual([[55], [66]]);
    expect(changes(onValueCommit)).toEqual([[66]]);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen.mock.results[0]?.value).toBe(false);
    document.removeEventListener('keydown', seen);
  });

  it('the right mouse button does nothing', () => {
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    press(control(), 80, { button: 2 });
    release(80);
    expect(values()).toEqual([50]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('pointercancel ends the drag like a release (zag routes it to pointerup): the thumb stops following', () => {
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    act(() => {
      document.dispatchEvent(pointer('pointercancel', 60));
    });
    expect(thumb()).not.toHaveAttribute('data-dragging');
    expect(changes(onValueCommit)).toEqual([[60]]);
    move(90);
    expect(values()).toEqual([60]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('a contextmenu mid-drag ends it like a release (zag trackPointerMove)', () => {
    const { onValueCommit } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    act(() => {
      document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    });
    expect(thumb()).not.toHaveAttribute('data-dragging');
    expect(changes(onValueCommit)).toEqual([[60]]);
  });

  it('no coalescing: several pointermoves inside one frame give one change each (Ark)', () => {
    const { onValueChange } = renderSlider({ defaultValue: [50] });
    press(thumb(), 50);
    act(() => {
      for (const x of [52, 54, 54, 56]) document.dispatchEvent(pointer('pointermove', x));
    });
    // 54 twice: the second asks for no new value.
    expect(changes(onValueChange)).toEqual([[52], [54], [56]]);
    release(56);
  });

  it('stacked at the last grid value below an off-grid max: the low thumb moves (zag selectMovableThumb, confirm in Task 4 parity)', () => {
    // max 100 with step 30: the grid ends at 90.
    renderSlider({ defaultValue: [90, 90], thumbs: 2, step: 30 });
    press(control(), 60);
    release(60);
    expect(values()).toEqual([60, 90]);
  });

  it('snaps to the step on the Ticks slider (step 25, marks), and a marker click jumps', () => {
    const presses: [number, number][] = [
      [10, 0],
      // Ark's press at 13 is the value 12 (contain alignment, see the contain test).
      [12, 0],
      [24, 25],
      [38, 50],
      [62, 50],
      [63, 75],
      [88, 100],
    ];
    const marks = [0, 25, 50, 75, 100];
    for (const [x, expected] of presses) {
      const { unmount } = renderSlider({ defaultValue: [0], step: 25, marks });
      press(control(), x);
      release(x);
      expect(values()).toEqual([expected]);
      unmount();
    }
    // Drag: 62 -> 50, 64 -> 75, and Ark's 87 -> 100, which is the value 88 (contain alignment).
    const drag = renderSlider({ defaultValue: [0], step: 25, marks });
    press(control(), 60);
    move(62);
    expect(values()).toEqual([50]);
    move(64);
    expect(values()).toEqual([75]);
    move(88);
    expect(values()).toEqual([100]);
    release(88);
    drag.unmount();

    // A marker press is a track press, then its click lands the thumb on the marker. Measured
    // on Ark's Ticks: chg [75] on the press, an end on release and another on the click.
    const { onValueChange, onValueCommit } = renderSlider({
      defaultValue: [0],
      step: 25,
      marks,
    });
    const marker = screen.getAllByTestId('slider--marker')[3] as HTMLElement;
    expect(marker).toHaveAttribute('role', 'presentation');
    press(marker, 75);
    release(75);
    fireEvent.click(marker);
    expect(values()).toEqual([75]);
    expect(changes(onValueChange)).toEqual([[75]]);
    expect(changes(onValueCommit)).toEqual([[75], [75]]);
  });

  it('a marker press is a track press at the pointer; its click then moves the nearest thumb onto the marker (Ark: 27 then 25)', () => {
    // Ark TicksWithoutSnapping, a press on the right edge of the "25" label: chg [27], end [27]
    // on release, then the click: chg [25], end [25].
    const { onValueChange, onValueCommit } = renderSlider({
      defaultValue: [40],
      marks: [0, 25, 50, 75, 100],
    });
    const marker = screen.getAllByTestId('slider--marker')[1] as HTMLElement;
    press(marker, 27);
    expect(values()).toEqual([27]);
    release(27);
    fireEvent.click(marker);
    expect(values()).toEqual([25]);
    expect(changes(onValueChange)).toEqual([[27], [25]]);
    expect(changes(onValueCommit)).toEqual([[27], [25]]);
    // The press and the click that lands the marker both report track-press (R203).
    for (const call of [...onValueChange.mock.calls, ...onValueCommit.mock.calls]) {
      expect(call[1]).toMatchObject({ reason: 'track-press' });
    }
  });

  it('a marker click on a read-only or disabled slider does nothing', () => {
    for (const locked of [{ readOnly: true }, { disabled: true }]) {
      const { onValueChange, onValueCommit, unmount } = renderSlider({
        defaultValue: [40],
        marks: [25],
        ...locked,
      });
      fireEvent.click(screen.getByTestId('slider--marker'));
      expect(values()).toEqual([40]);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onValueCommit).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('marker data-state: under-value, at-value (within the range) or over-value (Ark)', () => {
    const states = () =>
      screen.getAllByTestId('slider--marker').map(el => el.getAttribute('data-state'));
    const single = renderSlider({ defaultValue: [50], marks: [25, 50, 75] });
    expect(states()).toEqual(['under-value', 'at-value', 'over-value']);
    single.unmount();
    renderSlider({ defaultValue: [20, 60], thumbs: 2, marks: [0, 25, 50, 75] });
    expect(states()).toEqual(['under-value', 'at-value', 'at-value', 'over-value']);
  });

  it('only the dragged thumb has data-dragging, and the focused thumb data-focus (Ark z-index)', () => {
    renderSlider({ defaultValue: [20, 80], thumbs: 2 });
    expect(thumb(0)).not.toHaveAttribute('data-focus');
    press(control(), 70);
    expect(thumb(1)).toHaveAttribute('data-dragging');
    expect(thumb(0)).not.toHaveAttribute('data-dragging');
    expect(control()).toHaveAttribute('data-dragging');
    expect(thumb(1)).toHaveAttribute('data-focus');
    expect(thumb(0)).not.toHaveAttribute('data-focus');
    release(70);
    act(() => thumb(0).focus());
    expect(thumb(0)).toHaveAttribute('data-focus');
    expect(thumb(1)).not.toHaveAttribute('data-focus');
  });

  it('api.setThumbValue: snapped, kept between the neighbours, then an end (Ark setThumbValue)', () => {
    const { onValueChange, onValueCommit } = renderSlider({
      defaultValue: [20, 80],
      thumbs: 2,
      step: 5,
      extra: <SetThumb index={1} value={12} />,
    });
    fireEvent.click(screen.getByRole('button', { name: 'set' }));
    expect(values()).toEqual([20, 20]);
    expect(changes(onValueChange)).toEqual([[20, 20]]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'input-commit' });
    expect(changes(onValueCommit)).toEqual([[20, 20]]);
    expect(onValueCommit.mock.calls[0]?.[1]).toMatchObject({ reason: 'input-commit' });
    // The same value again: only the end, as Ark.
    fireEvent.click(screen.getByRole('button', { name: 'set' }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledTimes(2);
  });

  it('a press on a thumb stacked at max moves the lowest of the stack (zag selectMovableThumb)', () => {
    renderSlider({ defaultValue: [100, 100], thumbs: 2 });
    press(thumb(1), 100);
    move(60);
    release(60);
    expect(values()).toEqual([60, 100]);
  });

  it('onValueChange count during drag = Ark (press + 1 per move) and onValueCommit once on release', () => {
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    press(control(), 80);
    for (const x of [77, 73, 69, 64, 60, 56, 52, 48, 44, 40]) move(x);
    expect(onValueChange).toHaveBeenCalledTimes(11);
    expect(onValueCommit).not.toHaveBeenCalled();
    release(40);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([40]);
  });

  it('a click: 1 change and 1 end; at the same value only the end; a still thumb press only the end', () => {
    const click = renderSlider({ defaultValue: [50] });
    press(control(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueCommit).toHaveBeenCalledTimes(1);
    press(control(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueCommit).toHaveBeenCalledTimes(2);
    // Thumb press, no move, release: from zag source (POINTER_UP always ends), confirm in Task 4 parity.
    press(thumb(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueCommit).toHaveBeenCalledTimes(3);
  });

  it('details.cancel() keeps the value', () => {
    const cancel = (_value: number[], details: { cancel(): void }) => details.cancel();
    const { onValueCommit } = renderSlider({ defaultValue: [50], onValueChange: cancel });
    press(control(), 80);
    move(70);
    release(70);
    expect(values()).toEqual([50]);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([50]);
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([50]);
  });

  it('a controlled slider follows its value, and the end reports the asked value', () => {
    const { onValueChange, onValueCommit, rerender } = renderSlider({ value: [50] });
    press(control(), 80);
    expect(changes(onValueChange)).toEqual([[80]]);
    expect(values()).toEqual([50]);
    release(80);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([80]);
    rerender(<Fixture value={[80]} />);
    expect(values()).toEqual([80]);
  });

  it('disabled and readOnly ignore input', () => {
    const disabled = renderSlider({ defaultValue: [50], disabled: true });
    expect(thumb()).not.toHaveAttribute('tabindex');
    expect(thumb()).toHaveAttribute('aria-disabled', 'true');
    expect(thumb()).toHaveAttribute('data-disabled');
    expect(control()).toHaveAttribute('data-disabled');
    expect(screen.getByTestId('slider')).toHaveAttribute('data-disabled');
    press(control(), 80);
    release(80);
    press(thumb(), 50);
    move(70);
    release(70);
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([50]);
    expect(disabled.onValueChange).not.toHaveBeenCalled();
    expect(disabled.onValueCommit).not.toHaveBeenCalled();
    disabled.unmount();

    const readOnly = renderSlider({ defaultValue: [50], readOnly: true });
    expect(thumb()).toHaveAttribute('tabindex', '0');
    expect(thumb()).not.toHaveAttribute('aria-readonly');
    expect(thumb()).not.toHaveAttribute('data-readonly');
    press(control(), 80);
    release(80);
    key(thumb(), 'ArrowRight');
    key(thumb(), 'End');
    expect(values()).toEqual([50]);
    expect(readOnly.onValueChange).not.toHaveBeenCalled();
    expect(readOnly.onValueCommit).not.toHaveBeenCalled();
  });

  it('invalid marks the root and control only and stays interactive', () => {
    const { onValueChange } = renderSlider({ defaultValue: [80], invalid: true });
    expect(screen.getByTestId('slider')).toHaveAttribute('data-invalid');
    expect(control()).toHaveAttribute('data-invalid');
    expect(thumb()).not.toHaveAttribute('data-invalid');
    expect(thumb()).not.toHaveAttribute('aria-invalid');
    press(thumb(), 80);
    move(90);
    release(90);
    expect(values()).toEqual([90]);
    expect(onValueChange).toHaveBeenCalled();
  });

  it('unmount while dragging removes the listeners: later moves change nothing', () => {
    const removed = rs.spyOn(document, 'removeEventListener');
    const { onValueChange, onValueCommit, unmount } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    unmount();
    // An unmount ends silently.
    expect(onValueCommit).not.toHaveBeenCalled();
    const types = removed.mock.calls.map(call => call[0]);
    expect(types).toEqual(expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel']));
    move(90);
    release(90);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    removed.mockRestore();
  });

  it('live state: N pointermoves cause 0 React renders of the range; the thumb renders for aria-valuenow only', () => {
    const onRangeRender = rs.fn();
    const onThumbRender = rs.fn();
    renderSlider({ defaultValue: [50], onRangeRender, onThumbRender });
    const range = screen.getByTestId('slider--range');
    expect(range.style.getPropertyValue('--slider-range-end')).toBe('50%');
    expect(thumb().style.getPropertyValue('--slider-thumb-position')).toBe('50%');
    press(thumb(), 50);
    onRangeRender.mockClear();
    onThumbRender.mockClear();
    // Five moves inside one frame: each reported (no coalescing), still 0 range renders.
    act(() => {
      for (const x of [52, 54, 56, 58, 60]) document.dispatchEvent(pointer('pointermove', x));
      rs.advanceTimersByTime(20);
    });
    for (const x of [62, 64, 66]) move(x);
    expect(values()).toEqual([66]);
    expect(range.style.getPropertyValue('--slider-range-end')).toBe('66%');
    expect(thumb().style.getPropertyValue('--slider-thumb-position')).toBe('66%');
    expect(onRangeRender).not.toHaveBeenCalled();
    // At most one render per value change (8 moves), for aria-valuenow.
    expect(onThumbRender.mock.calls.length).toBeLessThanOrEqual(8);
    release(66);
  });
  // From UI SDK c0159a7b `packages/react/test/slider-escape-drag.test.tsx` (59d2e3f0; THIRD_PARTY_NOTICES.md).
  it('Escape during a thumb drag puts the value back, commits nothing and stops there', () => {
    const onKeyDown = rs.fn();
    document.addEventListener('keydown', onKeyDown);
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    press(thumb(), 50);
    frame();
    move(70);
    expect(values()).toEqual([70]);
    key(document.activeElement as Element, 'Escape');
    release(70);
    expect(values()).toEqual([50]);
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'drag' });
    expect(onValueCommit).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(screen.getByTestId('state')).toHaveTextContent('false');
    document.removeEventListener('keydown', onKeyDown);
  });

  it("Escape during a controlled slider's drag commits nothing either", () => {
    const { onValueChange, onValueCommit, rerender } = renderSlider({ value: [50] });
    press(thumb(), 50);
    frame();
    move(70);
    rerender(<Fixture value={[70]} onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    expect(values()).toEqual([70]);
    key(thumb(), 'Escape');
    release(70);
    expect(changes(onValueChange).at(-1)).toEqual([50]);
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('the release after Escape ends a thumb drag clicks nothing around the slider', () => {
    const onClick = rs.fn();
    renderSlider({ defaultValue: [50], extra: null });
    screen.getByTestId('slider').addEventListener('click', onClick);
    press(thumb(), 50);
    frame();
    move(70);
    key(thumb(), 'Escape');
    act(() => {
      thumb().dispatchEvent(pointer('pointerup', 70, { buttons: 0 }));
      thumb().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClick).not.toHaveBeenCalled();
    // A later click goes through.
    act(() => {
      thumb().dispatchEvent(pointer('pointerdown', 50));
      thumb().dispatchEvent(pointer('pointerup', 50, { buttons: 0 }));
      thumb().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Escape with no drag running does nothing', () => {
    const onKeyDown = rs.fn();
    document.addEventListener('keydown', onKeyDown);
    const { onValueChange } = renderSlider({ defaultValue: [50] });
    key(thumb(), 'Escape');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', onKeyDown);
  });
});

describe('Slider primitive: keyboard and ARIA', () => {
  it('renders the thumb ARIA, value text and hidden inputs', () => {
    const getAriaValueText = (value: number, index: number) => `${index}:${value}`;
    render(
      <Fixture
        defaultValue={[20, 80]}
        thumbs={2}
        min={0}
        max={100}
        getAriaValueText={getAriaValueText}
      />,
    );
    expect(thumb(1)).toHaveAttribute('aria-valuenow', '80');
    // Ark (zag getRangeAtIndex): each thumb's range stops at its neighbour.
    expect(thumb(1)).toHaveAttribute('aria-valuemin', '20');
    expect(thumb(1)).toHaveAttribute('aria-valuemax', '100');
    expect(thumb(0)).toHaveAttribute('aria-valuemin', '0');
    expect(thumb(0)).toHaveAttribute('aria-valuemax', '80');
    expect(thumb(1)).toHaveAttribute('aria-valuetext', '1:80');
    expect(thumb(1)).toHaveAttribute('aria-orientation', 'horizontal');
    expect(thumb(1)).toHaveAttribute('tabindex', '0');
    expect(thumb(1)).not.toHaveAttribute('aria-disabled');
    const inputs = screen.getAllByTestId('slider--hidden-input') as HTMLInputElement[];
    expect(inputs.map(input => input.value)).toEqual(['20', '80']);
  });

  // UI SDK b9eb6c01 (packages/vue/test/author-attributes.test.ts, on our slider thumb).
  it('a thumb keeps the value text passed to it, like a translated one', () => {
    render(
      <Root defaultValue={[20]}>
        <Control>
          <Thumb index={0} aria-label='Valeur' aria-valuetext='vingt pour cent' />
        </Control>
      </Root>,
    );
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'vingt pour cent');
  });

  it('a thumb ARIA range keeps minSteps x step from its neighbour (zag getRangeAtIndex)', () => {
    render(<Fixture defaultValue={[20, 80]} thumbs={2} step={5} minStepsBetweenThumbs={2} />);
    expect(thumb(0)).toHaveAttribute('aria-valuemax', '70');
    expect(thumb(1)).toHaveAttribute('aria-valuemin', '30');
  });

  // Ours: one thumb needs no index.
  it('a thumb with no index is the first value', () => {
    render(
      <Root defaultValue={[40]} aria-label='Volume' role='group'>
        <Control>
          <Track>
            <Range />
          </Track>
          <Thumb aria-label='Volume' data-testid='thumb' />
        </Control>
      </Root>,
    );
    const thumb = screen.getByTestId('thumb');
    expect(thumb.getAttribute('aria-valuenow')).toBe('40');
    act(() => thumb.focus());
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('41');
  });

  it('value text falls back to the number', () => {
    render(<Fixture defaultValue={[32]} />);
    expect(thumb()).toHaveAttribute('aria-valuetext', '32');
  });

  it('keys: arrows/Page/Home/End, with a change then an end per handled keydown', () => {
    const { onValueChange, onValueCommit } = renderSlider({ defaultValue: [50] });
    const steps: [string, KeyboardEventInit, number][] = [
      ['ArrowRight', {}, 51],
      ['ArrowLeft', {}, 50],
      ['ArrowRight', { shiftKey: true }, 60],
      ['ArrowLeft', { shiftKey: true }, 50],
      ['PageUp', {}, 60],
      ['PageDown', {}, 50],
      ['ArrowRight', { ctrlKey: true }, 51],
      // A large step lands on its own grid (zag snapValueToStep): 51 + 10 is 60.
      ['ArrowRight', { ctrlKey: true, shiftKey: true }, 60],
      ['PageUp', { shiftKey: true }, 70],
      ['Home', {}, 0],
      ['End', {}, 100],
    ];
    for (const [name, init, expected] of steps) {
      key(thumb(), name, init);
      expect(values()).toEqual([expected]);
    }
    expect(onValueChange).toHaveBeenCalledTimes(steps.length);
    expect(onValueCommit).toHaveBeenCalledTimes(steps.length);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'step-key' });
    // At the max: no change, but still an end.
    key(thumb(), 'ArrowRight');
    expect(onValueChange).toHaveBeenCalledTimes(steps.length);
    expect(onValueCommit).toHaveBeenCalledTimes(steps.length + 1);
    // ArrowUp/ArrowDown do nothing on a horizontal slider, with no callbacks.
    key(thumb(), 'ArrowDown');
    key(thumb(), 'ArrowUp');
    expect(values()).toEqual([100]);
    expect(onValueCommit).toHaveBeenCalledTimes(steps.length + 1);
  });

  it('keys follow the step (5 and 0.5), and the large step is 10 steps unless given', () => {
    const five = renderSlider({ defaultValue: [50], step: 5 });
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([55]);
    // The large step (50) lands on its own grid: 55 - 50 is 0, then 50.
    key(thumb(), 'PageDown');
    expect(values()).toEqual([0]);
    key(thumb(), 'ArrowRight', { shiftKey: true });
    expect(values()).toEqual([50]);
    five.unmount();
    const half = renderSlider({ defaultValue: [50], step: 0.5 });
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([50.5]);
    key(thumb(), 'PageUp');
    expect(values()).toEqual([55]);
    half.unmount();
    // From zag source (the DS sets no largeStep): 50 + 20 is 70, half-way on the 20 grid, so 80.
    renderSlider({ defaultValue: [50], largeStep: 20 });
    key(thumb(), 'PageUp');
    expect(values()).toEqual([80]);
  });

  it('range keys stop at the other thumb and at minSteps x step', () => {
    const { onValueChange, onValueCommit } = renderSlider({
      defaultValue: [20, 80],
      thumbs: 2,
    });
    key(thumb(0), 'ArrowRight');
    expect(values()).toEqual([21, 80]);
    key(thumb(0), 'End');
    expect(values()).toEqual([80, 80]);
    onValueChange.mockClear();
    onValueCommit.mockClear();
    key(thumb(1), 'Home');
    expect(values()).toEqual([80, 80]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommit).toHaveBeenCalledTimes(1);
  });

  it('minStepsBetweenThumbs 2 via keyboard: high Home -> [20,22], low End -> [78,80]', () => {
    const high = renderSlider({ defaultValue: [20, 80], thumbs: 2, minStepsBetweenThumbs: 2 });
    key(thumb(1), 'Home');
    expect(values()).toEqual([20, 22]);
    high.unmount();
    renderSlider({ defaultValue: [20, 80], thumbs: 2, minStepsBetweenThumbs: 2 });
    key(thumb(0), 'End');
    expect(values()).toEqual([78, 80]);
  });

  it('vertical: ArrowUp/ArrowDown step, ArrowLeft/ArrowRight do nothing (mirror of the measured horizontal rule)', () => {
    renderSlider({ defaultValue: [50], orientation: 'vertical' });
    expect(thumb()).toHaveAttribute('aria-orientation', 'vertical');
    key(thumb(), 'ArrowUp');
    expect(values()).toEqual([51]);
    key(thumb(), 'ArrowDown');
    key(thumb(), 'ArrowDown');
    expect(values()).toEqual([49]);
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([49]);
  });

  it('tracks the focused thumb for the bubble', () => {
    render(<Fixture defaultValue={[20, 80]} thumbs={2} />);
    expect(screen.getByTestId('state')).toHaveTextContent('false:null');
    act(() => thumb(1).focus());
    expect(screen.getByTestId('state')).toHaveTextContent('false:1');
    act(() => thumb(1).blur());
    expect(screen.getByTestId('state')).toHaveTextContent('false:null');
  });

  it('checkPattern(root, "slider") gives 0 problems (horizontal: minus the Up/Down keys Ark ignores)', async () => {
    // Ark: ArrowUp/ArrowDown are no-ops on a horizontal slider (measured), where the APG raises.
    const ARK_KEYS = ['ArrowUp should raise', 'ArrowDown should lower'];
    const cases: [FixtureProps, readonly string[]][] = [
      [{ defaultValue: [30] }, ARK_KEYS],
      // A range thumb's Home/End stop at the other thumb (Ark), its aria-valuemin/max.
      [{ defaultValue: [20, 80], thumbs: 2 }, ARK_KEYS],
      [{ defaultValue: [10], step: 5 }, ARK_KEYS],
      [{ defaultValue: [30], orientation: 'vertical' }, []],
      [{ defaultValue: [30], disabled: true }, []],
    ];
    for (const [props, exempt] of cases) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(screen.getByTestId('slider'), 'slider', { act, exempt });
      unmount();
    }
  });
});

describe('SliderReason', () => {
  it('lists exactly the words its senders send', () => {
    const exact: Equals<
      SliderReason,
      'drag' | 'track-press' | 'step-key' | 'input-commit' | 'reset' | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });
});
