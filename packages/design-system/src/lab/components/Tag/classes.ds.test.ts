// The DS oracle: components/Tag/classes.test.ts, unchanged but for the import line. The twin is the
// DS Tag, so these are the strings it draws with.
import { describe, expect, it } from '@rstest/core';

import { tagVariants } from '../../../components/Tag/classes';

// The strings Tag.tsx rendered inline before the move (a pure move).
describe('Tag recipes', () => {
  it('tagVariants({ disabled: false })', () => {
    expect(tagVariants({ disabled: false })).toBe(
      'inline-flex items-center rounded-8 border border-border-primary overlay has-[[data-slot=agent-glyph]]:overflow-visible focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary transition-colors cursor-pointer [&_[data-slot=tag-close]]:cursor-pointer hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:overlay-states-primary-hover',
    );
  });
  it('tagVariants({ disabled: true })', () => {
    expect(tagVariants({ disabled: true })).toBe(
      'inline-flex items-center rounded-8 border border-border-primary overlay has-[[data-slot=agent-glyph]]:overflow-visible focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary transition-colors cursor-pointer [&_[data-slot=tag-close]]:cursor-pointer opacity-50 cursor-not-allowed pointer-events-none',
    );
  });
});
