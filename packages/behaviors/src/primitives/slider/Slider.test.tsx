// Every expected value comes from the Ark Slider measurements (Task 1, slider-ark.md). The tests
// lay the control out 100 px wide from x = 0, with min 0 and max 100, so x is the value.
import { type ComponentProps, Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { checkPattern } from '../../testing';
import { Control, HiddenInput, Marker, Range, Root, Thumb, Track, useSliderState } from './Slider';
import {
  closestThumb,
  keyTarget,
  maxOnGrid,
  moveThumb,
  snapToStep,
  stepValue,
  thumbBounds,
} from './sliderValues';

type FixtureProps = ComponentProps<typeof Root> & {
  thumbs?: number;
  marks?: number[];
  onRangeRender?: () => void;
  onThumbRender?: () => void;
};

function Fixture({ thumbs = 1, marks = [], onRangeRender, onThumbRender, ...props }: FixtureProps) {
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
    </Root>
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

/** The control is 100 px wide from 0, so a pointer at x sits at value x (min 0, max 100). */
function layOut() {
  const box = { left: 0, top: 0, width: 100, height: 10, right: 100, bottom: 10, x: 0, y: 0 };
  control().getBoundingClientRect = () => ({ ...box, toJSON: () => box }) as DOMRect;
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
const key = (el: Element, name: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(el, { key: name, ...init });

function renderSlider(props: FixtureProps = {}) {
  const onValueChange = rs.fn();
  const onValueChangeEnd = rs.fn();
  const result = render(
    <Fixture onValueChange={onValueChange} onValueChangeEnd={onValueChangeEnd} {...props} />,
  );
  layOut();
  return { ...result, onValueChange, onValueChangeEnd };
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

  it('keeps thumbs within the bounds when they are too close for the gap', () => {
    const spaced = { ...range, minStepsBetweenThumbs: 1 };
    expect(thumbBounds([0, 0], 0, spaced)).toEqual({ lower: 0, upper: 0 });
    expect(thumbBounds([100, 100, 100], 2, spaced)).toEqual({ lower: 100, upper: 100 });
  });

  it('returns the same array when a thumb does not move', () => {
    const value = [20, 80];
    expect(moveThumb(value, 0, 20.2, range)).toBe(value);
  });

  it('snaps half-way up, steps onto the grid, and ends on the last grid value', () => {
    const ticks = { ...range, step: 25 };
    // Ark's Ticks presses (10, 13, 24, 38, 62, 63, 88) land about 1 lower or higher through its
    // contain alignment; these are the values under them.
    expect([10, 12, 24, 38, 62, 63, 88].map(v => snapToStep(v, ticks))).toEqual([
      0, 0, 25, 50, 50, 75, 100,
    ]);
    expect(stepValue(0.5, 1, { ...range, step: 0.5 })).toBe(1);
    expect(maxOnGrid({ min: 1, max: 10, step: 2 })).toBe(9);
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
    rs.runAllTimers();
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

  it('track press jumps then drags', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(control(), 80);
    expect(values()).toEqual([80]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'track-press' });
    expect(control()).toHaveAttribute('data-dragging');
    expect(screen.getByTestId('state')).toHaveTextContent('true:0');
    expect(document.activeElement).toBe(thumb());
    move(70);
    expect(values()).toEqual([70]);
    expect(onValueChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'drag' });
    release(70);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(1);
    expect(onValueChangeEnd.mock.calls[0]?.[0]).toEqual([70]);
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

  it('keeps tracking outside the control, clamped, and ends once on release outside', () => {
    const { onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(thumb(), 50);
    move(300);
    expect(values()).toEqual([100]);
    move(-200);
    expect(values()).toEqual([0]);
    release(-200);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(1);
  });

  it('the right mouse button does nothing', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(control(), 80, { button: 2 });
    release(80);
    expect(values()).toEqual([50]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueChangeEnd).not.toHaveBeenCalled();
  });

  it('pointercancel ends the drag like a release (zag routes it to pointerup): the thumb stops following', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    act(() => {
      document.dispatchEvent(pointer('pointercancel', 60));
    });
    expect(thumb()).not.toHaveAttribute('data-dragging');
    expect(changes(onValueChangeEnd)).toEqual([[60]]);
    move(90);
    expect(values()).toEqual([60]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('a contextmenu mid-drag ends it like a release (zag trackPointerMove)', () => {
    const { onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    act(() => {
      document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    });
    expect(thumb()).not.toHaveAttribute('data-dragging');
    expect(changes(onValueChangeEnd)).toEqual([[60]]);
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

    const { onValueChange, onValueChangeEnd } = renderSlider({
      defaultValue: [0],
      step: 25,
      marks,
    });
    const marker = screen.getAllByTestId('slider--marker')[3] as HTMLElement;
    expect(marker).toHaveAttribute('role', 'presentation');
    press(marker, 75);
    release(75);
    expect(values()).toEqual([75]);
    expect(changes(onValueChange)).toEqual([[75]]);
    // Ark fires onValueChangeEnd twice on a marker click (measured: end 6, end 6).
    expect(changes(onValueChangeEnd)).toEqual([[75], [75]]);
  });

  it('onValueChange count during drag = Ark (press + 1 per move) and onValueChangeEnd once on release', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    press(control(), 80);
    for (const x of [77, 73, 69, 64, 60, 56, 52, 48, 44, 40]) move(x);
    expect(onValueChange).toHaveBeenCalledTimes(11);
    expect(onValueChangeEnd).not.toHaveBeenCalled();
    release(40);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(1);
    expect(onValueChangeEnd.mock.calls[0]?.[0]).toEqual([40]);
  });

  it('a click: 1 change and 1 end; at the same value only the end; a still thumb press only the end', () => {
    const click = renderSlider({ defaultValue: [50] });
    press(control(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueChangeEnd).toHaveBeenCalledTimes(1);
    press(control(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueChangeEnd).toHaveBeenCalledTimes(2);
    // Thumb press, no move, release: from zag source (POINTER_UP always ends), confirm in Task 4 parity.
    press(thumb(), 30);
    release(30);
    expect(click.onValueChange).toHaveBeenCalledTimes(1);
    expect(click.onValueChangeEnd).toHaveBeenCalledTimes(3);
  });

  it('details.cancel() keeps the value', () => {
    const cancel = (_value: number[], details: { cancel(): void }) => details.cancel();
    const { onValueChangeEnd } = renderSlider({ defaultValue: [50], onValueChange: cancel });
    press(control(), 80);
    move(70);
    release(70);
    expect(values()).toEqual([50]);
    expect(onValueChangeEnd.mock.calls[0]?.[0]).toEqual([50]);
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([50]);
  });

  it('a controlled slider follows its value, and the end reports the asked value', () => {
    const { onValueChange, onValueChangeEnd, rerender } = renderSlider({ value: [50] });
    press(control(), 80);
    expect(changes(onValueChange)).toEqual([[80]]);
    expect(values()).toEqual([50]);
    release(80);
    expect(onValueChangeEnd.mock.calls[0]?.[0]).toEqual([80]);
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
    expect(disabled.onValueChangeEnd).not.toHaveBeenCalled();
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
    expect(readOnly.onValueChangeEnd).not.toHaveBeenCalled();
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
    const { onValueChange, onValueChangeEnd, unmount } = renderSlider({ defaultValue: [50] });
    press(control(), 60);
    unmount();
    // An unmount ends silently.
    expect(onValueChangeEnd).not.toHaveBeenCalled();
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
    expect(thumb(1)).toHaveAttribute('aria-valuemin', '0');
    expect(thumb(1)).toHaveAttribute('aria-valuemax', '100');
    expect(thumb(1)).toHaveAttribute('aria-valuetext', '1:80');
    expect(thumb(1)).toHaveAttribute('aria-orientation', 'horizontal');
    expect(thumb(1)).toHaveAttribute('tabindex', '0');
    expect(thumb(1)).not.toHaveAttribute('aria-disabled');
    const inputs = screen.getAllByTestId('slider--hidden-input') as HTMLInputElement[];
    expect(inputs.map(input => input.value)).toEqual(['20', '80']);
  });

  it('value text falls back to the number', () => {
    render(<Fixture defaultValue={[32]} />);
    expect(thumb()).toHaveAttribute('aria-valuetext', '32');
  });

  it('keys: arrows/Page/Home/End, with a change then an end per handled keydown', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({ defaultValue: [50] });
    const steps: [string, KeyboardEventInit, number][] = [
      ['ArrowRight', {}, 51],
      ['ArrowLeft', {}, 50],
      ['ArrowRight', { shiftKey: true }, 60],
      ['ArrowLeft', { shiftKey: true }, 50],
      ['PageUp', {}, 60],
      ['PageDown', {}, 50],
      ['ArrowRight', { ctrlKey: true }, 51],
      ['ArrowRight', { ctrlKey: true, shiftKey: true }, 61],
      ['PageUp', { shiftKey: true }, 71],
      ['Home', {}, 0],
      ['End', {}, 100],
    ];
    for (const [name, init, expected] of steps) {
      key(thumb(), name, init);
      expect(values()).toEqual([expected]);
    }
    expect(onValueChange).toHaveBeenCalledTimes(steps.length);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(steps.length);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'key' });
    // At the max: no change, but still an end.
    key(thumb(), 'ArrowRight');
    expect(onValueChange).toHaveBeenCalledTimes(steps.length);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(steps.length + 1);
    // ArrowUp/ArrowDown do nothing on a horizontal slider, with no callbacks.
    key(thumb(), 'ArrowDown');
    key(thumb(), 'ArrowUp');
    expect(values()).toEqual([100]);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(steps.length + 1);
  });

  it('keys follow the step (5 and 0.5), and the large step is 10 steps unless given', () => {
    const five = renderSlider({ defaultValue: [50], step: 5 });
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([55]);
    key(thumb(), 'PageDown');
    expect(values()).toEqual([5]);
    key(thumb(), 'ArrowRight', { shiftKey: true });
    expect(values()).toEqual([55]);
    five.unmount();
    const half = renderSlider({ defaultValue: [50], step: 0.5 });
    key(thumb(), 'ArrowRight');
    expect(values()).toEqual([50.5]);
    key(thumb(), 'PageUp');
    expect(values()).toEqual([55.5]);
    half.unmount();
    renderSlider({ defaultValue: [50], largeStep: 20 });
    key(thumb(), 'PageUp');
    expect(values()).toEqual([70]);
  });

  it('range keys stop at the other thumb and at minSteps x step', () => {
    const { onValueChange, onValueChangeEnd } = renderSlider({
      defaultValue: [20, 80],
      thumbs: 2,
    });
    key(thumb(0), 'ArrowRight');
    expect(values()).toEqual([21, 80]);
    key(thumb(0), 'End');
    expect(values()).toEqual([80, 80]);
    onValueChange.mockClear();
    onValueChangeEnd.mockClear();
    key(thumb(1), 'Home');
    expect(values()).toEqual([80, 80]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueChangeEnd).toHaveBeenCalledTimes(1);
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
      // A range thumb's Home/End stop at the other thumb (Ark), not at min/max.
      [
        { defaultValue: [20, 80], thumbs: 2 },
        [
          ...ARK_KEYS,
          'End should set the value to its maximum',
          'Home should set the value to its minimum',
        ],
      ],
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
