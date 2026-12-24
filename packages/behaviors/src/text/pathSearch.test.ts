import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';

import { setMatchLocale } from './match';
import { type PathNode, pathSearch } from './pathSearch';

beforeEach(() => setMatchLocale('en'));
afterEach(() => setMatchLocale());

const tree: PathNode[] = [
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'ams', label: 'Amsterdam' },
      {
        value: 'de',
        label: 'Germany',
        disabled: true,
        children: [{ value: 'fra', label: 'Frankfurt am Main', disabled: true }],
      },
    ],
  },
  { value: 'sg', label: 'Singapore' },
  { value: 'mal', label: 'Málaga' },
];

describe('pathSearch', () => {
  it('pathSearch finds leaves at every depth with root-first paths', () => {
    expect(
      pathSearch(tree, 'a').map(({ value, path, labels }) => ({ value, path, labels })),
    ).toEqual([
      { value: 'ams', path: ['eu', 'ams'], labels: ['Europe', 'Amsterdam'] },
      {
        value: 'fra',
        path: ['eu', 'de', 'fra'],
        labels: ['Europe', 'Germany', 'Frankfurt am Main'],
      },
      { value: 'sg', path: ['sg'], labels: ['Singapore'] },
      { value: 'mal', path: ['mal'], labels: ['Málaga'] },
    ]);
    expect(pathSearch(tree, '')).toEqual([]);
    expect(pathSearch(tree, '  ')).toEqual([]);
  });

  it('pathSearch ranges point into the leaf label', () => {
    expect(pathSearch(tree, 'main')[0]?.ranges).toEqual([[13, 17]]);
    expect(pathSearch(tree, 'am', { mode: 'startsWith' }).map(match => match.value)).toEqual([
      'ams',
    ]);
  });

  it('pathSearch folds case and diacritics', () => {
    expect(pathSearch(tree, 'MALA').map(match => match.value)).toEqual(['mal']);
    expect(pathSearch(tree, 'málaga')[0]?.ranges).toEqual([[0, 6]]);
  });

  it('pathSearch skips branches unless branches: true', () => {
    expect(pathSearch(tree, 'germ')).toEqual([]);
    expect(pathSearch(tree, 'e', { branches: true }).map(match => match.value)).toEqual([
      'eu',
      'ams',
      'de',
      'sg',
    ]);
  });

  // FilterCascade's searchTree ignores `disabled`: a disabled node is still a result, and a
  // disabled branch is still searched. The consumer renders the row disabled.
  it('pathSearch treats a disabled node as FilterCascade does', () => {
    expect(pathSearch(tree, 'frank').map(match => match.path)).toEqual([['eu', 'de', 'fra']]);
  });

  it('takes a custom match and still reports ranges where they exist', () => {
    const matches = pathSearch(tree, 'x', { match: (_label, node) => node.value === 'sg' });
    expect(matches).toEqual([{ value: 'sg', path: ['sg'], labels: ['Singapore'], ranges: [] }]);
  });
});
