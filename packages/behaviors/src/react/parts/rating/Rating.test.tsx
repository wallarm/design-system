// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/rating.test.ts and tests/specs/rating.spec.ts, on React parts in jsdom: the
// axe check and the field label are left out (no lab Field joins a rating yet).

import type { ComponentProps } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import {
  createRatingController,
  ratingItemValues,
} from '../../../primitives/rating/ratingPrimitive';
import { checkPattern } from '../../../testing/checkPattern';
import { ofType } from '../../../tests/dom';
import { Item, Root } from './Rating';

const radio = (name: string) => screen.getByRole('radio', { name });
// The stars, by the keyed test ids a root with `data-testid='quality'` gives them.
const items = (root: HTMLElement) => within(root).getAllByTestId(/^quality--item-/);
const fills = (root: HTMLElement) =>
  items(root).map(el => Number(el.style.getPropertyValue('--rating-fill')));
// What a form submits, as a query string.
const submitted = (form: HTMLFormElement) =>
  new URLSearchParams(
    [...new FormData(form)].map(([key, value]) => [
      key,
      typeof value === 'string' ? value : value.name,
    ]),
  ).toString();
const group = (name = 'Quality') => screen.getByRole('radiogroup', { name });

function Quality(props: ComponentProps<typeof Root>) {
  return <Root aria-label='Quality' defaultValue={3} {...props} />;
}

describe('rating (UI SDK core rating.test.ts)', () => {
  it('each star holds a radio per step', () => {
    expect(ratingItemValues(3)).toEqual([3]);
    expect(ratingItemValues(3, 0.5)).toEqual([2.5, 3]);
  });

  it('stars fill up to the score, with a partial star for a fraction', () => {
    render(<Root aria-label='Quality' data-testid='quality' defaultValue={2.5} step={0.5} />);
    expect(fills(group()).slice(0, 4)).toEqual([1, 1, 0.5, 0]);
    expect(items(group())[2]).toHaveAttribute('data-partial', '');
    expect(items(group())[2]).toHaveAttribute('data-checked', '');
  });

  it('radios are named by their score and split their star', () => {
    render(<Root aria-label='Quality' step={0.5} />);
    expect(radio('1 star')).toHaveAttribute('role', 'radio');
    const half = radio('2.5 stars');
    expect(half.style.insetInlineStart).toBe('0%');
    expect(half.style.width).toBe('50%');
  });

  it('the controller reads and writes numbers', () => {
    const controller = createRatingController();
    render(<Quality controller={controller} />);
    expect(controller.getValue()).toBe(3);
    act(() => {
      expect(controller.setValue(4)).toBe(true);
    });
    expect(controller.getValue()).toBe(4);
  });

  it.each([
    [1, 4.5],
    [1, -1],
    [0.5, 4.3],
    [1, 6],
    [1, Number.NaN],
  ])('with a step of %s, setValue refuses %s, which no star has', (step, score) => {
    const controller = createRatingController();
    render(<Quality controller={controller} step={step} />);
    expect(controller.setValue(score)).toBe(false);
    expect(controller.getValue()).toBe(3);
  });

  it('setValue takes a third of a star with a step of 1/3', () => {
    const controller = createRatingController();
    render(<Root aria-label='Quality' controller={controller} step={1 / 3} />);
    act(() => {
      expect(controller.setValue(0.3333)).toBe(true);
    });
    expect(controller.getValue()).toBe(0.3333);
    act(() => {
      expect(controller.setValue(2 / 3)).toBe(true);
    });
    expect(controller.getValue()).toBe(0.6667);
  });

  it('pressing the checked star clears a deselectable rating', async () => {
    render(
      <>
        <Root aria-label='Value for money' defaultValue={3} deselectable />
        <Quality />
      </>,
    );
    const value = group('Value for money');
    await userEvent.click(within(value).getByRole('radio', { name: '3 stars' }));
    expect(within(value).queryByRole('radio', { checked: true })).toBeNull();
    await userEvent.click(within(group()).getByRole('radio', { name: '3 stars' }));
    expect(within(group()).getByRole('radio', { name: '3 stars' })).toBeChecked();
  });

  it('a read-only rating is an image named by its score', () => {
    render(<Root value={4.2} readOnly data-testid='quality' />);
    const image = screen.getByRole('img', { name: '4.2 stars' });
    expect(within(image).queryAllByRole('radio')).toHaveLength(0);
    expect(fills(image)).toEqual([1, 1, 1, 1, 0.2]);
    expect(items(image)[4]).toHaveAttribute('data-partial', '');
    expect(items(image)[0]).toHaveAttribute('inert');
  });
});

describe('rating (UI SDK tests/specs/rating.spec.ts)', () => {
  it('the default score is checked, and the stars up to it are full', () => {
    render(<Quality data-testid='quality' />);
    expect(radio('3 stars')).toBeChecked();
    expect(fills(group())).toEqual([1, 1, 1, 0, 0]);
    expect(items(group())[2]).toHaveAttribute('data-filled', '');
    expect(items(group())[3]).not.toHaveAttribute('data-filled');
  });

  it('clicking a star checks it and says why', async () => {
    const onValueChange = rs.fn();
    render(<Quality data-testid='quality' onValueChange={onValueChange} />);
    await userEvent.click(radio('4 stars'));
    expect(radio('4 stars')).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith(
      4,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(fills(group())).toEqual([1, 1, 1, 1, 0]);
  });

  it('a change can be cancelled', async () => {
    render(<Quality onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(radio('4 stars'));
    expect(radio('3 stars')).toBeChecked();
  });

  it('a pointer over a star previews its score, and leaving shows the score again', () => {
    render(<Root aria-label='Quality' data-testid='quality' step={0.5} />);
    fireEvent.pointerMove(radio('3.5 stars'), { pointerType: 'mouse' });
    expect(fills(group())).toEqual([1, 1, 1, 0.5, 0]);
    expect(items(group())[3]).toHaveAttribute('data-highlighted', '');
    expect(items(group())[4]).not.toHaveAttribute('data-highlighted');
    fireEvent.pointerLeave(group());
    expect(fills(group())).toEqual([0, 0, 0, 0, 0]);
  });

  it('Tab lands on the checked star, and the next Tab leaves', async () => {
    render(
      <>
        <button type='button'>Before</button>
        <Quality />
        <button type='button'>After</button>
      </>,
    );
    screen.getByRole('button', { name: 'Before' }).focus();
    await userEvent.tab();
    expect(radio('3 stars')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('arrow keys change the score by a step, and stop at the ends', async () => {
    const onValueChange = rs.fn();
    render(<Quality onValueChange={onValueChange} />);
    radio('3 stars').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('4 stars')).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith(
      4,
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(radio('5 stars')).toBeChecked();
    expect(radio('5 stars')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(radio('4 stars')).toBeChecked();
  });

  it('Space on the checked star clears a deselectable rating', async () => {
    render(<Root aria-label='Value' step={0.5} deselectable />);
    await userEvent.click(radio('1.5 stars'));
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('2 stars')).toBeChecked();
    await userEvent.keyboard(' ');
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });

  it('each score submits under its name, and a form reset returns to the default', async () => {
    render(
      <form aria-label='Form'>
        <Quality name='quality' />
        <Root aria-label='Value' name='value' step={0.5} />
      </form>,
    );
    const form = ofType(screen.getByRole('form'), HTMLFormElement);
    expect(submitted(form)).toBe('quality=3');
    await userEvent.click(radio('2.5 stars'));
    expect(submitted(form)).toBe('quality=3&value=2.5');
    await userEvent.click(within(group()).getByRole('radio', { name: '5 stars' }));
    act(() => form.reset());
    expect(within(group()).getByRole('radio', { name: '3 stars' })).toBeChecked();
  });

  it("a disabled rating submits nothing, and its stars can't be focused or checked", async () => {
    render(
      <form aria-label='Form'>
        <button type='button'>Before</button>
        <Quality name='quality' disabled />
        <button type='button'>After</button>
      </form>,
    );
    expect(group()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(radio('5 stars'));
    expect(radio('3 stars')).toBeChecked();
    screen.getByRole('button', { name: 'Before' }).focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    const form = ofType(screen.getByRole('form'), HTMLFormElement);
    expect(submitted(form)).toBe('');
  });
});

describe('rating (ours)', () => {
  // APG wraps at the ends; UI SDK's rating stops there unless `loop`.
  it('passes checkPattern radio-group with loop', async () => {
    render(<Quality data-testid='quality' loop />);
    await checkPattern(screen.getByTestId('quality'), 'radio-group', { act });
  });

  it('without loop, checkPattern passes with the wrap exempt', async () => {
    render(<Quality data-testid='quality' />);
    await checkPattern(screen.getByTestId('quality'), 'radio-group', {
      act,
      exempt: ['wrapping around'],
    });
  });

  it('half-star radios and inputs carry keyed test ids', () => {
    render(<Root aria-label='Quality' data-testid='quality' max={2} step={0.5} />);
    const ids = [...group().querySelectorAll('[data-testid]')].map(el =>
      el.getAttribute('data-testid'),
    );
    expect(ids).toEqual([
      'quality--item-1',
      'quality--radio-0.5',
      'quality--input-0.5',
      'quality--radio-1',
      'quality--input-1',
      'quality--item-2',
      'quality--radio-1.5',
      'quality--input-1.5',
      'quality--radio-2',
      'quality--input-2',
    ]);
  });

  it('ArrowLeft raises the score right to left, as native radios', async () => {
    render(
      <div dir='rtl' style={{ direction: 'rtl' }}>
        <Quality />
      </div>,
    );
    radio('3 stars').focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(radio('4 stars')).toBeChecked();
  });

  it('loop wraps from the last star to the first', async () => {
    render(<Quality defaultValue={5} loop />);
    radio('5 stars').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('1 star')).toBeChecked();
  });

  it('a star renders a function child with its state', () => {
    render(
      <Root aria-label='Quality' data-testid='quality' defaultValue={2}>
        <Item>{state => <span>{state.checked ? 'end' : state.fill}</span>}</Item>
      </Root>,
    );
    expect(items(group()).map(el => el.firstChild?.textContent)).toEqual([
      '1',
      'end',
      '0',
      '0',
      '0',
    ]);
  });

  it('server rendering: a radio group with the checked star as the stop', () => {
    const html = renderToString(<Quality />);
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-checked="true"');
  });
});
