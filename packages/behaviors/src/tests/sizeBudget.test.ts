import { describe, expect, it } from '@rstest/core';
import { sizeProblems } from './sizeBudget';

describe('sizeProblems', () => {
  it('lets a size grow 3 % over its budget and no further', () => {
    expect(sizeProblems([{ name: '.', size: 103 }], { '.': 100 })).toEqual([]);
    expect(sizeProblems([{ name: '.', size: 104 }], { '.': 100 })).toEqual([
      '.: 104 B is over its budget of 100 B',
    ]);
  });

  it('wants a budget for every entry and an entry for every budget', () => {
    expect(sizeProblems([{ name: 'new', size: 1 }], {})).toEqual([
      'new: no budget; run size --update',
    ]);
    expect(sizeProblems([], { gone: 1 })).toEqual(['gone: budget for no entry; run size --update']);
  });
});
