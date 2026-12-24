// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/meter.test.ts and gauge-value-hidden.test.ts (titles upstream's). Ours: an
// instance is `meter.create`, parts are read with `partAttrs`/`partState`, labels bind through
// React, inline styles are style objects; the rendering test is ours.
import { describe, expect, test } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { meter } from '../../../primitives/meter/meterPrimitive';
import { partAttrs, partState } from '../../../testing/parts';
import { Indicator, Label, Root, Track, Value } from './Meter';

type Options = Parameters<typeof meter.create>[0];
const make = (options: Options) => meter.create(options, 'm');

describe('meter parts', () => {
  test('a meter reads its range and value', () => {
    const instance = make({ value: 40 });
    expect(partAttrs(instance, 'root')).toMatchObject({
      role: 'meter',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '40',
      'aria-valuetext': '40%',
      style: { '--meter-value': '40%' },
    });
    expect(partAttrs(instance, 'indicator').style).toEqual({
      insetInlineStart: '0',
      width: '40%',
    });
  });

  test('a meter has no status attributes, at any value', () => {
    for (const value of [0, 40, 100]) {
      const instance = make({ value });
      for (const slot of ['root', 'track', 'indicator', 'label', 'value']) {
        const data = Object.keys(partAttrs(instance, slot)).filter(
          name => name.startsWith('data-') && name !== 'data-slot',
        );
        expect([slot, value, data]).toEqual([slot, value, []]);
      }
    }
  });

  test('parts receive the value and where it sits', () => {
    const instance = make({ value: 3, min: 1, max: 5 });
    expect(partState(instance, 'track')).toEqual({ value: 3, percent: 50 });
    expect(partState(instance, 'value')).toEqual({ value: 3, percent: 50, text: '50%' });
  });

  test('a value outside the bounds reads as the nearest bound', () => {
    const above = make({ value: 140 });
    expect(partAttrs(above, 'root')['aria-valuenow']).toBe('100');
    expect(partAttrs(above, 'indicator').style).toEqual({ insetInlineStart: '0', width: '100%' });
    const below = make({ value: -5, min: 0, max: 10 });
    expect(partAttrs(below, 'root')['aria-valuenow']).toBe('0');
    expect(partState(below, 'root')).toMatchObject({ percent: 0 });
  });

  test("a value that isn't a number reads as the minimum", () => {
    const instance = make({ value: Number.NaN, min: 10, max: 20 });
    expect(partAttrs(instance, 'root')['aria-valuenow']).toBe('10');
    expect(partState(instance, 'root')).toMatchObject({ value: 10 });
  });

  test('a unit format reads the value itself', () => {
    const instance = make({
      value: 128,
      max: 512,
      format: { style: 'unit', unit: 'gigabyte' },
      locale: 'en-US',
    });
    expect(partAttrs(instance, 'root')['aria-valuetext']).toBe('128 GB');
    expect(partState(instance, 'value')).toMatchObject({ text: '128 GB' });
  });

  test('a value label receives a value and a percent that are never null', () => {
    const received: unknown[] = [];
    const instance = make({
      value: 750,
      max: 1000,
      getValueLabel: (value, details) => {
        received.push(value, details.percent);
        return `${value} of ${details.max} requests (${details.formatted})`;
      },
    });
    expect(partAttrs(instance, 'root')['aria-valuetext']).toBe('750 of 1000 requests (75%)');
    expect(received).toEqual([750, 75]);
  });

  test('a new value updates every part', () => {
    const instance = make({ value: 20 });
    instance.setOptions({ value: 65 });
    expect(partAttrs(instance, 'root')).toMatchObject({
      'aria-valuenow': '65',
      style: { '--meter-value': '65%' },
    });
    expect(partState(instance, 'value')).toMatchObject({ text: '65%' });
  });

  test('the visible value of a meter is hidden from screen readers', () => {
    expect(partAttrs(make({ value: 40 }), 'value')).toMatchObject({ 'aria-hidden': 'true' });
  });
});

describe('meter labels', () => {
  test('the meter stays named while any of its labels is on the page', () => {
    const { rerender } = render(
      <Root value={40} data-testid='m'>
        <Label>Disk</Label>
        <Label>Data</Label>
      </Root>,
    );
    const id = screen.getByTestId('m').getAttribute('aria-labelledby');
    expect(id).toBeTruthy();
    expect(screen.getByText('Disk').id).toBe(id);
    rerender(
      <Root value={40} data-testid='m'>
        <Label>Disk</Label>
      </Root>,
    );
    expect(screen.getByTestId('m').getAttribute('aria-labelledby')).toBe(id);
    rerender(<Root value={40} aria-label='Disk' data-testid='m' />);
    expect(screen.getByTestId('m').hasAttribute('aria-labelledby')).toBe(false);
  });
});

// UI SDK 387c19c0 (packages/vue/test/gauge-label.test.ts): a reference outranks aria-label, so a
// made one gives way to the author's name.
describe('UI SDK 387c19c0 author label', () => {
  test('a meter named with aria-label keeps that name when a label shows after mount', () => {
    const { rerender } = render(<Root value={40} aria-label='Storage' data-testid='m' />);
    rerender(
      <Root value={40} aria-label='Storage' data-testid='m'>
        <Label>Disk</Label>
      </Root>,
    );
    const root = screen.getByTestId('m');
    expect(root.getAttribute('aria-label')).toBe('Storage');
    expect(root.hasAttribute('aria-labelledby')).toBe(false);
  });

  test('a blank aria-label names nothing, so the label still does', () => {
    render(
      <Root value={40} aria-label=' ' data-testid='m'>
        <Label>Disk</Label>
      </Root>,
    );
    expect(screen.getByTestId('m').getAttribute('aria-labelledby')).toBe(
      screen.getByText('Disk').id,
    );
  });
});

describe('meter, ours', () => {
  test('renders the parts with the value text', () => {
    render(
      <Root value={70}>
        <Label>Disk</Label>
        <Track>
          <Indicator data-testid='fill' />
        </Track>
        <Value data-testid='value' />
      </Root>,
    );
    const root = screen.getByRole('meter', { name: 'Disk' });
    expect(root).toHaveAttribute('aria-valuetext', '70%');
    expect(screen.getByTestId('fill').style.width).toBe('70%');
    expect(screen.getByTestId('value')).toHaveTextContent('70%');
  });
});
