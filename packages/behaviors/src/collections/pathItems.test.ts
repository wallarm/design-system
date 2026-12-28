import { describe, expect, it } from '@rstest/core';

import { defined } from '../tests/dom';
import { fuzzyFilter } from '../text/fuzzy';
import type { PathNode } from '../text/pathSearch';
import { pathItems } from './pathItems';

const tree: PathNode[] = [
  { value: 'atk', label: 'Attacks', children: [{ value: 'sqli', label: 'SQLi' }] },
];

describe('pathItems', () => {
  it('leaves get their own label, and the path and ancestors as keywords', () => {
    expect(pathItems(tree)).toEqual([
      { value: 'sqli', label: 'SQLi', keywords: ['Attacks › SQLi', 'Attacks'] },
    ]);
  });

  it('branches: true adds the branch', () => {
    expect(pathItems(tree, { branches: true, separator: ' / ' })).toEqual([
      { value: 'atk', label: 'Attacks', keywords: ['Attacks'] },
      { value: 'sqli', label: 'SQLi', keywords: ['Attacks / SQLi', 'Attacks'] },
    ]);
  });

  it('a disabled ancestor disables its leaves', () => {
    const items = pathItems([
      { value: 'a', label: 'A', disabled: true, children: [{ value: 'b', label: 'B' }] },
      { value: 'c', label: 'C', disabled: true },
      { value: 'd', label: 'D' },
    ]);
    expect(items.map(item => [item.value, !!item.disabled])).toEqual([
      ['b', true],
      ['c', true],
      ['d', false],
    ]);
  });

  it('a lazy branch with no children and a content node are left out', () => {
    expect(
      pathItems(
        [
          { value: 'lazy', label: 'Lazy', lazy: true },
          { value: 'range', label: 'Custom range', content: true },
          { value: 'leaf', label: 'Leaf' },
        ],
        { branches: true },
      ).map(item => item.value),
    ).toEqual(['leaf']);
  });

  it('a query for the leaf name ranks it above a leaf found through its ancestor', () => {
    const [sqli, scanner] = pathItems([
      ...tree,
      { value: 'tools', label: 'SQL tools', children: [{ value: 'scan', label: 'Scanner' }] },
    ]);
    expect(sqli?.value).toBe('sqli');
    expect(scanner?.value).toBe('scan');
    const low = fuzzyFilter(defined(scanner, 'scanner'), 'sql');
    expect(low).toBeGreaterThan(0);
    expect(fuzzyFilter(defined(sqli, 'sqli'), 'sql')).toBeGreaterThan(low);
  });
});
