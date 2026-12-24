// The DS oracle: components/Kbd/classes.test.ts, unchanged but for the import line. The twin is the
// DS Kbd, so these are the strings it draws with.
import { describe, expect, it } from '@rstest/core';

import { kbdVariants } from '../../../components/Kbd/classes';

// The strings Kbd.tsx rendered inline before the move (a pure move).
describe('Kbd recipes', () => {
  it('kbdVariants({ size: xsmall })', () => {
    expect(kbdVariants({ size: 'xsmall' })).toBe(
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-16 min-w-20 p-2',
    );
  });
  it('kbdVariants({ size: small })', () => {
    expect(kbdVariants({ size: 'small' })).toBe(
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-20 min-w-20 p-4',
    );
  });
  it('kbdVariants({ size: medium })', () => {
    expect(kbdVariants({ size: 'medium' })).toBe(
      'inline-flex items-center justify-center gap-1 w-fit border border-component-border-hotkey rounded-4 bg-bg-surface-2 font-sans font-medium text-text-primary text-xs pointer-events-none select-none h-24 min-w-24 p-6',
    );
  });
});
