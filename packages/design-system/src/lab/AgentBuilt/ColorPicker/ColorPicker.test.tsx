import { useState } from 'react';

import { describe, expect, it, rstest } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  drag,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  ColorPicker,
  ColorPickerAlphaSlider,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerHexInput,
  ColorPickerHueSlider,
  type ColorPickerProps,
  ColorPickerSwatch,
  colorPicker,
  parseHex,
  toHex,
} from './index';

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'the root');

const Picker = (props: ColorPickerProps) => (
  <ColorPicker aria-label='Color' data-testid='picker' {...props}>
    <ColorPickerArea>
      <ColorPickerAreaThumb aria-label='Saturation and brightness' />
    </ColorPickerArea>
    <ColorPickerHueSlider aria-label='Hue' />
    <ColorPickerAlphaSlider aria-label='Alpha' />
    <ColorPickerHexInput aria-label='Hex' />
  </ColorPicker>
);

const valueChange = () => rstest.fn<NonNullable<ColorPickerProps['onValueChange']>>();
const lastCall = (fn: ReturnType<typeof valueChange>) => fn.mock.calls.at(-1);
const thumb = () => screen.getByTestId('picker--area-thumb');
const hexInput = () => screen.getByTestId<HTMLInputElement>('picker--hex-input');

async function press(el: HTMLElement, ...names: string[]) {
  await act(async () => {
    el.focus();
    await keys(document, names);
  });
}

describe('color math', () => {
  it('round-trips hex through HSV', () => {
    for (const hex of ['#000000', '#ffffff', '#3366cc', '#ff000080', '#12345678']) {
      const color = parseHex(hex);
      expect(color && toHex(color)).toBe(hex);
    }
    expect(parseHex('F00')).toMatchObject({ h: 0, s: 100, v: 100, a: 1 });
    expect(parseHex('nope')).toBeNull();
  });
});

describe('ColorPicker', () => {
  it('passes checkComponent', async () => {
    const report = await checkComponent(
      extra =>
        root(
          render(
            <ColorPicker aria-label='Color' defaultValue='#3366cc' {...extra}>
              <ColorPickerArea>
                <ColorPickerAreaThumb aria-label='Saturation and brightness' />
              </ColorPickerArea>
              <ColorPickerHueSlider aria-label='Hue' />
              <ColorPickerAlphaSlider aria-label='Alpha' />
              <ColorPickerHexInput aria-label='Hex' />
            </ColorPicker>,
          ),
        ),
      {
        name: 'ColorPicker',
        act,
        parts: {
          ColorPickerArea: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerArea {...part}>
                    <ColorPickerAreaThumb aria-label='Saturation and brightness' />
                  </ColorPickerArea>
                </ColorPicker>,
              ),
            ),
          ColorPickerSwatch: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerSwatch {...part} />
                </ColorPicker>,
              ),
            ),
          ColorPickerAreaThumb: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerArea>
                    <ColorPickerAreaThumb aria-label='Saturation and brightness' {...part} />
                  </ColorPickerArea>
                </ColorPicker>,
              ),
            ),
          ColorPickerHueSlider: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerHueSlider aria-label='Hue' {...part} />
                </ColorPicker>,
              ),
            ),
          ColorPickerAlphaSlider: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerAlphaSlider aria-label='Alpha' {...part} />
                </ColorPicker>,
              ),
            ),
          ColorPickerHexInput: (extra, part) =>
            root(
              render(
                <ColorPicker aria-label='Color' {...extra}>
                  <ColorPickerHexInput aria-label='Hex' {...part} />
                </ColorPicker>,
              ),
            ),
        },
        // LTR only, like the DS slider: no horizontal keys for `direction`.
        primitive: fixture(
          colorPicker,
          { defaultValue: '#3366cc' },
          '<root aria-label="Color"><area><area-thumb aria-label="Saturation and brightness"></area-thumb></area><hex-input aria-label="Hex"></hex-input></root>',
        ),
      },
    );
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    expect(report.ok).toBe(true);
  });

  it('the area thumb is a slider a keyboard reaches', async () => {
    render(<Picker defaultValue='#3366cc' />);
    await act(settle);
    const el = thumb();
    expect(el.tabIndex).toBe(0);
    expect(el.getAttribute('aria-valuetext')).toBe('Saturation 75%, brightness 80%');
    // Up and Down move brightness, which aria-valuenow (saturation) doesn't follow.
    await checkPattern(el, 'slider', { act, exempt: ['ArrowUp should', 'ArrowDown should'] });
  });

  it('arrows move saturation and brightness, Shift by ten, Home and End to the edges', async () => {
    const onValueChange = valueChange();
    render(<Picker defaultValue='#3366cc' onValueChange={onValueChange} />);
    await act(settle);

    await press(thumb(), 'ArrowRight');
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 76%, brightness 80%');
    expect(lastCall(onValueChange)?.[1]).toMatchObject({ reason: 'step-key', source: 'keyboard' });

    await press(thumb(), 'ArrowDown', 'Shift+ArrowLeft');
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 66%, brightness 79%');

    await press(thumb(), 'PageUp', 'End');
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 100%, brightness 89%');
    await press(thumb(), 'Home');
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 0%, brightness 89%');
    expect(lastCall(onValueChange)?.[0]).toBe('#e3e3e3');
  });

  it('keeps the hue through gray, which a hex value alone loses', async () => {
    render(<Picker defaultValue='#3366cc' />);
    await act(settle);
    await press(thumb(), 'Home');
    expect(hexInput().value).toBe('#cccccc');
    expect(screen.getByTestId('picker--hue-slider-thumb').getAttribute('aria-valuenow')).toBe(
      '220',
    );
    await press(thumb(), 'End');
    expect(hexInput().value).toBe('#0044cc');
  });

  it('the hue and alpha sliders change the color', async () => {
    const onValueChange = valueChange();
    render(<Picker defaultValue='#ff0000' onValueChange={onValueChange} />);
    await act(settle);
    const hue = screen.getByTestId('picker--hue-slider-thumb');
    await press(
      hue,
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
      'PageUp',
    );
    expect(hue.getAttribute('aria-valuenow')).toBe('120');
    expect(lastCall(onValueChange)).toMatchObject([
      '#00ff00',
      { reason: 'step-key', source: 'keyboard' },
    ]);

    const alpha = screen.getByTestId('picker--alpha-slider-thumb');
    await press(alpha, 'Home');
    expect(lastCall(onValueChange)?.[0]).toBe('#00ff0000');
    await press(alpha, 'PageUp', 'PageUp', 'PageUp', 'PageUp', 'PageUp');
    expect(hexInput().value).toBe('#00ff0080');
  });

  it('pressing and dragging the area picks saturation and brightness', async () => {
    const onValueChange = valueChange();
    render(<Picker defaultValue='#ff0000' onValueChange={onValueChange} />);
    await act(settle);
    const area = screen.getByTestId('picker--area');
    area.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 100 });
    // The kit presses at the middle of the box: (100, 50), then drags right by 50 and down by 25.
    await act(() => drag(area, { by: { x: 50, y: 25 } }));
    expect(onValueChange.mock.calls[0]).toMatchObject(['#804040', { reason: 'track-press' }]);
    expect(lastCall(onValueChange)).toMatchObject(['#401010', { reason: 'drag' }]);
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 75%, brightness 25%');
    expect(document.activeElement).toBe(thumb());
  });

  it('the hex field applies on Enter and on leaving, and keeps the color for text it cannot read', async () => {
    const onValueChange = valueChange();
    render(<Picker defaultValue='#3366cc80' onValueChange={onValueChange} />);
    await act(settle);
    const input = hexInput();
    act(() => input.focus());
    fireEvent.input(input, { target: { value: 'f00' } });
    expect(input.value).toBe('f00');
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    // Three digits carry no alpha, so the color keeps its own.
    expect(lastCall(onValueChange)).toMatchObject(['#ff000080', { reason: 'input-commit' }]);
    expect(input.value).toBe('#ff000080');

    fireEvent.input(input, { target: { value: 'not a color' } });
    fireEvent.blur(input);
    expect(input.value).toBe('#ff000080');
    expect(onValueChange).toHaveBeenCalledTimes(1);

    fireEvent.input(input, { target: { value: '#00ff00ff' } });
    fireEvent.blur(input);
    expect(lastCall(onValueChange)?.[0]).toBe('#00ff00');

    fireEvent.input(input, { target: { value: '123' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('#00ff00');
  });

  it('a controlled value follows its parent, and a cancel keeps it', async () => {
    function Controlled() {
      const [value, setValue] = useState('#3366cc');
      return (
        <Picker
          value={value}
          onValueChange={(next, details) =>
            next === '#000000' ? details.cancel() : setValue(next)
          }
        />
      );
    }
    render(<Controlled />);
    await act(settle);
    await press(thumb(), 'ArrowRight');
    expect(hexInput().value).toBe('#3165cc');
    const input = hexInput();
    act(() => input.focus());
    fireEvent.input(input, { target: { value: '#000' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(hexInput().value).toBe('#3165cc');
    expect(thumb().getAttribute('aria-valuetext')).toBe('Saturation 76%, brightness 80%');
  });

  it('disabled takes the controls out of the tab order and ignores keys', async () => {
    const onValueChange = valueChange();
    render(<Picker defaultValue='#3366cc' disabled onValueChange={onValueChange} />);
    await act(settle);
    expect(thumb().tabIndex).toBe(-1);
    expect(thumb().getAttribute('aria-disabled')).toBe('true');
    expect(hexInput().disabled).toBe(true);
    await press(thumb(), 'ArrowRight');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('an agent finds the picker by name and sets its color', async () => {
    const agent = createAgent();
    const onValueChange = valueChange();
    render(<Picker defaultValue='#3366cc' onValueChange={onValueChange} />);
    await act(settle);
    const entries = agent
      .snapshot()
      .filter(
        entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
      );
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map(entry => entry.label)).toEqual(['Color']);

    const result = await act(() =>
      agent.act({ steps: [{ ref: 'Color', action: 'setValue', args: ['#00ff00'] }] }),
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(lastCall(onValueChange)).toMatchObject(['#00ff00', { source: 'agent' }]);
    expect(hexInput().value).toBe('#00ff00');
  });
});
