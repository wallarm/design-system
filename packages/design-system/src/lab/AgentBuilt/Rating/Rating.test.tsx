import { describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, fixture, formatReport, mount } from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import { Rating, RatingStar } from './index';
import { rating } from './ratingPrimitive';

const STARS = ['1', '2', '3', '4', '5'];
const stars = STARS.map(star => `<star value="${star}">${star}</star>`).join('');
const markup = `<root aria-label="Rating">${stars}</root>`;
const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
const states = (view: { part(slot: string, key?: string): HTMLElement | undefined }) =>
  STARS.map(star => view.part('star', star)?.getAttribute('data-state'));

// mount gives parts boxes; pin star boxes to 0..20 so a point picks a half.
const box = (el: HTMLElement | null | undefined) => {
  const star = defined(el, 'star');
  star.getBoundingClientRect = () => new DOMRect(0, 0, 20, 20);
  return star;
};
const pointer = (type: string, el: HTMLElement, clientX: number, detail = 0) =>
  el.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX, pointerType: 'mouse', detail }),
  );

it('Rating passes checkComponent', async () => {
  const report = await checkComponent(
    extra =>
      root(
        render(
          <Rating aria-label='Rating' defaultValue={3} {...extra}>
            {STARS.map(star => (
              <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
            ))}
          </Rating>,
        ),
      ),
    {
      name: 'Rating',
      pattern: 'radio-group',
      act,
      parts: {
        RatingStar: (extra, part) =>
          root(
            render(
              <Rating aria-label='Rating' {...extra}>
                <RatingStar value='1' aria-label='1 of 1' {...part} />
              </Rating>,
            ),
          ),
      },
      primitive: fixture(rating, { defaultValue: 2 }, markup, [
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

describe('keyboard', () => {
  it('arrows step one star, loop, and Home/End go to the ends', async () => {
    const view = mount(rating, { defaultValue: 2 }, markup);
    try {
      await view.keys('Tab');
      expect(document.activeElement).toBe(view.part('star', '2'));
      await view.keys('ArrowRight');
      expect(view.state.value).toBe(3);
      expect(view.changes.at(-1)).toMatchObject({
        reason: 'list-navigation',
        source: 'keyboard',
      });
      await view.keys('End', 'ArrowRight');
      expect(view.state.value).toBe(1);
      await view.keys('ArrowLeft');
      expect(view.state.value).toBe(5);
      await view.keys('Home');
      expect(view.state.value).toBe(1);
      expect(states(view)).toEqual(['on', 'off', 'off', 'off', 'off']);
      expect(view.part('star', '1')?.getAttribute('aria-checked')).toBe('true');
    } finally {
      view.unmount();
    }
  });

  it('with allowHalf, arrows step by half a star', async () => {
    const view = mount(rating, { defaultValue: 2, allowHalf: true }, markup);
    try {
      await view.keys('Tab', 'ArrowRight');
      expect(view.state.value).toBe(2.5);
      expect(document.activeElement).toBe(view.part('star', '3'));
      expect(view.part('star', '3')?.getAttribute('aria-checked')).toBe('true');
      expect(states(view)).toEqual(['on', 'on', 'half', 'off', 'off']);
      await view.keys('ArrowRight');
      expect(view.state.value).toBe(3);
      await view.keys('ArrowLeft', 'ArrowLeft');
      expect(view.state.value).toBe(2);
      await view.keys('Home');
      expect(view.state.value).toBe(0.5);
      expect(view.api.set(1.25)).toBe(false);
      expect(view.api.set(0)).toBe(false);
      expect(view.state.value).toBe(0.5);
    } finally {
      view.unmount();
    }
  });

  it('Tab comes back to the checked star after a refused arrow', async () => {
    const view = mount(rating, { value: 1 }, markup);
    try {
      await view.keys('Tab', 'ArrowRight');
      expect(document.activeElement).toBe(view.part('star', '2'));
      expect(view.part('star', '1')?.getAttribute('aria-checked')).toBe('true');
      await view.keys('Tab');
      expect(view.part('star', '1')?.tabIndex).toBe(0);
      expect(view.part('star', '2')?.tabIndex).toBe(-1);
    } finally {
      view.unmount();
    }
  });
});

describe('pointer', () => {
  it('a click rates; with allowHalf, the start half rates half a star', async () => {
    const view = mount(rating, { allowHalf: true }, markup);
    try {
      const third = box(view.part('star', '3'));
      pointer('click', third, 5, 1);
      expect(view.state.value).toBe(2.5);
      pointer('click', third, 15, 1);
      expect(view.state.value).toBe(3);
    } finally {
      view.unmount();
    }
  });

  it('hover previews the value without changing it, and leaving restores it', async () => {
    const view = mount(rating, { defaultValue: 1 }, markup);
    try {
      pointer('pointermove', box(view.part('star', '4')), 15);
      expect(states(view)).toEqual(['on', 'on', 'on', 'on', 'off']);
      expect(view.part('root')?.hasAttribute('data-hovering')).toBe(true);
      expect(view.state.value).toBe(1);
      expect(view.changes).toEqual([]);
      pointer('pointerleave', defined(view.part('root'), 'root'), 0);
      expect(states(view)).toEqual(['on', 'off', 'off', 'off', 'off']);
    } finally {
      view.unmount();
    }
  });

  it('hover previews a half with allowHalf', async () => {
    const view = mount(rating, { allowHalf: true }, markup);
    try {
      pointer('pointermove', box(view.part('star', '2')), 5);
      expect(states(view)).toEqual(['on', 'half', 'off', 'off', 'off']);
    } finally {
      view.unmount();
    }
  });
});

describe('readOnly', () => {
  it('shows the value, stays focusable, and refuses every change', async () => {
    const view = mount(rating, { defaultValue: 3, readOnly: true }, markup);
    try {
      expect(view.part('root')?.getAttribute('aria-readonly')).toBe('true');
      await view.keys('Tab');
      expect(document.activeElement).toBe(view.part('star', '3'));
      await view.keys('ArrowRight', 'Home');
      await view.click('star:5');
      pointer('pointermove', box(view.part('star', '5')), 15);
      expect(view.state.value).toBe(3);
      expect(view.changes).toEqual([]);
      expect(states(view)).toEqual(['on', 'on', 'on', 'off', 'off']);
      await view.asAgent(() => view.api.set(4));
      expect(view.state.value).toBe(3);
    } finally {
      view.unmount();
    }
  });
});

describe('React', () => {
  it('controlled: onValueChange gets (value, details) and the parent decides', async () => {
    const onValueChange = rstest.fn();
    render(
      <Rating aria-label='Rating' value={2} onValueChange={onValueChange} data-testid='rating'>
        {STARS.map(star => (
          <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
        ))}
      </Rating>,
    );
    await act(async () => screen.getByTestId('rating--star-4').click());
    expect(onValueChange).toHaveBeenCalledWith(
      4,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(screen.getByTestId('rating--star-2').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByTestId('rating--star-4').getAttribute('aria-checked')).toBe('false');
  });

  it(
    'an agent can set the rating and is refused a star that does not exist',
    {
      timeout: 10_000,
    },
    async () => {
      const agent = createAgent();
      const onValueChange = rstest.fn();
      render(
        <Rating aria-label='Rating' allowHalf onValueChange={onValueChange}>
          {STARS.map(star => (
            <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
          ))}
        </Rating>,
      );
      const entry = agent.snapshot().find(item => item.label === 'Rating');
      expect(entry?.actions).toContain('setValue');
      const ok = await agent.act({ steps: [{ ref: 'Rating', action: 'setValue', args: [3.5] }] });
      expect(ok.ok, ok.error?.message).toBe(true);
      expect(onValueChange).toHaveBeenLastCalledWith(
        3.5,
        expect.objectContaining({ source: 'agent' }),
      );
      const bad = await agent.act({ steps: [{ ref: 'Rating', action: 'setValue', args: [9] }] });
      expect(bad.ok).toBe(false);
    },
  );
});
