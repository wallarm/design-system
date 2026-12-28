import type { ComponentProps } from 'react';

import { afterEach, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, click, fixture, formatReport } from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  Carousel,
  CarouselIndicator,
  CarouselIndicators,
  CarouselNext,
  CarouselPrevious,
  CarouselRotation,
  CarouselSlide,
  CarouselViewport,
  carousel,
} from './index';

const SLIDES = ['alpha', 'beta', 'gamma'];
const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'the root');

function Example(props: Partial<ComponentProps<typeof Carousel>>) {
  return (
    <Carousel aria-label='Highlights' data-testid='carousel' {...props}>
      <CarouselRotation />
      <CarouselPrevious />
      <CarouselViewport>
        {SLIDES.map((id, at) => (
          <CarouselSlide key={id} value={id} aria-label={`${at + 1} of ${SLIDES.length}`}>
            Slide {id}
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselNext />
      <CarouselIndicators>
        {SLIDES.map(id => (
          <CarouselIndicator key={id} value={id} aria-label={`Show ${id}`} />
        ))}
      </CarouselIndicators>
    </Carousel>
  );
}

const shown = () =>
  screen.getAllByRole('group').filter(el => el.dataset.slot === 'carousel-slide' && !el.hidden);
const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

afterEach(() => {
  rs.useRealTimers();
});

it('Carousel passes checkComponent', async () => {
  const report = await checkComponent(extra => root(render(<Example autoplay {...extra} />)), {
    name: 'Carousel',
    act,
    parts: {
      CarouselViewport: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselViewport {...part}>
                <CarouselSlide value='a' aria-label='1 of 1' />
              </CarouselViewport>
            </Carousel>,
          ),
        ),
      CarouselSlide: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselSlide value='a' aria-label='1 of 1' {...part} />
            </Carousel>,
          ),
        ),
      CarouselPrevious: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselPrevious {...part} />
            </Carousel>,
          ),
        ),
      CarouselNext: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselNext {...part} />
            </Carousel>,
          ),
        ),
      CarouselIndicators: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselIndicators {...part}>
                <CarouselIndicator value='a' aria-label='Show a' />
              </CarouselIndicators>
            </Carousel>,
          ),
        ),
      CarouselIndicator: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' {...extra}>
              <CarouselIndicator value='a' aria-label='Show a' {...part} />
            </Carousel>,
          ),
        ),
      CarouselRotation: (extra, part) =>
        root(
          render(
            <Carousel aria-label='One' autoplay {...extra}>
              <CarouselRotation {...part} />
            </Carousel>,
          ),
        ),
    },
    primitive: fixture(
      carousel,
      { defaultValue: 'b' },
      '<root aria-label="Fixture"><viewport><slide value="a" aria-label="1 of 2">A</slide><slide value="b" aria-label="2 of 2">B</slide></viewport><previous aria-label="Previous">P</previous><next aria-label="Next">N</next><indicators aria-label="Pick"><indicator value="a" aria-label="Show a"></indicator><indicator value="b" aria-label="Show b"></indicator></indicators></root>',
    ),
  });
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('shows the first slide when nothing is picked, and names its parts', async () => {
  render(<Example />);
  await tick();
  expect(shown().map(el => el.dataset.testid)).toEqual(['carousel--slide-alpha']);
  expect(screen.getByTestId('carousel').getAttribute('aria-roledescription')).toBe('carousel');
  expect(screen.getByTestId('carousel--slide-alpha').getAttribute('aria-roledescription')).toBe(
    'slide',
  );
  expect(screen.getByRole('button', { name: 'Previous slide' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Next slide' })).toBeTruthy();
  expect(screen.getByTestId('carousel--indicator-alpha').getAttribute('aria-current')).toBe('true');
  expect(screen.getByTestId('carousel--indicator-beta').hasAttribute('aria-current')).toBe(false);
  expect(screen.queryByTestId('carousel--rotation')).toBeNull();
  expect(screen.getByTestId('carousel--viewport').getAttribute('aria-live')).toBe('polite');
});

it('next and previous wrap around and report their reason', async () => {
  const onValueChange = rs.fn();
  render(<Example defaultValue='gamma' onValueChange={onValueChange} />);
  await tick();
  await act(() => click(screen.getByTestId('carousel--next')));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-alpha');
  expect(onValueChange).toHaveBeenLastCalledWith(
    'alpha',
    expect.objectContaining({ reason: 'next-press', source: 'mouse' }),
  );
  await act(() => click(screen.getByTestId('carousel--previous')));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-gamma');
  expect(onValueChange).toHaveBeenLastCalledWith(
    'gamma',
    expect.objectContaining({ reason: 'previous-press' }),
  );
});

it('a dot picks its slide', async () => {
  const onValueChange = rs.fn();
  render(<Example onValueChange={onValueChange} />);
  await tick();
  await act(() => click(screen.getByTestId('carousel--indicator-beta')));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-beta');
  expect(screen.getByTestId('carousel--indicator-beta').getAttribute('aria-current')).toBe('true');
  expect(onValueChange).toHaveBeenLastCalledWith(
    'beta',
    expect.objectContaining({ reason: 'item-press' }),
  );
});

it('a controlled value stays until the parent changes it', async () => {
  const onValueChange = rs.fn();
  const view = render(<Example value='alpha' onValueChange={onValueChange} />);
  await tick();
  await act(() => click(screen.getByTestId('carousel--next')));
  expect(onValueChange).toHaveBeenLastCalledWith('beta', expect.anything());
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-alpha');
  view.rerender(<Example value='beta' onValueChange={onValueChange} />);
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-beta');
});

it('autoplay advances, pauses on hover and focus, and the rotation button stops it', async () => {
  rs.useFakeTimers();
  const onValueChange = rs.fn();
  render(<Example autoplay interval={1000} onValueChange={onValueChange} />);
  await act(async () => {
    rs.advanceTimersByTime(0);
  });
  const region = screen.getByTestId('carousel');
  const viewport = screen.getByTestId('carousel--viewport');
  expect(viewport.getAttribute('aria-live')).toBe('off');

  act(() => rs.advanceTimersByTime(1000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-beta');
  expect(onValueChange).toHaveBeenLastCalledWith(
    'beta',
    expect.objectContaining({ reason: 'autoplay' }),
  );

  fireEvent.pointerEnter(region);
  expect(region.dataset.state).toBe('paused');
  act(() => rs.advanceTimersByTime(3000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-beta');
  fireEvent.pointerLeave(region);
  act(() => rs.advanceTimersByTime(1000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-gamma');

  act(() => screen.getByTestId('carousel--next').focus());
  act(() => rs.advanceTimersByTime(3000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-gamma');
  expect(viewport.getAttribute('aria-live')).toBe('polite');
  act(() => screen.getByTestId('carousel--next').blur());
  act(() => rs.advanceTimersByTime(1000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-alpha');

  const rotation = screen.getByRole('button', { name: 'Stop slide rotation' });
  fireEvent.click(rotation);
  act(() => rotation.blur());
  expect(rotation.getAttribute('aria-label')).toBe('Start slide rotation');
  act(() => rs.advanceTimersByTime(3000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-alpha');
  fireEvent.click(rotation);
  act(() => rotation.blur());
  act(() => rs.advanceTimersByTime(1000));
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-beta');
});

it('an agent can find the carousel and change its slide', async () => {
  const agent = createAgent();
  render(<Example autoplay />);
  await tick();
  const components = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  expect(components.map(entry => entry.label)).toContain('Highlights');

  const result = await agent.act({
    steps: [
      { ref: 'Highlights', action: 'setValue', args: ['gamma'] },
      { ref: 'Highlights', action: 'setPlaying', args: [false] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(shown()[0]?.dataset.testid).toBe('carousel--slide-gamma');
  expect(screen.getByRole('button', { name: 'Start slide rotation' })).toBeTruthy();
  expect(
    (await agent.act({ steps: [{ ref: 'Highlights', action: 'setValue', args: ['nope'] }] })).ok,
  ).toBe(false);
});
