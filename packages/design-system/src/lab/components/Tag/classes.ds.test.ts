// The DS oracle: components/Tag/classes.test.ts, unchanged but for the import lines. The twin is the
// DS Tag, so these are the strings it draws with.
import { describe, it } from '@rstest/core';

import { tagVariants } from '../../../components/Tag/classes';
import { expectClassNames } from '../../../testUtils/expectClassNames';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Tag recipes', () => {
  it('tagVariants({ disabled: false })', () => {
    expectClassNames(
      tagVariants({ disabled: false }),
      'inline-flex items-center rounded-8 border border-border-primary overlay has-[[data-slot=agent-glyph]]:overflow-visible focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary transition-[color,background-color,border-color,box-shadow,opacity] cursor-pointer [&_[data-slot=tag-close]]:cursor-pointer hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:overlay-states-primary-hover',
    );
  });
  it('tagVariants({ disabled: true })', () => {
    expectClassNames(
      tagVariants({ disabled: true }),
      'inline-flex items-center rounded-8 border border-border-primary overlay has-[[data-slot=agent-glyph]]:overflow-visible focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary transition-[color,background-color,border-color,box-shadow,opacity] cursor-pointer [&_[data-slot=tag-close]]:cursor-pointer opacity-50 cursor-not-allowed pointer-events-none',
    );
  });
});
