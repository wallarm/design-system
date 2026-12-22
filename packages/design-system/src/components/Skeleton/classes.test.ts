import { describe, expect, it } from '@rstest/core';

import { skeletonVariants } from './classes';

// The strings Skeleton.tsx rendered inline before the move (a pure move).
describe('Skeleton recipes', () => {
  it('skeletonVariants({ transparent: true, rounded: 6, withDimensions: true, withChildren: false })', () => {
    expect(
      skeletonVariants({
        transparent: true,
        rounded: 6,
        withDimensions: true,
        withChildren: false,
      }),
    ).toBe('overflow-hidden animate-skeleton rounded-6 w-(--skeleton-width) h-(--skeleton-height)');
  });
  it('skeletonVariants({ transparent: false, rounded: full, withDimensions: false, withChildren: true })', () => {
    expect(
      skeletonVariants({
        transparent: false,
        rounded: 'full',
        withDimensions: false,
        withChildren: true,
      }),
    ).toBe(
      'overflow-hidden animate-skeleton bg-bg-surface-1 rounded-full select-none pointer-events-none text-transparent *:invisible',
    );
  });
});
