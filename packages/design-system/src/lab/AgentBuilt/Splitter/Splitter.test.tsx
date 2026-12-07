import { expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  drag,
  fixture,
  formatReport,
  keys,
  mount,
} from '@wallarm-org/behaviors/testing';
import { Splitter, SplitterPanel, SplitterSeparator } from './index';
import { splitter } from './splitterPrimitive';

const markup =
  '<root aria-label="Layout"><panel value="primary">Nav</panel><separator aria-label="Resize navigation"></separator><panel value="secondary">Main</panel></root>';
const root = (element: { container: Element }) => element.container.firstElementChild as Element;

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
    toJSON: () => ({}),
  }) as DOMRect;

it('Splitter passes checkComponent', async () => {
  const report = await checkComponent(
    // The separator is the only control, so analytics go on it, not on the layout wrapper.
    ({ 'data-analytics-id': analyticsId, ...extra }) =>
      root(
        render(
          <Splitter aria-label='Layout' defaultValue={30} {...extra}>
            <SplitterPanel value='primary'>Nav</SplitterPanel>
            <SplitterSeparator aria-label='Resize navigation' data-analytics-id={analyticsId} />
            <SplitterPanel value='secondary'>Main</SplitterPanel>
          </Splitter>,
        ),
      ),
    {
      name: 'Splitter',
      pattern: 'window-splitter',
      act,
      parts: {
        SplitterPanel: (extra, part) =>
          root(
            render(
              <Splitter aria-label='Layout' {...extra}>
                <SplitterPanel value='primary' {...part}>
                  Nav
                </SplitterPanel>
                <SplitterSeparator aria-label='Resize navigation' />
              </Splitter>,
            ),
          ),
        SplitterSeparator: (extra, part) =>
          root(
            render(
              <Splitter aria-label='Layout' {...extra}>
                <SplitterPanel value='primary'>Nav</SplitterPanel>
                <SplitterSeparator aria-label='Resize navigation' {...part} />
              </Splitter>,
            ),
          ),
      },
      primitive: fixture(splitter, { defaultValue: 50 }, markup, [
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

it('arrows step, Home and End go to min and max, values stay in bounds', async () => {
  const view = mount(splitter, { defaultValue: 50, min: 20, max: 80, step: 10 }, markup);
  try {
    const separator = view.part('separator');
    expect(separator?.getAttribute('aria-valuemin')).toBe('20');
    expect(separator?.getAttribute('aria-valuemax')).toBe('80');
    expect(separator?.getAttribute('aria-orientation')).toBe('vertical');
    expect(separator?.getAttribute('aria-controls')).toBe(view.part('panel', 'primary')?.id);
    await view.keys('Tab', 'ArrowRight');
    expect(view.state.value).toBe(60);
    expect(view.changes.at(-1)).toMatchObject({
      details: { reason: 'step-key', source: 'keyboard' },
    });
    await view.keys('ArrowLeft', 'ArrowLeft');
    expect(view.state.value).toBe(40);
    await view.keys('ArrowUp', 'ArrowDown');
    expect(view.state.value).toBe(40);
    await view.keys('Home');
    expect(separator?.getAttribute('aria-valuenow')).toBe('20');
    await view.keys('ArrowLeft');
    expect(view.state.value).toBe(20);
    await view.keys('End');
    expect(view.state.value).toBe(80);
  } finally {
    view.unmount();
  }
});

it('a vertical splitter moves with ArrowUp and ArrowDown', async () => {
  const view = mount(splitter, { defaultValue: 50, orientation: 'vertical' }, markup);
  try {
    expect(view.part('separator')?.getAttribute('aria-orientation')).toBe('horizontal');
    await view.keys('Tab', 'ArrowDown', 'ArrowDown', 'ArrowUp');
    expect(view.state.value).toBe(51);
    await view.keys('ArrowRight');
    expect(view.state.value).toBe(51);
    await view.keys('End');
    expect(view.state.value).toBe(100);
    await view.keys('Home');
    expect(view.state.value).toBe(0);
  } finally {
    view.unmount();
  }
});

it('right to left, ArrowLeft grows the primary panel', async () => {
  document.documentElement.dir = 'rtl';
  const view = mount(splitter, { defaultValue: 50 }, markup);
  try {
    await view.keys('Tab', 'ArrowLeft');
    expect(view.state.value).toBe(51);
  } finally {
    view.unmount();
    document.documentElement.dir = '';
  }
});

it('dragging the separator sizes the primary panel within bounds', async () => {
  const onValueChange: [number, string][] = [];
  render(
    <Splitter
      aria-label='Layout'
      defaultValue={50}
      max={70}
      onValueChange={(value, details) => onValueChange.push([value, details.reason])}
      data-testid='splitter'
    >
      <SplitterPanel value='primary'>Nav</SplitterPanel>
      <SplitterSeparator aria-label='Resize navigation' />
      <SplitterPanel value='secondary'>Main</SplitterPanel>
    </Splitter>,
  );
  const rootEl = screen.getByTestId('splitter');
  const separator = screen.getByTestId('splitter--separator');
  rootEl.getBoundingClientRect = () => box(0, 0, 400, 100);
  separator.getBoundingClientRect = () => box(200, 0, 1, 100);
  await act(() => drag(separator, { by: { x: -100, y: 0 } }));
  expect(separator.getAttribute('aria-valuenow')).toBe('25');
  expect(rootEl.style.getPropertyValue('--splitter-size')).toBe('25%');
  expect(onValueChange.at(-1)).toEqual([25, 'drag']);
  await act(() => drag(separator, { by: { x: 300, y: 0 } }));
  expect(separator.getAttribute('aria-valuenow')).toBe('70');
});

it('a controlled splitter shows the parent value and reports keys', async () => {
  const asked: number[] = [];
  render(
    <Splitter aria-label='Layout' value={40} onValueChange={value => asked.push(value)}>
      <SplitterPanel value='primary'>Nav</SplitterPanel>
      <SplitterSeparator aria-label='Resize navigation' />
      <SplitterPanel value='secondary'>Main</SplitterPanel>
    </Splitter>,
  );
  const separator = screen.getByRole('separator', { name: 'Resize navigation' });
  separator.focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(asked).toEqual([41]);
  expect(separator.getAttribute('aria-valuenow')).toBe('40');
});

it('an agent can find the splitter and set its size', async () => {
  const agent = createAgent();
  render(
    <Splitter aria-label='Layout' defaultValue={50} min={10} max={90}>
      <SplitterPanel value='primary'>Nav</SplitterPanel>
      <SplitterSeparator aria-label='Resize navigation' />
      <SplitterPanel value='secondary'>Main</SplitterPanel>
    </Splitter>,
  );
  const labels = agent
    .snapshot()
    .filter(entry => !entry.offPage)
    .map(entry => entry.label);
  expect(labels).toContain('Layout');
  const result = await act(() =>
    agent.act({ steps: [{ ref: 'Layout', action: 'setValue', args: [35] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole('separator').getAttribute('aria-valuenow')).toBe('35');
});
