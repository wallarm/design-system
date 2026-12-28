// The lab WallySkeleton (the DS file, with the Chat parts imported by file) against the DS: the same
// markup and look, the same public API. The DS unit suite runs on the twin in WallySkeleton.ds.test.

import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render } from '@testing-library/react';

import * as DsIndex from '../../../components/WallySkeleton';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { WallySkeleton, type WallySkeletonProps } from './index';

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  const html = container.innerHTML;
  unmount();
  return html;
};

const cases: WallySkeletonProps[] = [
  {},
  { 'data-testid': 'loading' },
  { className: 'rounded-16', 'aria-label': 'Loading assistant', id: 'assistant-loading' },
];

describe('look parity with components/WallySkeleton', () => {
  it.each(cases)('%o', async props => {
    expect(
      await lookParity(<WallySkeleton {...props} />, <DsIndex.WallySkeleton {...props} />),
    ).toBe('');
    expect(markup(<WallySkeleton {...props} />)).toBe(markup(<DsIndex.WallySkeleton {...props} />));
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const same: Equals<WallySkeletonProps, DsIndex.WallySkeletonProps> = true;
    expect(same).toBe(true);
  });
});
