import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkServer,
  fixture,
  formatReport,
  keys,
  mount,
} from '@wallarm-org/behaviors/testing';
import { Knob, KnobIndicator, KnobTick, KnobValue } from './index';
import { type KnobOptions, type KnobState, knob } from './knobPrimitive';

const TICKS = ['0', '25', '50', '75', '100'];
const root = (element: { container: Element }) => element.container.firstElementChild as Element;
const markup =
  '<root aria-label="Volume"><tick value="0"></tick><indicator></indicator><value></value></root>';

it('Knob passes checkComponent', async () => {
  const report = await checkComponent(
    extra =>
      root(
        render(
          <Knob aria-label='Volume' defaultValue={50} {...extra}>
            {TICKS.map(tick => (
              <KnobTick key={tick} value={tick} />
            ))}
            <KnobIndicator />
            <KnobValue />
          </Knob>,
        ),
      ),
    {
      name: 'Knob',
      pattern: 'slider',
      act,
      parts: {
        KnobTick: (extra, part) =>
          root(
            render(
              <Knob aria-label='Volume' {...extra}>
                <KnobTick value='0' {...part} />
              </Knob>,
            ),
          ),
        KnobIndicator: (extra, part) =>
          root(
            render(
              <Knob aria-label='Volume' {...extra}>
                <KnobIndicator {...part} />
              </Knob>,
            ),
          ),
        KnobValue: (extra, part) =>
          root(
            render(
              <Knob aria-label='Volume' {...extra}>
                <KnobValue {...part} />
              </Knob>,
            ),
          ),
      },
      primitive: fixture(knob, { defaultValue: 50 }, markup, [
        'ArrowRight',
        'ArrowLeft',
        'Home',
        'End',
      ]),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('steps by arrows, pages and ends, clamped to min and max', async () => {
  const onValueChange = rstest.fn();
  render(
    <Knob
      aria-label='Gain'
      min={-10}
      max={10}
      step={2}
      largeStep={6}
      defaultValue={0}
      onValueChange={onValueChange}
    >
      <KnobValue />
    </Knob>,
  );
  const dial = screen.getByRole('slider', { name: 'Gain' });
  dial.focus();
  const press = async (key: string, value: number) => {
    await act(() => keys(document, [key]));
    expect(dial.getAttribute('aria-valuenow')).toBe(String(value));
  };
  await press('ArrowUp', 2);
  await press('ArrowRight', 4);
  await press('ArrowDown', 2);
  await press('ArrowLeft', 0);
  await press('PageUp', 6);
  await press('PageUp', 10);
  await press('ArrowUp', 10);
  await press('PageDown', 4);
  await press('Home', -10);
  await press('ArrowDown', -10);
  await press('End', 10);
  expect(onValueChange).toHaveBeenLastCalledWith(
    10,
    expect.objectContaining({ reason: 'step-key', source: 'keyboard' }),
  );
  expect(screen.getByText('10')).toBeTruthy();
});

it('writes value text, ticks on up to the value, and the angle', () => {
  render(
    <Knob aria-label='Volume' value={50} getValueText={value => `${value}%`} data-testid='volume'>
      {TICKS.map(tick => (
        <KnobTick key={tick} value={tick} />
      ))}
      <KnobValue />
    </Knob>,
  );
  const dial = screen.getByTestId('volume');
  expect(dial.getAttribute('aria-valuetext')).toBe('50%');
  expect(dial.getAttribute('aria-valuemin')).toBe('0');
  expect(dial.getAttribute('aria-valuemax')).toBe('100');
  expect(dial.style.getPropertyValue('--knob-angle')).toBe('0deg');
  expect(
    TICKS.map(tick => screen.getByTestId(`volume--tick-${tick}`).getAttribute('data-state')),
  ).toEqual(['on', 'on', 'on', 'off', 'off']);
  expect(screen.getByTestId('volume--tick-0').style.getPropertyValue('--knob-tick-angle')).toBe(
    '-135deg',
  );
  expect(screen.getByTestId('volume--value').textContent).toBe('50%');
});

it('a controlled knob keeps its value until the parent takes it; cancel refuses', async () => {
  const view = mount(knob, { value: 10 }, markup);
  try {
    await view.keys('Tab', 'ArrowUp');
    expect(view.changes.at(-1)).toMatchObject({ value: 11, details: { reason: 'step-key' } });
    expect(view.state.value).toBe(10);
  } finally {
    view.unmount();
  }
  const refused = mount(
    knob,
    { defaultValue: 10, onValueChange: (_value, details) => details.cancel() },
    markup,
  );
  try {
    await refused.keys('Tab', 'ArrowUp');
    expect(refused.state.value).toBe(10);
  } finally {
    refused.unmount();
  }
});

const dragBy = async (
  view: ReturnType<typeof mount<KnobOptions, KnobState, unknown>>,
  dx: number,
  dy: number,
) => {
  const box = (view.part('root') as HTMLElement).getBoundingClientRect();
  await view.drag('root', { x: box.left + box.width / 2 + dx, y: box.top + box.height / 2 + dy });
};

it('drags up to raise the value and down to lower it, snapped to the step', async () => {
  const view = mount(knob, { defaultValue: 50, step: 5 }, markup);
  try {
    await dragBy(view, 0, -38);
    // 38px of 200 is 19, which snaps to the step of 5.
    expect(view.state.value).toBe(70);
    expect(view.changes.at(-1)).toMatchObject({ details: { reason: 'drag' } });
    expect(view.state.dragging).toBe(false);
    await dragBy(view, 0, 100);
    expect(view.state.value).toBe(20);
  } finally {
    view.unmount();
  }
});

it('a circular drag follows the pointer around the dial', async () => {
  const view = mount(knob, { defaultValue: 50, dragMode: 'circular' }, markup);
  try {
    // From 12 o'clock to 3 o'clock is a third of the 270° sweep.
    await dragBy(view, 50, 0);
    expect(view.state.value).toBe(83);
  } finally {
    view.unmount();
  }
});

it('a disabled knob leaves the tab order and ignores keys', async () => {
  const view = mount(knob, { defaultValue: 50, disabled: true }, markup);
  try {
    expect(view.part('root')?.tabIndex).toBe(-1);
    expect(view.part('root')?.getAttribute('aria-disabled')).toBe('true');
    view.part('root')?.focus();
    await view.keys('ArrowUp');
    await dragBy(view, 0, -40);
    expect(view.state.value).toBe(50);
    view.part('root')?.blur();
    view.rerender({ defaultValue: 50, disabled: false });
    await view.keys('Tab', 'ArrowUp');
    expect(view.state.value).toBe(51);
  } finally {
    view.unmount();
  }
});

it('renders on the server', () => {
  checkServer(knob, { defaultValue: 30 }, markup);
});

it('an agent can find and set the knob', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(
    <Knob aria-label='Volume' defaultValue={20} onValueChange={onValueChange}>
      <KnobValue />
    </Knob>,
  );
  const components = agent.snapshot().filter(entry => !entry.offPage);
  expect(components.map(entry => entry.label)).toContain('Volume');
  const result = await agent.act({ steps: [{ ref: 'Volume', action: 'setValue', args: [42] }] });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('42');
  expect(onValueChange).toHaveBeenLastCalledWith(42, expect.objectContaining({ source: 'agent' }));
});
