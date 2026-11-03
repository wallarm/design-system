import { describe, expect, it } from '@rstest/core';

import { separatorVariants } from './classes';

// The strings Separator.tsx rendered inline before the move (a pure move).
describe('Separator recipes', () => {
  it('separatorVariants({ orientation: horizontal })', () => {
    expect(separatorVariants({ orientation: 'horizontal' })).toBe(
      'shrink-0 bg-border-primary h-[1px] w-full',
    );
  });
  it('separatorVariants({ orientation: vertical, spacing: 8 })', () => {
    expect(separatorVariants({ orientation: 'vertical', spacing: 8 })).toBe(
      'shrink-0 bg-border-primary w-[1px] self-stretch mx-8',
    );
  });
  it('separatorVariants({ orientation: horizontal, spacing: 144 })', () => {
    expect(separatorVariants({ orientation: 'horizontal', spacing: 144 })).toBe(
      'shrink-0 bg-border-primary h-[1px] w-full my-144',
    );
  });
});
