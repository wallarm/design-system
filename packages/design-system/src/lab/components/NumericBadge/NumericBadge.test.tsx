// The lab NumericBadge (the DS one, re-exported): the same look for every type, colour, size and
// the clickable path, and the same public API as components/NumericBadge. Behavior and analytics
// are NumericBadge.ds.test.tsx (the DS tests on the twin).

import { describe, expect, it } from '@rstest/core';

import * as DsIndex from '../../../components/NumericBadge';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { NumericBadge } from './index';

const combinations = [
  ['solid', 'brand'],
  ['solid', 'danger'],
  ['secondary', 'neutral'],
  ['secondary', 'neutral-alt'],
  ['secondary', 'info'],
  ['secondary', 'success'],
  ['secondary', 'danger'],
  ['secondary', 'brand'],
  ['outline', 'neutral'],
  ['outline', 'success'],
  ['outline', 'danger'],
  ['outline', 'brand'],
] as const;

describe('look parity with components/NumericBadge', () => {
  for (const size of ['default', 'small'] as const) {
    for (const [type, color] of combinations) {
      it(`${type} ${color}, ${size}`, async () => {
        expect(
          await lookParity(
            <NumericBadge type={type} color={color} size={size}>
              1
            </NumericBadge>,
            <DsIndex.NumericBadge type={type} color={color} size={size}>
              1
            </DsIndex.NumericBadge>,
          ),
        ).toBe('');
      });
    }
  }

  it('asChild button', async () => {
    expect(
      await lookParity(
        <NumericBadge asChild type='solid'>
          <button type='button'>1</button>
        </NumericBadge>,
        <DsIndex.NumericBadge asChild type='solid'>
          <button type='button'>1</button>
        </DsIndex.NumericBadge>,
      ),
    ).toBe('');
  });
});

describe('NumericBadge', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.NumericBadge).toBe(DsIndex.NumericBadge);
  });
});
