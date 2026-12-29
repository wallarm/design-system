import { describe, expect, it } from '@rstest/core';

import { WIDGET_RESULT_FIXTURES } from '../fixtures';
import { renderJsonSchema } from '../renderJsonSchema';
import { toWidgetType } from '../toWidgetType';
import { widgetInput } from '../widgetInput';
import { widgetResult } from '../widgetResult';
import { WIDGET_TYPES } from '../widgetTypes';

const entries = Object.entries(WIDGET_TYPES);

describe('widget kinds', () => {
  it('resolves a kind and each of its former spellings', () => {
    for (const [kind, { aliases }] of entries) {
      for (const spelling of [kind, ...aliases]) expect(toWidgetType(spelling)).toBe(kind);
    }
    expect(toWidgetType('top-list')).toBe('bar-list');
  });

  it('does not resolve an unknown or differently cased spelling', () => {
    expect(toWidgetType('area-chart')).toBeUndefined();
    expect(toWidgetType('top_list')).toBeUndefined();
    expect(toWidgetType('BarList')).toBeUndefined();
  });

  it('keeps numbers and spellings unique, and 0 for the unspecified value', () => {
    const numbers = entries.map(([, { number }]) => number);
    const spellings = entries.flatMap(([kind, { aliases }]) => [kind, ...aliases]);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(new Set(spellings).size).toBe(spellings.length);
    expect(numbers.every(n => Number.isInteger(n) && n > 0)).toBe(true);
    expect(spellings.every(s => /^[a-z]+(-[a-z]+)*$/.test(s))).toBe(true);
  });
});

describe('released kinds', () => {
  // Append-only: a released number or spelling never changes or goes away. Add to this list,
  // never edit it; a removed kind becomes `reserved` in the protobuf enum.
  const RELEASED = [
    ['metric', 1, ['single-value']],
    ['line-chart', 2, ['timeseries']],
    ['pie-chart', 3, []],
    ['bar-list', 4, ['top-list']],
  ] as const;

  it.each(RELEASED)('%s keeps its number and former spellings', (kind, number, aliases) => {
    expect(WIDGET_TYPES[kind].number).toBe(number);
    expect(WIDGET_TYPES[kind].aliases).toEqual(expect.arrayContaining([...aliases]));
  });
});

describe('schemas', () => {
  it.each(Object.entries(WIDGET_RESULT_FIXTURES))('parses the %s fixture', (_, fixture) => {
    expect(widgetResult.parse(fixture)).toEqual(fixture);
  });

  it('holds the data of every kind in WIDGET_TYPES, and every fixture of a kind fits it', () => {
    for (const fixture of Object.values(WIDGET_RESULT_FIXTURES)) {
      const kind = toWidgetType(fixture.type);
      if (kind) expect(WIDGET_TYPES[kind].data.safeParse(fixture.data).success).toBe(true);
    }
    const { data } = WIDGET_TYPES['line-chart'];
    expect(data.safeParse([{ key: 'api.example.com', value: 1 }]).success).toBe(false);
    expect(WIDGET_TYPES.metric.data.safeParse([{ value: 1 }, { value: 2 }]).success).toBe(false);
  });

  it('parses a result of an unknown kind, so a renderer can fall back', () => {
    expect(widgetResult.safeParse(WIDGET_RESULT_FIXTURES.unknown).success).toBe(true);
  });

  it('keeps accepting a result with a field this version does not know', () => {
    const newer = { type: 'metric', unit: 'count', data: [{ value: 1, trend: 'up' }] };
    expect(widgetResult.safeParse(newer).success).toBe(true);
    expect(renderJsonSchema()).not.toContain('"additionalProperties": false');
  });

  it('reads a null in an optional field as the field left out', () => {
    const nulls = {
      type: 'bar-list',
      displayName: null,
      data: [{ displayName: null, key: null, value: 3, percentage: null }],
    };
    expect(widgetResult.safeParse(nulls).success).toBe(true);
    expect(WIDGET_TYPES['bar-list'].data.safeParse(nulls.data).success).toBe(true);
    expect(widgetResult.safeParse({ type: 'metric', data: [{ value: null }] }).success).toBe(false);
  });

  it('rejects a point without a value and an unknown format name', () => {
    expect(widgetResult.safeParse({ type: 'metric', data: [{ key: 'a' }] }).success).toBe(false);
    const result = WIDGET_RESULT_FIXTURES.metric;
    expect(widgetInput.safeParse({ result, format: 'bytes' }).success).toBe(true);
    expect(widgetInput.safeParse({ result, format: 'seconds' }).success).toBe(false);
  });
});
