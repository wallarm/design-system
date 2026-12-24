import { describe, expect, it } from '@rstest/core';

import { dialogContentClassNames, dialogPositionerClassNames } from './classes';

// The strings DialogPositioner.tsx and DialogContent.tsx wrote inline after the Drawer recipe.
describe('Dialog recipes', () => {
  it('dialogPositionerClassNames centres the panel', () => {
    expect(dialogPositionerClassNames).toBe(
      'fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0',
    );
  });

  it('enters from the centre and compensates the nested push-back origin', () => {
    expect(dialogContentClassNames).toContain('motion-dialog origin-center');
    expect(dialogContentClassNames).toContain('-(1-var(--ds-push-scale))*50%');
    expect(dialogContentClassNames).toContain(
      'motion-safe:data-[has-nested-same]:scale-(--ds-push-scale)',
    );
    expect(dialogContentClassNames).not.toMatch(/animate-|slide-|origin-top/);
  });
});
