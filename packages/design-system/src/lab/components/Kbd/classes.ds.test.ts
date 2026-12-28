// The DS oracle: components/Kbd/classes.test.ts, unchanged but for the import lines. The twin is the
// DS Kbd, so these are the strings it draws with.
import { describe, it } from '@rstest/core';

import { kbdVariants } from '../../../components/Kbd/classes';
import { expectClassNames } from '../../../testUtils/expectClassNames';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Kbd recipes', () => {
  it('kbdVariants({ size: xsmall })', () => {
    expectClassNames(
      kbdVariants({ size: 'xsmall' }),
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-16 min-w-20 p-2',
    );
  });
  it('kbdVariants({ size: small })', () => {
    expectClassNames(
      kbdVariants({ size: 'small' }),
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-20 min-w-20 p-4',
    );
  });
  it('kbdVariants({ size: medium })', () => {
    expectClassNames(
      kbdVariants({ size: 'medium' }),
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-24 min-w-24 p-6',
    );
  });
});
