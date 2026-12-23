// Ported from components/Slider/Slider.test.tsx: every scenario. None is dropped; two that the DS
// could not run under jsdom are now real here (Ark's machine needs layout, the primitive reads a
// mocked control box): the marker click jumps, and the WithTooltip bubble opens on a drag. The
// Ark-only `aria-labelledby=""` override (for a Zag fallback id that dangles) becomes "no
// aria-labelledby without a label". The rest pins the lab API, look parity with all 14
// components/Slider stories, the lab Field wiring, the input and value readouts, and the pattern check.

import { type ComponentProps, createRef, type ReactElement, type Ref } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ChangeSource } from '@wallarm-org/behaviors';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { Field, FieldDescription, FieldError, FieldLabel } from '../../../components/Field';
import * as ArkStories from '../../../components/Slider/Slider.stories';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { byTestId, defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import {
  Field as LabField,
  FieldDescription as LabFieldDescription,
  FieldError as LabFieldError,
  FieldLabel as LabFieldLabel,
} from '../Field';
import {
  Slider,
  SliderControl,
  type SliderControlProps,
  SliderInput,
  type SliderInputProps,
  type SliderMark,
  SliderMarks,
  type SliderMarksProps,
  type SliderProps,
  SliderThumb,
  type SliderThumbProps,
  SliderValue,
  type SliderValueChangeDetails,
  type SliderValueChangeReason,
  type SliderValueCommitDetails,
  type SliderValueCommitReason,
  type SliderValueProps,
} from './index';
import { SLIDER_RANGE_POSITION } from './SliderControl';
import { SLIDER_MARKER_POSITION } from './SliderMarks';
import { SLIDER_THUMB_POSITION } from './SliderThumb';

const MARKS = [
  { value: 0, label: 'Low' },
  { value: 50, label: 'Medium' },
  { value: 100, label: 'High' },
];

const getThumbs = () => screen.getAllByRole('slider');

const Single = (props: ComponentProps<typeof Slider>) => (
  <Slider {...props}>
    <SliderControl>
      <SliderThumb aria-label='Value' />
    </SliderControl>
  </Slider>
);

const Range = (props: ComponentProps<typeof Slider>) => (
  <Slider defaultValue={[20, 80]} {...props}>
    <SliderControl>
      <SliderThumb index={0} />
      <SliderThumb index={1} />
    </SliderControl>
  </Slider>
);

// The control laid out 100 px wide from x = 0 (min 0, max 100): a pointer at x is the value x.
// jsdom gives the thumb no size, so the contain inset is 0.
const layOut = (control: HTMLElement) => {
  const box = { left: 0, top: 0, width: 100, height: 32, right: 100, bottom: 32, x: 0, y: 0 };
  control.getBoundingClientRect = () => new DOMRect(box.x, box.y, box.width, box.height);
};

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
const pointer = (type: string, x: number, buttons = 1) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 16,
    button: 0,
    buttons,
  });
  Object.assign(event, { pointerId: 1, pointerType: 'mouse', isPrimary: true });
  return event;
};
const press = (el: Element, x: number) =>
  act(() => {
    el.dispatchEvent(pointer('pointerdown', x));
  });
const move = (x: number) =>
  act(() => {
    document.dispatchEvent(pointer('pointermove', x));
  });
const release = (x: number) =>
  act(() => {
    document.dispatchEvent(pointer('pointerup', x, 0));
  });
const values = () => getThumbs().map(el => Number(el.getAttribute('aria-valuenow')));

describe('Slider — rendering & value model', () => {
  it('renders a single thumb (role="slider") for a 1-entry value', () => {
    render(<Single defaultValue={[50]} />);
    const thumbs = getThumbs();
    expect(thumbs).toHaveLength(1);
    expect(thumbs[0]).toHaveAttribute('role', 'slider');
    expect(thumbs[0]).toHaveAttribute('aria-valuenow', '50');
  });

  it('defaults to [50], as the DS', () => {
    render(<Single />);
    expect(values()).toEqual([50]);
  });

  it('snaps a controlled and a default value to step, as Ark (S1: a float zoom reads 1.2)', () => {
    const { rerender } = render(<Single value={[1 + 0.1 + 0.1]} min={1} max={3} step={0.1} />);
    expect(getThumbs()[0]).toHaveAttribute('aria-valuenow', '1.2');
    expect(getThumbs()[0]).toHaveAttribute('aria-valuetext', '1.2');
    rerender(<Single value={[2.000000000000001]} min={1} max={3} step={0.1} />);
    expect(getThumbs()[0]).toHaveAttribute('aria-valuenow', '2');
    rerender(<Single value={[9]} min={1} max={3} step={0.1} />);
    expect(getThumbs()[0]).toHaveAttribute('aria-valuenow', '3');
  });

  it('snaps a default value to step, as Ark', () => {
    render(<Single defaultValue={[42.4]} step={5} />);
    expect(values()).toEqual([40]);
  });

  it('accepts a custom aria-label as a string on the thumb', () => {
    render(
      <Slider defaultValue={[40]}>
        <SliderControl>
          <SliderThumb aria-label='Brightness' />
        </SliderControl>
      </Slider>,
    );
    expect(getThumbs()[0]).toHaveAttribute('aria-label', 'Brightness');
  });
});

describe('Slider — states', () => {
  it('marks the root disabled (data-disabled)', () => {
    render(<Single disabled data-testid='s' />);
    expect(screen.getByTestId('s')).toHaveAttribute('data-disabled');
  });

  it('invalid sets data-invalid on the root (the thumb repaints from it)', () => {
    render(<Single invalid data-testid='s' />);
    expect(screen.getByTestId('s')).toHaveAttribute('data-invalid');
  });
});

describe('Slider — in the lab Field', () => {
  it('reads the lab Field: label, description, invalid, disabled', async () => {
    const { container } = render(
      <LabField id='sl' invalid disabled>
        <LabFieldLabel>Risk</LabFieldLabel>
        <Slider data-testid='s'>
          <SliderInput />
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
        <LabFieldDescription>Approximate.</LabFieldDescription>
        <LabFieldError>Too high.</LabFieldError>
      </LabField>,
    );
    const root = screen.getByTestId('s');
    expect(root).toHaveAttribute('data-invalid');
    expect(root).toHaveAttribute('data-disabled');
    const thumb = getThumbs()[0];
    expect(thumb).toHaveAccessibleName('Risk');
    expect(thumb).toHaveAttribute('aria-labelledby', 'field::sl::label');
    expect(thumb).not.toHaveAttribute('aria-label');
    expect(thumb).toHaveAttribute('aria-describedby', 'field::sl::helper-text');
    expect(thumb).toHaveAttribute('aria-disabled', 'true');
    // W5: the box keeps its own id and takes the Field's references and state.
    const box = screen.getByRole('textbox', { name: 'Value' });
    expect(box).not.toHaveAttribute('id', 'sl');
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(box).toHaveAttribute('data-invalid');
    expect(box).toHaveAttribute('aria-describedby', 'field::sl::helper-text');
    expect(box).toHaveAttribute('aria-errormessage', 'field::sl::error-text');
    expect(box).toBeDisabled();
    // The Field writes nothing onto the thumb (the Slider is the control part); `for` resolves.
    // After its found-control microtask, which would write onto [role=slider] otherwise.
    await act(async () => undefined);
    expect(thumb).not.toHaveAttribute('aria-invalid');
    expect(thumb).toHaveAttribute('aria-describedby', 'field::sl::helper-text');
    expect(container.querySelector('label')?.getAttribute('for')).toBe('sl');
    expect(document.querySelectorAll('[id="sl"]')).toHaveLength(1);
  });

  it('own invalid, disabled, readOnly and aria-describedby win over the Field', async () => {
    render(
      <LabField readOnly>
        <LabFieldLabel>Risk</LabFieldLabel>
        <Slider data-testid='s' invalid disabled={false} readOnly={false}>
          <SliderControl>
            <SliderThumb aria-describedby='mine' />
          </SliderControl>
        </Slider>
        <LabFieldDescription>Approximate.</LabFieldDescription>
      </LabField>,
    );
    const root = screen.getByTestId('s');
    expect(root).toHaveAttribute('data-invalid');
    expect(root).not.toHaveAttribute('data-disabled');
    expect(root).not.toHaveAttribute('data-readonly');
    // After the found-control microtask: the Field appends nothing to the thumb's own describedby.
    await act(async () => undefined);
    expect(getThumbs()[0]).toHaveAttribute('aria-describedby', 'mine');
    expect(getThumbs()[0]).not.toHaveAttribute('readonly');
  });

  it("SliderInput: an own undefined keeps the Field's value; the slider's readOnly wins (R56)", () => {
    render(
      <LabField readOnly>
        <LabFieldLabel>Risk</LabFieldLabel>
        <Slider readOnly={false}>
          <SliderInput aria-describedby={undefined} />
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
        <LabFieldDescription>Approximate.</LabFieldDescription>
      </LabField>,
    );
    const box = screen.getByRole('textbox', { name: 'Value' });
    expect(box).toHaveAttribute('aria-describedby', expect.stringMatching(/::helper-text$/));
    expect(box).not.toHaveAttribute('readonly');
    expect(box).not.toHaveAttribute('data-readonly');
  });

  it("a range slider's thumbs are not labelled by the Field label", () => {
    render(
      <LabField>
        <LabFieldLabel>Risk range</LabFieldLabel>
        <Range />
      </LabField>,
    );
    const [low, high] = getThumbs();
    expect(low).toHaveAccessibleName('Minimum');
    expect(high).toHaveAccessibleName('Maximum');
    expect(low).not.toHaveAttribute('aria-labelledby');
  });

  it('no label mounted: the thumb is "Value" and names no label id', () => {
    render(
      <LabField>
        <Slider>
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
      </LabField>,
    );
    expect(getThumbs()[0]).toHaveAccessibleName('Value');
    expect(getThumbs()[0]).not.toHaveAttribute('aria-labelledby');
  });

  it('ignores a wrapping DS Field (Ark): no inherited state, label or description', () => {
    render(
      <Field invalid disabled>
        <FieldLabel>Risk</FieldLabel>
        <Slider data-testid='s'>
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
        <FieldDescription>Approximate.</FieldDescription>
      </Field>,
    );
    const root = screen.getByTestId('s');
    expect(root).not.toHaveAttribute('data-invalid');
    expect(root).not.toHaveAttribute('data-disabled');
    const thumb = getThumbs()[0];
    expect(thumb).toHaveAttribute('aria-label', 'Value');
    expect(thumb).not.toHaveAttribute('aria-labelledby');
    expect(thumb).not.toHaveAttribute('aria-describedby');
  });
});

describe('Slider — range', () => {
  it('renders two thumbs defaulting to Minimum / Maximum labels', () => {
    render(<Range />);
    const thumbs = getThumbs();
    expect(thumbs).toHaveLength(2);
    expect(thumbs[0]).toHaveAttribute('aria-label', 'Minimum');
    expect(thumbs[1]).toHaveAttribute('aria-label', 'Maximum');
    expect(thumbs[0]).toHaveAttribute('aria-valuenow', '20');
    expect(thumbs[1]).toHaveAttribute('aria-valuenow', '80');
  });

  it('clamps range thumbs so they cannot cross', () => {
    render(<Range />);
    const [low, high] = getThumbs();
    expect(low).toHaveAttribute('aria-valuemax', '80');
    expect(high).toHaveAttribute('aria-valuemin', '20');
    fireEvent.keyDown(defined(low), { key: 'End' });
    expect(values()).toEqual([80, 80]);
  });

  it('accepts per-thumb aria-labels', () => {
    render(
      <Slider defaultValue={[10, 90]}>
        <SliderControl>
          <SliderThumb index={0} aria-label='Floor' />
          <SliderThumb index={1} aria-label='Ceiling' />
        </SliderControl>
      </Slider>,
    );
    const thumbs = getThumbs();
    expect(thumbs[0]).toHaveAttribute('aria-label', 'Floor');
    expect(thumbs[1]).toHaveAttribute('aria-label', 'Ceiling');
  });
});

describe('Slider — analytics pass-through (each thumb is the real node)', () => {
  it('forwards a distinct data-analytics-id to each range thumb', () => {
    render(
      <Slider defaultValue={[20, 80]} data-testid='s'>
        <SliderControl>
          <SliderThumb index={0} data-analytics-id='PRICE_MIN' />
          <SliderThumb index={1} data-analytics-id='PRICE_MAX' />
        </SliderControl>
      </Slider>,
    );
    const thumbs = getThumbs();
    expect(thumbs[0]).toHaveAttribute('role', 'slider');
    expect(thumbs[0]).toHaveAttribute('data-analytics-id', 'PRICE_MIN');
    expect(thumbs[1]).toHaveAttribute('data-analytics-id', 'PRICE_MAX');
    expect(screen.getByTestId('s')).not.toHaveAttribute('data-analytics-id');
  });

  it('forwards data-analytics-props byte-for-byte to the thumb', () => {
    const payload = '{"feature":"risk","unit":"score"}';
    render(
      <Slider defaultValue={[50]}>
        <SliderControl>
          <SliderThumb aria-label='Risk' data-analytics-id='RISK' data-analytics-props={payload} />
        </SliderControl>
      </Slider>,
    );
    expect(getThumbs()[0]).toHaveAttribute('data-analytics-props', payload);
  });

  it('forwards analytics + arbitrary data-* to the real SliderInput <input>', () => {
    const payload = '{"feature":"risk","unit":"score"}';
    render(
      <Slider defaultValue={[50]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Risk' />
        </SliderControl>
        <SliderInput data-analytics-id='RISK_ENTRY' data-analytics-props={payload} />
      </Slider>,
    );
    const box = screen.getByTestId('s--input');
    expect(box).toHaveAttribute('data-analytics-id', 'RISK_ENTRY');
    expect(box).toHaveAttribute('data-analytics-props', payload);
  });

  it('resolves a thumb click to its analytics-id via closest()', () => {
    const captured = captureAnalyticsClicks();
    render(
      <Slider defaultValue={[50]}>
        <SliderControl>
          <SliderThumb aria-label='Risk' data-analytics-id='RISK_THRESHOLD' />
        </SliderControl>
      </Slider>,
    );
    fireEvent.click(defined(getThumbs()[0]));
    expect(captured).toHaveBeenCalledWith('RISK_THRESHOLD');
  });
});

describe('Slider — data-testid cascade', () => {
  it('derives the single thumb id as `{base}--thumb`', () => {
    render(<Single data-testid='risk' />);
    expect(getThumbs()[0]).toHaveAttribute('data-testid', 'risk--thumb');
  });

  it('derives indexed thumb ids for a range (`{base}--thumb-0/1`)', () => {
    render(<Range data-testid='price' />);
    const thumbs = getThumbs();
    expect(thumbs[0]).toHaveAttribute('data-testid', 'price--thumb-0');
    expect(thumbs[1]).toHaveAttribute('data-testid', 'price--thumb-1');
  });

  it('keeps the thumb id with a tooltip around it', () => {
    render(
      <Slider data-testid='risk'>
        <SliderControl>
          <SliderThumb tooltip />
        </SliderControl>
      </Slider>,
    );
    expect(getThumbs()[0]).toHaveAttribute('data-testid', 'risk--thumb');
  });

  it('stays clean (no derived ids) when no data-testid is passed', () => {
    render(<Single />);
    expect(getThumbs()[0]).not.toHaveAttribute('data-testid');
  });
});

describe('Slider — marks / ordinal scale', () => {
  it('renders a tick + label per mark', () => {
    render(
      <Slider defaultValue={[50]} min={0} max={100} step={50} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Volume' />
          <SliderMarks marks={MARKS} />
        </SliderControl>
      </Slider>,
    );
    const markers = screen.getByTestId('s--marker-group').children;
    expect(markers).toHaveLength(3);
    expect(markers[1]).toHaveTextContent('Medium');
  });

  it('announces the mark label as aria-valuetext instead of the number', () => {
    render(
      <Slider defaultValue={[50]} min={0} max={100} step={50}>
        <SliderControl>
          <SliderThumb aria-label='Risk level' />
          <SliderMarks marks={MARKS} />
        </SliderControl>
      </Slider>,
    );
    expect(getThumbs()[0]).toHaveAttribute('aria-valuetext', 'Medium');
  });

  it('a press on a tick is a track press, and its click lands the thumb on the tick (Ark)', () => {
    // The DS could only assert the ticks render (Ark needs layout); the lab runs it.
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    render(
      <Slider
        defaultValue={[50]}
        min={0}
        max={100}
        step={50}
        data-testid='s'
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      >
        <SliderControl>
          <SliderThumb aria-label='Risk level' />
          <SliderMarks marks={MARKS} />
        </SliderControl>
      </Slider>,
    );
    layOut(screen.getByTestId('s--control'));
    const high = screen.getByText('High');
    expect(high).toHaveAttribute('data-slot', 'slider-marker');
    press(high, 96);
    release(96);
    fireEvent.click(high);
    expect(values()).toEqual([100]);
    expect(getThumbs()[0]).toHaveAttribute('aria-valuetext', 'High');
    expect(onValueChange.mock.calls.map(call => call[0])).toEqual([[100]]);
    expect(onValueCommit.mock.calls.map(call => call[0])).toEqual([[100], [100]]);
  });
});

describe('Slider — tick press that drags', () => {
  it('a tick press that drags past 3px and is released on the tick ends on the tick (Ark: 27, 26, then 25)', () => {
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    const onClick = rs.fn();
    document.addEventListener('click', onClick);
    render(
      <Slider
        defaultValue={[40]}
        data-testid='s'
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      >
        <SliderControl>
          <SliderThumb aria-label='Volume' />
          <SliderMarks marks={[{ value: 25, label: '25' }]} />
        </SliderControl>
      </Slider>,
    );
    layOut(screen.getByTestId('s--control'));
    const tick = screen.getByText('25');
    press(tick, 25);
    move(31);
    move(26);
    release(26);
    // The browser's click for a press and release on the same tick.
    fireEvent.click(tick);
    expect(values()).toEqual([25]);
    expect(onValueCommit.mock.calls.map(call => call[0])).toEqual([[26], [25]]);
    // The click that lands the tick is a track press too (R203), as the press before it.
    expect(onValueChange.mock.lastCall).toEqual([
      [25],
      expect.objectContaining({ reason: 'track-press' }),
    ]);
    expect(onValueCommit.mock.lastCall?.[1]).toMatchObject({ reason: 'track-press' });
    // The click is not swallowed: document listeners see it too (metrics contract).
    expect(onClick).toHaveBeenCalledTimes(1);
    document.removeEventListener('click', onClick);
  });
});

describe('Slider — thumb tooltip', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.runAllTimers();
    rs.useRealTimers();
  });

  it('opens only while dragging, showing the live value; hover and focus never open it', () => {
    render(
      <Slider defaultValue={[50]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Value' tooltip />
        </SliderControl>
      </Slider>,
    );
    layOut(screen.getByTestId('s--control'));
    const thumb = defined(getThumbs()[0]);
    expect(thumb).toHaveAttribute('role', 'slider');
    expect(thumb).toHaveAttribute('data-state', 'closed');
    fireEvent.pointerMove(thumb);
    act(() => thumb.focus());
    act(() => rs.advanceTimersByTime(1200));
    expect(screen.queryByRole('tooltip')).toBeNull();
    press(screen.getByTestId('s--control'), 85);
    expect(screen.getByRole('tooltip')).toHaveTextContent('85');
    move(67);
    expect(screen.getByRole('tooltip')).toHaveTextContent('67');
    release(67);
    expect(thumb).toHaveAttribute('data-state', 'closed');
  });
});

describe('Slider — inline SliderInput', () => {
  it('gives the two range inputs distinct, non-empty ids', () => {
    render(
      <Slider defaultValue={[20, 80]} data-testid='s'>
        <SliderInput index={0} />
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
        <SliderInput index={1} />
      </Slider>,
    );
    const ids = [screen.getByTestId('s--input-0').id, screen.getByTestId('s--input-1').id];
    expect(ids[0]).toBeTruthy();
    expect(ids[1]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
  });

  it('reflects the current thumb value in the box', () => {
    render(
      <Slider defaultValue={[42]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
        <SliderInput />
      </Slider>,
    );
    expect(screen.getByTestId('s--input')).toHaveValue('42');
  });

  it('disables the box with the slider', () => {
    render(
      <Slider defaultValue={[50]} disabled data-testid='s'>
        <SliderControl>
          <SliderThumb />
        </SliderControl>
        <SliderInput />
      </Slider>,
    );
    expect(screen.getByTestId('s--input')).toBeDisabled();
  });

  it('keeps the raw draft while editing — an emptied box is not snapped back', () => {
    render(
      <Slider defaultValue={[42]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
        <SliderInput />
      </Slider>,
    );
    const box = screen.getByTestId('s--input');
    fireEvent.change(box, { target: { value: '' } });
    expect(box).toHaveValue('');
    fireEvent.change(box, { target: { value: '-' } });
    expect(box).toHaveValue('-');
  });

  it('buffers until blur, then re-syncs a non-committable draft to the slider value', () => {
    render(
      <Slider defaultValue={[42]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
        <SliderInput />
      </Slider>,
    );
    const box = screen.getByTestId('s--input');
    fireEvent.change(box, { target: { value: '-' } });
    fireEvent.blur(box);
    expect(box).toHaveValue('42');
  });

  it('commits on Enter or blur, clamped to the other thumb and snapped: a change, then an end (Ark setThumbValue)', () => {
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    render(
      <Slider
        defaultValue={[20, 80]}
        step={5}
        data-testid='s'
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      >
        <SliderInput index={0} />
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
        <SliderInput index={1} />
      </Slider>,
    );
    const low = screen.getByTestId('s--input-0');
    fireEvent.change(low, { target: { value: '33' } });
    fireEvent.keyDown(low, { key: 'Enter' });
    expect(values()).toEqual([35, 80]);
    expect(low).toHaveValue('35');
    fireEvent.change(low, { target: { value: '95' } });
    fireEvent.blur(low);
    expect(values()).toEqual([80, 80]);
    expect(onValueChange.mock.calls.map(call => call[0])).toEqual([
      [35, 80],
      [80, 80],
    ]);
    expect(onValueCommit.mock.calls.map(call => call[0])).toEqual([
      [35, 80],
      [80, 80],
    ]);
    // A commit, by Enter or blur, is the user's: input-commit, not imperative (R203).
    for (const call of [...onValueChange.mock.calls, ...onValueCommit.mock.calls]) {
      expect(call[1]).toMatchObject({ reason: 'input-commit' });
    }
  });

  it('is read-only (and drops edits) when the slider is readOnly', () => {
    render(
      <Slider defaultValue={[50]} readOnly data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
        <SliderInput />
      </Slider>,
    );
    const box = screen.getByTestId('s--input');
    expect(box).toHaveAttribute('readonly');
    fireEvent.change(box, { target: { value: '9' } });
    expect(box).toHaveValue('50');
  });
});

describe('Slider — SliderValue readout', () => {
  it('shows a single value', () => {
    render(
      <Slider defaultValue={[42]}>
        <SliderControl>
          <SliderThumb aria-label='V' />
        </SliderControl>
        <SliderValue />
      </Slider>,
    );
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('shows both ends of a range joined by an en-dash', () => {
    render(
      <Slider defaultValue={[20, 80]}>
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
        <SliderValue />
      </Slider>,
    );
    expect(screen.getByText('20 – 80')).toBeInTheDocument();
  });

  it('shows the ordinal mark label for the current value', () => {
    render(
      <Slider defaultValue={[50]} min={0} max={100} step={50} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Risk' />
          <SliderMarks marks={MARKS} />
        </SliderControl>
        <SliderValue />
      </Slider>,
    );
    expect(screen.getByTestId('s--value')).toHaveTextContent('Medium');
  });

  it('follows a drag', () => {
    render(
      <Slider defaultValue={[60]} data-testid='s'>
        <SliderControl>
          <SliderThumb aria-label='Volume' />
        </SliderControl>
        <SliderValue />
      </Slider>,
    );
    layOut(screen.getByTestId('s--control'));
    press(screen.getByTestId('s--control'), 30);
    release(30);
    expect(screen.getByTestId('s--value')).toHaveTextContent('30');
  });
});

describe('Slider — accessible naming (no dangling aria-labelledby)', () => {
  it('names a bare single thumb (no Field, no explicit label) with no aria-labelledby', () => {
    render(
      <Slider defaultValue={[50]}>
        <SliderControl>
          <SliderThumb />
        </SliderControl>
      </Slider>,
    );
    const thumb = getThumbs()[0];
    expect(thumb).toHaveAttribute('aria-label', 'Value');
    expect(thumb).not.toHaveAttribute('aria-labelledby');
  });

  it('keeps range Minimum/Maximum names with no aria-labelledby', () => {
    render(<Range />);
    const thumbs = getThumbs();
    expect(thumbs[0]).toHaveAttribute('aria-label', 'Minimum');
    expect(thumbs[1]).toHaveAttribute('aria-label', 'Maximum');
    for (const thumb of thumbs) expect(thumb).not.toHaveAttribute('aria-labelledby');
  });

  it('forwards a consumer aria-describedby to the thumb (not clobbered by Field wiring)', () => {
    render(
      <Slider defaultValue={[50]}>
        <SliderControl>
          <SliderThumb aria-label='V' aria-describedby='ext-hint' />
        </SliderControl>
      </Slider>,
    );
    expect(getThumbs()[0]).toHaveAttribute('aria-describedby', 'ext-hint');
  });
});

describe('Slider — dev thumb-count guard', () => {
  it('warns when the rendered thumb count does not match the value length', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Slider defaultValue={[20, 80]}>
        <SliderControl>
          <SliderThumb index={0} />
        </SliderControl>
      </Slider>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Rendered 1 <SliderThumb>'));
    warn.mockRestore();
  });

  it('stays silent when thumb count matches', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Range />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('Slider — ref forwarding (compound parts)', () => {
  it('forwards a ref to each part’s real DOM node, the thumb included', () => {
    const root = createRef<HTMLDivElement>();
    const control = createRef<HTMLDivElement>();
    const thumb = createRef<HTMLDivElement>();
    const marks = createRef<HTMLDivElement>();
    const value = createRef<HTMLSpanElement>();
    const input = createRef<HTMLInputElement>();
    render(
      <Slider ref={root} defaultValue={[50]} min={0} max={100} step={50}>
        <SliderControl ref={control}>
          <SliderThumb ref={thumb} aria-label='V' />
          <SliderMarks ref={marks} marks={MARKS} />
        </SliderControl>
        <SliderValue ref={value} />
        <SliderInput ref={input} />
      </Slider>,
    );
    expect(root.current).toHaveAttribute('data-slot', 'slider');
    expect(control.current).toHaveAttribute('data-slot', 'slider-control');
    expect(thumb.current).toHaveAttribute('role', 'slider');
    expect(marks.current).toHaveAttribute('data-slot', 'slider-marker-group');
    expect(value.current).toHaveAttribute('data-slot', 'slider-value');
    expect(input.current?.tagName).toBe('INPUT');
  });
});

describe('Slider — lab API', () => {
  it('pins the public props, with no third-party type', () => {
    type Pins = [
      Equals<SliderProps['value'], number[] | undefined>,
      Equals<SliderProps['defaultValue'], number[] | undefined>,
      Equals<
        SliderProps['onValueChange'],
        ((value: number[], details: SliderValueChangeDetails) => void) | undefined
      >,
      Equals<
        SliderProps['onValueCommit'],
        ((value: number[], details: SliderValueCommitDetails) => void) | undefined
      >,
      // A form reset reports `reset` (DS); it ends no gesture, so it commits nothing.
      Equals<
        SliderValueChangeReason,
        'drag' | 'track-press' | 'step-key' | 'input-commit' | 'reset'
      >,
      Equals<SliderValueChangeDetails['reason'], SliderValueChangeReason>,
      Equals<SliderValueCommitReason, Exclude<SliderValueChangeReason, 'reset'>>,
      Equals<
        SliderValueCommitDetails,
        { reason: SliderValueCommitReason; event?: Event; source: ChangeSource; thumb: number }
      >,
      Equals<'cancel' extends keyof SliderValueCommitDetails ? true : false, false>,
      Equals<
        SliderProps['getAriaValueText'],
        ((value: number, index: number) => string) | undefined
      >,
      Equals<SliderProps['min'], number | undefined>,
      Equals<SliderProps['max'], number | undefined>,
      Equals<SliderProps['step'], number | undefined>,
      Equals<SliderProps['minStepsBetweenThumbs'], number | undefined>,
      Equals<SliderProps['invalid'], boolean | undefined>,
      Equals<Extract<keyof SliderProps, 'error' | 'onValueChangeEnd' | 'required'>, never>,
      Equals<SliderProps['readOnly'], boolean | undefined>,
      Equals<SliderProps['data-testid'], string | undefined>,
      Equals<'thumbCollisionBehavior' extends keyof SliderProps ? true : false, false>,
      Equals<SliderThumbProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<SliderThumbProps['tooltip'], boolean | undefined>,
      Equals<SliderThumbProps['index'], number | undefined>,
      Equals<SliderControlProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<SliderMarksProps['marks'], SliderMark[]>,
      Equals<SliderValueProps['index'], number | undefined>,
      Equals<SliderInputProps['ref'], Ref<HTMLInputElement> | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('slider-api: onValueChangeEnd, error and the unkeyed details names are gone', () => {
    // onValueChangeEnd → onValueCommit, error → invalid.
    const goneProps: [HasKey<SliderProps, 'onValueChangeEnd'>, HasKey<SliderProps, 'error'>] = [
      false,
      false,
    ];
    expect(goneProps).toEqual([false, false]);
    // SliderChangeDetails → SliderValueChangeDetails, SliderEndDetails → SliderValueCommitDetails:
    // the index names every export, and neither.
    const index = readFileSync(join(__dirname, 'index.ts'), 'utf8');
    expect(index).not.toMatch(/\bSliderChangeDetails\b/);
    expect(index).not.toMatch(/\bSliderEndDetails\b/);
  });

  it('onValueCommit gets fresh notification details: reason and event, no cancel()', () => {
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    render(<Single data-testid='s' onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    fireEvent.keyDown(defined(getThumbs()[0]), { key: 'ArrowRight' });
    const details = onValueCommit.mock.calls[0]?.[1];
    expect(Object.keys(details).sort()).toEqual(['event', 'reason', 'source', 'thumb']);
    expect(details.reason).toBe('step-key');
    expect(details.thumb).toBe(0);
    expect(details).not.toBe(onValueChange.mock.calls[0]?.[1]);
  });

  it('onValueChange(value, details) can veto with details.cancel(); the end reports the kept value', () => {
    const cancel = (_value: number[], details: SliderValueChangeDetails) => details.cancel();
    const onValueCommit = rs.fn();
    render(<Single data-testid='s' onValueChange={cancel} onValueCommit={onValueCommit} />);
    layOut(screen.getByTestId('s--control'));
    press(screen.getByTestId('s--control'), 80);
    release(80);
    expect(values()).toEqual([50]);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([50]);
    expect(onValueCommit.mock.calls[0]?.[1]).toMatchObject({ reason: 'track-press' });
  });

  it('submits each thumb under `name` (`name[]` for a range), as Ark', () => {
    const { container } = render(<Range name='price' />);
    const inputs = [...container.querySelectorAll('input')];
    expect(inputs.map(input => [input.name, input.value])).toEqual([
      ['price[]', '20'],
      ['price[]', '80'],
    ]);
  });

  it('a form reset goes back to the first value inside the event, and a disabled fieldset disables it, as DS', async () => {
    const onValueChange = rs.fn();
    for (const props of [{ defaultValue: [40] }, { value: [40] }]) {
      onValueChange.mockClear();
      const { unmount } = render(
        <form data-testid='form'>
          <fieldset data-testid='fieldset'>
            <Single {...props} onValueChange={onValueChange} />
          </fieldset>
        </form>,
      );
      const [thumb] = getThumbs();
      fireEvent.keyDown(defined(thumb), { key: 'ArrowRight' });
      act(() => {
        byTestId('form', HTMLFormElement).reset();
        // The controlled one never moved, so it has nothing to report.
        expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(
          'value' in props ? [[41]] : [[41], [40]],
        );
      });
      expect(values()).toEqual([40]);
      await act(async () => {
        byTestId('fieldset', HTMLFieldSetElement).disabled = true;
      });
      expect(thumb).toHaveAttribute('aria-disabled', 'true');
      expect(thumb).not.toHaveAttribute('tabindex');
      unmount();
    }
  });

  it('passes checkPattern slider (minus the keys Ark leaves out)', async () => {
    // Ark ignores ArrowUp/ArrowDown on a horizontal slider.
    const ARK_KEYS = ['ArrowUp should raise', 'ArrowDown should lower'];
    const cases: [ReactElement, readonly string[]][] = [
      [<Single key='single' data-testid='s' />, ARK_KEYS],
      [<Range key='range' data-testid='s' />, ARK_KEYS],
    ];
    for (const [tree, exempt] of cases) {
      const { unmount } = render(tree);
      await checkPattern(screen.getByTestId('s'), 'slider', { act, exempt });
      unmount();
    }
  });
});

// Every components/Slider story, rebuilt with the lab parts (the stories render them side by side).
const TICKS = [
  { value: 0, label: '0' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
  { value: 75, label: '75' },
  { value: 100, label: '100' },
];
const labStories: Record<string, ReactElement> = {
  Basic: <Single />,
  Range: <Range />,
  Ticks: (
    <Slider step={25} defaultValue={[50]}>
      <SliderControl>
        <SliderThumb aria-label='Volume' />
        <SliderMarks marks={TICKS} />
      </SliderControl>
    </Slider>
  ),
  TicksWithoutSnapping: (
    <Slider step={1} defaultValue={[40]}>
      <SliderControl>
        <SliderThumb aria-label='Volume' />
        <SliderMarks marks={TICKS} />
      </SliderControl>
    </Slider>
  ),
  Labeled: (
    <Slider min={0} max={100} step={50} defaultValue={[50]}>
      <SliderControl>
        <SliderThumb aria-label='Risk level' />
        <SliderMarks marks={MARKS} />
      </SliderControl>
    </Slider>
  ),
  WithTooltip: (
    <Slider>
      <SliderControl>
        <SliderThumb aria-label='Value' tooltip />
      </SliderControl>
    </Slider>
  ),
  WithInput: (
    <Slider data-testid='slider-with-input'>
      <SliderControl>
        <SliderThumb aria-label='Value' />
      </SliderControl>
      <SliderInput />
    </Slider>
  ),
  RangeWithInput: (
    <Slider defaultValue={[20, 80]} data-testid='slider-range-with-input'>
      <SliderInput index={0} />
      <SliderControl>
        <SliderThumb index={0} />
        <SliderThumb index={1} />
      </SliderControl>
      <SliderInput index={1} />
    </Slider>
  ),
  Disabled: <Single disabled />,
  InField: (
    <Field>
      <FieldLabel>Risk threshold</FieldLabel>
      <Slider>
        <SliderControl>
          <SliderThumb />
        </SliderControl>
      </Slider>
      <FieldDescription>Approximate — fine-tune the exact value later.</FieldDescription>
    </Field>
  ),
  FieldWithError: (
    <Field invalid>
      <FieldLabel>Risk threshold</FieldLabel>
      <Slider invalid>
        <SliderControl>
          <SliderThumb />
        </SliderControl>
      </Slider>
      <FieldError>Enter a value between 0 and 100.</FieldError>
    </Field>
  ),
  FieldWithValue: (
    <Field>
      <div className='flex w-full items-center justify-between'>
        <FieldLabel>Risk threshold</FieldLabel>
        <span className='text-sm font-medium text-text-primary tabular-nums'>40</span>
      </div>
      <Slider value={[40]}>
        <SliderControl>
          <SliderThumb />
        </SliderControl>
      </Slider>
    </Field>
  ),
  RangeFieldWithValue: (
    <Field>
      <div className='flex w-full items-center justify-between'>
        <FieldLabel>Risk range</FieldLabel>
        <span className='text-sm font-medium text-text-primary tabular-nums'>20, 80</span>
      </div>
      <Slider value={[20, 80]}>
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
      </Slider>
    </Field>
  ),
  WithValueReadout: (
    <Slider defaultValue={[60]}>
      <SliderControl>
        <SliderThumb aria-label='Volume' />
      </SliderControl>
      <SliderValue className='w-32 shrink-0 text-right font-medium' />
    </Slider>
  ),
};

describe('Look parity with components/Slider', () => {
  it('covers all 14 DS stories', () => {
    expect(Object.keys(labStories).sort()).toEqual(
      Object.keys(ArkStories)
        .filter(name => name !== 'default')
        .sort(),
    );
  });

  for (const [name, lab] of Object.entries(labStories)) {
    it(`${name} looks the same`, async () => {
      const ArkStory = storyComponent(ArkStories, name);
      expect(
        await lookParity(lab, <ArkStory />, {
          // The lab's hidden form inputs; Ark's carry no slot and are `hidden`.
          ignoreSlots: ['slider-hidden-input'],
          // What Ark sets as inline style (position from its CSS variables), the lab as classes.
          labOnlyClasses: {
            'slider-thumb': SLIDER_THUMB_POSITION,
            'slider-range': SLIDER_RANGE_POSITION,
            'slider-marker': SLIDER_MARKER_POSITION,
          },
        }),
      ).toBe('');
    });
  }
});
