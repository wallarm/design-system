import { useState } from 'react';

import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { slider } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, fixture, formatReport, keys } from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  ImageCompareHandle,
  type ImageCompareProps,
} from './index';

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');

function Example({
  handle,
  ...props
}: Omit<ImageCompareProps, 'children'> & { handle?: Record<string, unknown> }) {
  return (
    <ImageCompare aria-label='Compare scans' {...props}>
      <ImageCompareAfter>
        <img src='after.png' alt='After' />
      </ImageCompareAfter>
      <ImageCompareBefore>
        <img src='before.png' alt='Before' />
      </ImageCompareBefore>
      <ImageCompareHandle aria-label='Divider' {...handle} />
    </ImageCompare>
  );
}

const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

it('ImageCompare passes checkComponent', async () => {
  const report = await checkComponent(
    // The root wraps one control, so analytics go on the handle.
    ({ 'data-testid': testId, ...extra }) =>
      root(render(<Example data-testid={testId} handle={extra} />)),
    {
      name: 'ImageCompare',
      pattern: 'slider',
      exempt: ['ArrowUp should', 'ArrowDown should'],
      act,
      parts: {
        ImageCompareHandle: (extra, part) =>
          root(
            render(
              <ImageCompare aria-label='Compare' {...extra}>
                <ImageCompareHandle aria-label='Divider' {...part} />
              </ImageCompare>,
            ),
          ),
        ImageCompareBefore: (extra, part) =>
          root(
            render(
              <ImageCompare aria-label='Compare' {...extra}>
                <ImageCompareBefore {...part}>
                  <img src='b.png' alt='Before' />
                </ImageCompareBefore>
                <ImageCompareHandle aria-label='Divider' />
              </ImageCompare>,
            ),
          ),
        ImageCompareAfter: (extra, part) =>
          root(
            render(
              <ImageCompare aria-label='Compare' {...extra}>
                <ImageCompareAfter {...part}>
                  <img src='a.png' alt='After' />
                </ImageCompareAfter>
                <ImageCompareHandle aria-label='Divider' />
              </ImageCompare>,
            ),
          ),
      },
      primitive: fixture(
        slider,
        { defaultValue: [50] },
        '<root aria-label="Compare"><control><track></track><range></range><thumb index="0" aria-label="Divider"></thumb></control></root>',
      ),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok, formatReport(report)).toBe(true);
});

it('starts at 50% and the keys move the divider', async () => {
  const onValueChange = rstest.fn();
  render(<Example onValueChange={onValueChange} />);
  await tick();
  const handle = screen.getByRole('slider', { name: 'Divider' });
  expect(handle.getAttribute('aria-valuenow')).toBe('50');
  expect(handle.getAttribute('aria-valuetext')).toBe('50%');
  expect(screen.getByRole('group', { name: 'Compare scans' })).toBeTruthy();

  handle.focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(onValueChange).toHaveBeenLastCalledWith(
    51,
    expect.objectContaining({ reason: 'step-key', source: 'keyboard' }),
  );
  await act(() => keys(document, ['ArrowLeft', 'ArrowLeft', 'PageDown']));
  expect(handle.getAttribute('aria-valuenow')).toBe('40');
  await act(() => keys(document, ['Home']));
  expect(handle.getAttribute('aria-valuenow')).toBe('0');
  await act(() => keys(document, ['End']));
  expect(handle.getAttribute('aria-valuenow')).toBe('100');
  expect(onValueChange).toHaveBeenLastCalledWith(100, expect.anything());
});

it('clips the before image at the value', async () => {
  render(<Example defaultValue={30} data-testid='compare' />);
  await tick();
  const before = screen.getByTestId('compare--range');
  expect(before.style.getPropertyValue('--slider-range-end')).toBe('30%');
  expect(
    screen.getByTestId('compare--thumb').style.getPropertyValue('--slider-thumb-position'),
  ).toBe('30%');
});

function Controlled({ refuse }: { refuse?: boolean }) {
  const [value, setValue] = useState(20);
  const onValueChange: ImageCompareProps['onValueChange'] = (next, details) => {
    if (refuse) details.cancel();
    else setValue(next);
  };
  return <Example value={value} onValueChange={onValueChange} />;
}

it('follows a controlled value and a cancel keeps it', async () => {
  const { unmount } = render(<Controlled />);
  await tick();
  const handle = screen.getByRole('slider');
  handle.focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(handle.getAttribute('aria-valuenow')).toBe('21');
  unmount();

  render(<Controlled refuse />);
  await tick();
  const refused = screen.getByRole('slider');
  refused.focus();
  await act(() => keys(document, ['ArrowRight']));
  expect(refused.getAttribute('aria-valuenow')).toBe('20');
});

it('an agent can find and move the divider', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(<Example onValueChange={onValueChange} />);
  await tick();
  const components = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const result = await agent.act({
    steps: [{ ref: 'Compare scans', action: 'setValue', args: [[75]] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('75');
  expect(onValueChange).toHaveBeenLastCalledWith(75, expect.objectContaining({ source: 'agent' }));
});
