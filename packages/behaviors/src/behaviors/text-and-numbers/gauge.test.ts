// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/gauge.test.ts ("gauge values"; titles upstream's). Ours: `valueText: false`.
import { describe, expect, test } from '@rstest/core';

import { formatGaugeValue, gaugeAria, gaugeSettings, percentBetween } from './gauge';

describe('gauge values', () => {
  test('places a value between the bounds, clamped', () => {
    expect(percentBetween(30, 0, 60)).toBe(50);
    expect(percentBetween(-5, 0, 100)).toBe(0);
    expect(percentBetween(150, 0, 100)).toBe(100);
    expect(percentBetween(5, 5, 5)).toBe(100);
  });

  test('treats a maximum below the minimum as the minimum', () => {
    expect(gaugeSettings({ min: 10, max: 5 })).toMatchObject({ min: 10, max: 10 });
  });

  test('formats the share of the range as a percent by default', () => {
    expect(formatGaugeValue(30, gaugeSettings({ max: 60 }))).toBe('50%');
    expect(formatGaugeValue(null, gaugeSettings({}))).toBe('');
  });

  test('formats the value itself in any other style', () => {
    const settings = gaugeSettings({
      max: 512,
      format: { style: 'unit', unit: 'gigabyte' },
      locale: 'en-US',
    });
    expect(formatGaugeValue(128, settings)).toBe('128 GB');
  });

  test("formats in the locale it's given", () => {
    expect(formatGaugeValue(0.5, gaugeSettings({ max: 1, locale: 'de-DE' }))).toMatch(/^50\s%$/);
  });

  test('formats with a function', () => {
    expect(formatGaugeValue(3, gaugeSettings({ max: 12, format: value => `${value} of 12` }))).toBe(
      '3 of 12',
    );
  });

  // Ours.
  test('valueText: false leaves aria-valuetext off and keeps the range', () => {
    expect(gaugeAria(40, gaugeSettings({ valueText: false }))).toEqual({
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '40',
      'aria-valuetext': undefined,
    });
  });
});
