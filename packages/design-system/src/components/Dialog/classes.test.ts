import { describe, expect, it } from '@rstest/core';

import { dialogContentClassNames, dialogPositionerClassNames } from './classes';

// The strings DialogPositioner.tsx and DialogContent.tsx wrote inline after the Drawer recipe.
describe('Dialog recipes', () => {
  it('dialogPositionerClassNames centres the panel', () => {
    expect(dialogPositionerClassNames).toBe(
      'fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0',
    );
  });

  it('dialogContentClassNames slides the panel up and pushes it back under a nested dialog', () => {
    expect(dialogContentClassNames).toBe(
      'flex flex-col min-h-0 slide-in-from-bottom-[25%] slide-out-to-bottom-[25%] origin-top data-[has-nested-same]:scale-[calc(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio)))] data-[has-nested-same]:-translate-y-[calc((var(--dialog-pushed-back-offset)/(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio))))*var(--nested-same-kind-count))] **:data-[slot=drawer-header]:pt-20 **:data-[slot=drawer-header]:pb-16 **:data-[slot=drawer-header]:px-24',
    );
  });
});
