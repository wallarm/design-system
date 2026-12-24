import { describe, expect, it } from '@rstest/core';

import { defined } from '../../testing/dom';
import { createListCollection, type SelectDataItem } from './collection';

const items: SelectDataItem[] = [
  { value: 'ts', label: 'TypeScript', category: 'Typed' },
  { value: 'js', label: 'JavaScript', category: 'Dynamic', disabled: true },
  { value: 'rs', label: 'Rust', category: 'Typed' },
  { value: 'py', label: 'Python', category: 'Dynamic' },
  { value: 'go', label: 'Go' },
];

describe('createListCollection', () => {
  it('createListCollection group keeps first-seen order', () => {
    const collection = createListCollection({ items, groupBy: item => item.category ?? '' });
    expect(collection.group().map(([key, group]) => [key, group.map(item => item.value)])).toEqual([
      ['Typed', ['ts', 'rs']],
      ['Dynamic', ['js', 'py']],
      ['', ['go']],
    ]);
    expect(createListCollection({ items }).group()).toEqual([['', items]]);
    // Ark walks the grouped order, so the first enabled value is the first group's.
    expect(collection.firstValue).toBe('ts');
  });

  it('filter returns a collection whose size counts matches', () => {
    const collection = createListCollection({
      items,
      itemToString: item => item.label.toUpperCase(),
    });
    const seen: [string, number][] = [];
    const filtered = collection.filter((itemString, index) => {
      seen.push([itemString, index]);
      return itemString.includes('SCRIPT');
    });
    expect(seen[0]).toEqual(['TYPESCRIPT', 0]);
    expect(filtered.size).toBe(2);
    expect(filtered.items.map(item => item.value)).toEqual(['ts', 'js']);
    // The filtered collection keeps the options: itemToString still applies.
    expect(filtered.stringify('js')).toBe('JAVASCRIPT');
    expect(collection.size).toBe(5);
  });

  it('finds, stringifies and disables like Ark', () => {
    const collection = createListCollection({ items, isItemDisabled: item => item.value === 'ts' });
    expect(collection.find('rs')?.label).toBe('Rust');
    expect(collection.find('nope')).toBeUndefined();
    expect(collection.stringify('py')).toBe('Python');
    expect(collection.stringify('nope')).toBe('');
    // isItemDisabled replaces item.disabled, as Ark's option does.
    expect(collection.isItemDisabled(defined(items[0]))).toBe(true);
    expect(collection.isItemDisabled(defined(items[1]))).toBe(false);
    expect(collection.firstValue).toBe('js');
    expect(
      createListCollection({ items: [{ value: 'x', label: 'X', disabled: true }] }).firstValue,
    ).toBeNull();
  });

  it('maps items to a PathNode tree with labels from itemToString', () => {
    const collection = createListCollection({
      items: [
        {
          value: 'eu',
          label: 'Europe',
          children: [{ value: 'ams', label: 'Amsterdam', disabled: true }],
        },
        { value: 'sg', label: 'Singapore' },
      ],
      itemToString: item => `${item.label}!`,
    });
    expect(collection.tree).toEqual([
      {
        value: 'eu',
        label: 'Europe!',
        children: [{ value: 'ams', label: 'Amsterdam!', disabled: true }],
      },
      { value: 'sg', label: 'Singapore!' },
    ]);
  });

  it('marks hasChildren items without children lazy, and converts loaded items alike', () => {
    const collection = createListCollection<SelectDataItem>({
      items: [
        { value: 'bravo', label: 'Bravo' },
        { value: 'eu', label: 'Europe', children: [{ value: 'ams', label: 'Amsterdam' }] },
      ],
      itemToString: item => item.label.toUpperCase(),
      hasChildren: item => item.value !== 'ams' && item.value !== 'api',
    });
    // Known children win over the marker.
    expect(collection.tree).toEqual([
      { value: 'bravo', label: 'BRAVO', lazy: true },
      { value: 'eu', label: 'EUROPE', children: [{ value: 'ams', label: 'AMSTERDAM' }] },
    ]);
    expect(
      collection.toNodes([
        { value: 'api', label: 'Api', disabled: true },
        { value: 'deep', label: 'Deep' },
      ]),
    ).toEqual([
      { value: 'api', label: 'API', disabled: true },
      { value: 'deep', label: 'DEEP', lazy: true },
    ]);
  });
});
