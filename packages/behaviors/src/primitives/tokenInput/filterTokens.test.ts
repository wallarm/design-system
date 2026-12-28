import { describe, expect, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import type { Token } from '../../text/textEditor';
import {
  type FilterField,
  filterCodec,
  filterToken,
  filterTokenParts,
  filterTokenProblems,
} from './filterTokens';
import { type TokenInputValue, toText } from './tokenInputModel';

const FIELDS: FilterField[] = [
  { name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] },
  { name: 'code', label: 'Code', type: 'integer', operators: ['=', '!=', '>', '<'] },
  { name: 'method', label: 'Method', type: 'string', operators: ['=', '!='] },
  { name: 'note', label: 'Note', type: 'string' },
];

const tokensOf = (value: TokenInputValue) => value.filter((s): s is Token => typeof s !== 'string');
const textOf = (value: TokenInputValue) => value.filter(s => typeof s === 'string').join('');

const note = (value: string) => filterToken({ field: 'note', operator: '=', value }, FIELDS);
const mention = (label: string): Token => ({ type: 'mention', value: 'u1', label });

describe('filter tokens', () => {
  test('pasted filters: known fields tokenize, unknown stay text, invalid ones stay visible', () => {
    const value = filterCodec(FIELDS).parse(
      'status:active foo:bar code:abc method!=GET note:"two words"',
    );
    const tokens = tokensOf(value);
    expect(tokens.map(filterTokenParts)).toEqual([
      { field: 'status', operator: '=', value: 'active' },
      { field: 'code', operator: '=', value: 'abc' },
      { field: 'method', operator: '!=', value: 'GET' },
      { field: 'note', operator: '=', value: 'two words' },
    ]);
    expect(textOf(value)).toContain('foo:bar');
    expect(tokens[1]?.status).toBe('unresolved');
    const codec = filterCodec(FIELDS);
    const noIds = (v: TokenInputValue) =>
      v.map(s => (typeof s === 'string' ? s : { ...s, id: undefined }));
    expect(
      noIds(codec.parse(value.map(s => (typeof s === 'string' ? s : codec.format(s))).join(''))),
    ).toEqual(noIds(value));
  });

  test("an operator the field doesn't take stays text", () => {
    const value = filterCodec(FIELDS).parse('status>active');
    expect(value).toEqual(['status>active']);
  });

  test('a quote inside a quoted value round-trips', () => {
    const codec = filterCodec(FIELDS);
    const text = 'note:"say \\"hi\\""';
    const [token] = tokensOf(codec.parse(text));
    expect(token && filterTokenParts(token)).toEqual({
      field: 'note',
      operator: '=',
      value: 'say "hi"',
    });
    expect(token && codec.format(token)).toBe(text);
  });

  test('each type takes its own operators and a value that ends at a space', () => {
    const codec = filterCodec(FIELDS);
    expect(tokensOf(codec.parse('code>400 code<500 code!=404')).map(filterTokenParts)).toEqual([
      { field: 'code', operator: '>', value: '400' },
      { field: 'code', operator: '<', value: '500' },
      { field: 'code', operator: '!=', value: '404' },
    ]);
    // A value that starts with `=` is quoted, so `>` and `=x` don't read back as `>=`.
    const token = filterToken({ field: 'code', operator: '>', value: '=1' }, FIELDS);
    expect(codec.format(token)).toBe('code>"=1"');
    expect(
      filterTokenParts(defined(tokensOf(codec.parse(codec.format(token)))[0], 'token')),
    ).toEqual({
      field: 'code',
      operator: '>',
      value: '=1',
    });
  });

  test('an unclosed quote, a bare operator or a word in the middle stays text', () => {
    const codec = filterCodec(FIELDS);
    expect(codec.parse('note:"open')).toEqual(['note:"open']);
    expect(codec.parse('status: x')).toEqual(['status: x']);
    expect(codec.parse('xstatus:active')).toEqual(['xstatus:active']);
    expect(codec.parse('note:"a"b')).toEqual(['note:"a"b']);
  });

  test('other tokens go through the default codec', () => {
    const codec = filterCodec(FIELDS);
    const value = codec.parse('[@Ada](mention:ada) status:active');
    expect(tokensOf(value).map(t => t.type)).toEqual(['mention', 'filter']);
    expect(codec.format(defined(tokensOf(value)[0], 'token'))).toBe('[@Ada](mention:ada)');
  });

  test('a link whose label holds a filter round-trips whole, and a filter right after a link tokenizes', () => {
    const codec = filterCodec(FIELDS);
    const mention = { type: 'mention', value: 'u1', label: 'see status:active' };
    const filter = filterToken({ field: 'note', operator: '=', value: 'x' }, FIELDS);
    const text = `${[mention, filter].map(token => codec.format(token)).join('')} hi`;
    expect(text).toBe('[@see status:active](mention:u1)note:x hi');
    const value = codec.parse(text);
    expect(tokensOf(value).map(t => [t.type, t.label])).toEqual([
      ['mention', 'see status:active'],
      ['filter', filter.label],
    ]);
    expect(textOf(value)).toBe(' hi');
  });

  test.each<[string, (string | Token)[]]>([
    ['a link in the value', [note('see [@a](m:b)')]],
    ['a value that is a link', [note('[@a](m:b)')]],
    ['a backslash before [@', [note('x\\[@y')]],
    ['a quote, a backslash and [@', [note('a "b\\[@c](m:d)')]],
    ['a filter then text with a link', [note('[@a](m:b)'), ' [@c](m:d)']],
    ['a label holding a filter', [mention('see status:active')]],
    ['a mention next to a filter', [mention('note:y'), note('[@a](m:b)')]],
    ['a filter next to a mention', [note('x'), mention('Ada')]],
    ['a filter ending in a backslash next to a mention', [note('x\\'), mention('Ada')]],
  ])('%s round-trips', (_, value) => {
    const codec = filterCodec(FIELDS);
    const plain = (v: TokenInputValue) =>
      v.map(s => (typeof s === 'string' ? s : [s.type, s.value, s.label]));
    expect(plain(codec.parse(toText(value, codec)))).toEqual(plain(value));
  });

  test("each type's problem message", () => {
    const fields: FilterField[] = [
      ...FIELDS,
      { name: 'rate', label: 'Rate', type: 'float' },
      { name: 'on', label: 'On', type: 'boolean' },
      { name: 'day', label: 'Day', type: 'date' },
      { name: 'host', label: 'Host', type: 'string', validate: v => !v.includes('.') },
    ];
    const problems = (field: string, value: string, operator = '=') =>
      filterTokenProblems({ field, operator, value }, fields);
    expect(problems('foo', 'x')).toEqual(['unknown field "foo"']);
    expect(problems('status', 'active', '>')).toEqual(['">" is not an operator of Status']);
    expect(problems('code', '4.5')).toEqual(['"4.5" is not a whole number']);
    expect(problems('rate', 'fast')).toEqual(['"fast" is not a number']);
    expect(problems('on', 'yes')).toEqual(['"yes" is not true or false']);
    expect(problems('day', '2026-02-30')).toEqual(['"2026-02-30" is not a date (YYYY-MM-DD)']);
    expect(problems('status', 'paused')).toEqual(['"paused" is not one of Status\'s values']);
    expect(problems('host', 'localhost')).toEqual(['"localhost" is not valid for Host']);
    expect(problems('host', 'a.b')).toEqual([]);
    expect(problems('code', '-12')).toEqual([]);
    expect(problems('rate', '0.5')).toEqual([]);
    expect(problems('on', 'TRUE')).toEqual([]);
    expect(problems('day', '2026-12-04')).toEqual([]);
    expect(problems('status', 'Active')).toEqual([]);
  });

  test('options are suggestions with strictValues false', () => {
    const fields = FIELDS.map(f => (f.name === 'status' ? { ...f, strictValues: false } : f));
    expect(
      filterTokenProblems({ field: 'status', operator: '=', value: 'paused' }, fields),
    ).toEqual([]);
    expect(
      filterToken({ field: 'status', operator: '=', value: 'paused' }, fields).status,
    ).toBeUndefined();
  });

  test('labels read Field operator value', () => {
    const token = filterToken({ field: 'code', operator: '>', value: '400' }, FIELDS);
    expect(token.label).toBe('Code > 400');
    expect(token.type).toBe('filter');
    expect(token.value).toBe(JSON.stringify(['code', '>', '400']));
  });

  test('a non-filter or malformed token has no parts', () => {
    expect(filterTokenParts({ type: 'mention', value: 'ada', label: 'Ada' })).toBeNull();
    expect(filterTokenParts({ type: 'filter', value: 'nope', label: '' })).toBeNull();
    expect(filterTokenParts({ type: 'filter', value: '["a",1,"b"]', label: '' })).toBeNull();
  });
});

test('many unclosed quotes parse in linear time', () => {
  const text = 'note:"\\" '.repeat(20_000);
  const started = performance.now();
  expect(filterCodec(FIELDS).parse(text)).toEqual([text]);
  expect(performance.now() - started).toBeLessThan(500);
});
