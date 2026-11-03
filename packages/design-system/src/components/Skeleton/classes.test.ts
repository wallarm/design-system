import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { skeletonVariants } from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Skeleton recipes', () => {
  it('skeletonVariants({ transparent: true, rounded: 6, withDimensions: true, withChildren: false })', () => {
    expectClassNames(
      skeletonVariants({
        transparent: true,
        rounded: 6,
        withDimensions: true,
        withChildren: false,
      }),
      'overflow-hidden animate-skeleton rounded-6 w-(--skeleton-width) h-(--skeleton-height)',
    );
  });
  it('skeletonVariants({ transparent: false, rounded: full, withDimensions: false, withChildren: true })', () => {
    expectClassNames(
      skeletonVariants({
        transparent: false,
        rounded: 'full',
        withDimensions: false,
        withChildren: true,
      }),
      'overflow-hidden animate-skeleton bg-bg-surface-1 rounded-full select-none pointer-events-none text-transparent *:invisible',
    );
  });
});
