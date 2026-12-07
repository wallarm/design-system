import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { slider } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  fixture,
  formatReport,
  keys,
  type PartCheckProps,
} from '@wallarm-org/behaviors/testing';
import {
  ThresholdSlider,
  ThresholdSliderControl,
  type ThresholdSliderProps,
  ThresholdSliderRange,
  ThresholdSliderThumb,
  ThresholdSliderTrack,
} from './index';

type Extra = Partial<PartCheckProps>;
const root = (element: { container: Element }) => element.container.firstElementChild as Element;

const Gauge = ({
  control,
  track,
  range,
  warning,
  ...props
}: Partial<ThresholdSliderProps> & {
  control?: Extra;
  track?: Extra;
  range?: Extra;
  warning?: Extra;
}) => (
  <ThresholdSlider aria-label='CPU thresholds' {...props}>
    <ThresholdSliderControl {...control}>
      <ThresholdSliderTrack {...track}>
        <ThresholdSliderRange {...range} />
      </ThresholdSliderTrack>
      <ThresholdSliderThumb index={0} aria-label='Warning threshold' {...warning} />
      <ThresholdSliderThumb index={1} aria-label='Critical threshold' />
    </ThresholdSliderControl>
  </ThresholdSlider>
);

const markup =
  '<root aria-label="CPU thresholds" role="group"><control><track><range></range></track>' +
  '<thumb index="0" aria-label="Warning threshold"></thumb><thumb index="1" aria-label="Critical threshold"></thumb></control></root>';

it('ThresholdSlider passes checkComponent', async () => {
  const report = await checkComponent(
    extra => root(render(<Gauge defaultValue={[60, 80]} {...extra} />)),
    {
      name: 'ThresholdSlider',
      pattern: 'slider',
      exempt: ['ArrowUp should', 'ArrowDown should'],
      act,
      parts: {
        ThresholdSliderControl: (extra, part) => root(render(<Gauge {...extra} control={part} />)),
        ThresholdSliderTrack: (extra, part) => root(render(<Gauge {...extra} track={part} />)),
        ThresholdSliderRange: (extra, part) => root(render(<Gauge {...extra} range={part} />)),
        ThresholdSliderThumb: (extra, part) => root(render(<Gauge {...extra} warning={part} />)),
      },
      primitive: fixture(slider, { defaultValue: [60, 80] }, markup),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('names both thumbs, derives their test ids and paints three segments', () => {
  render(<Gauge defaultValue={[60, 80]} data-testid='cpu' />);
  const warning = screen.getByRole('slider', { name: 'Warning threshold' });
  const critical = screen.getByRole('slider', { name: 'Critical threshold' });
  expect(warning.getAttribute('data-testid')).toBe('cpu--thumb-warning');
  expect(critical.getAttribute('data-testid')).toBe('cpu--thumb-critical');
  expect(screen.getByRole('group', { name: 'CPU thresholds' })).toBeTruthy();

  const track = screen.getByTestId('cpu--track');
  expect(track.className).toContain('bg-bg-fill-success');
  expect(track.className).not.toContain('bg-states-primary-pressed');
  const range = screen.getByTestId('cpu--range');
  expect(range.className).toContain('bg-bg-fill-warning');
  expect(range.className).toContain('after:bg-bg-fill-danger');
  expect(range.getAttribute('style')).toContain('--slider-range-start: 60%');
  expect(range.getAttribute('style')).toContain('--slider-range-end: 80%');
});

it('reports [warning, critical] and keeps the thumbs from crossing', async () => {
  const onValueChange = rstest.fn();
  render(<Gauge defaultValue={[79, 80]} onValueChange={onValueChange} />);
  const warning = screen.getByRole('slider', { name: 'Warning threshold' });
  const critical = screen.getByRole('slider', { name: 'Critical threshold' });

  act(() => warning.focus());
  await act(() => keys(document, ['ArrowRight']));
  expect(onValueChange).toHaveBeenLastCalledWith(
    [80, 80],
    expect.objectContaining({ reason: 'step-key', source: 'keyboard' }),
  );
  await act(() => keys(document, ['ArrowRight']));
  expect(warning.getAttribute('aria-valuenow')).toBe('80');
  expect(warning.getAttribute('aria-valuemax')).toBe('80');

  act(() => critical.focus());
  await act(() => keys(document, ['End']));
  expect(onValueChange).toHaveBeenLastCalledWith([80, 100], expect.anything());
  await act(() => keys(document, ['Home']));
  expect(critical.getAttribute('aria-valuenow')).toBe('80');
});

it('follows a controlled value and lets the callback refuse a change', async () => {
  const onValueChange = rstest.fn((_value: number[], details: { cancel(): void }) =>
    details.cancel(),
  );
  const { rerender } = render(<Gauge value={[50, 90]} onValueChange={onValueChange} />);
  const warning = screen.getByRole('slider', { name: 'Warning threshold' });
  act(() => warning.focus());
  await act(() => keys(document, ['ArrowRight']));
  expect(onValueChange).toHaveBeenCalled();
  expect(warning.getAttribute('aria-valuenow')).toBe('50');
  rerender(<Gauge value={[40, 90]} />);
  expect(warning.getAttribute('aria-valuenow')).toBe('40');
});

it('an agent can find and set the thresholds', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(<Gauge defaultValue={[60, 80]} onValueChange={onValueChange} />);
  const components = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of components)
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  expect(components.map(entry => entry.label)).toContain('CPU thresholds');

  const result = await agent.act({
    steps: [{ ref: 'CPU thresholds', action: 'setValue', args: [[70, 95]] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(onValueChange).toHaveBeenLastCalledWith(
    [70, 95],
    expect.objectContaining({ source: 'agent' }),
  );
  expect(
    screen.getByRole('slider', { name: 'Critical threshold' }).getAttribute('aria-valuenow'),
  ).toBe('95');
});
