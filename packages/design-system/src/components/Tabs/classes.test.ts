import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { tabsListIndicatorVariants, tabsListVariants } from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Tabs list recipes', () => {
  it('tabsListVariants is the same for both sizes', () => {
    const base = 'relative flex items-center px-24 gap-4';
    expectClassNames(tabsListVariants(), base);
    expectClassNames(tabsListVariants({ size: 'medium' }), base);
    expectClassNames(tabsListVariants({ size: 'small' }), base);
  });

  it('the indicator sets the zag transition variables from the motion tokens', () => {
    const base =
      'bottom-[-1px] h-2 left-(--left) w-(--width) [--transition-duration:var(--transition-duration-panel)] [--transition-timing-function:var(--ease-panel)] motion-reduce:[--transition-duration:0ms]';
    expectClassNames(
      tabsListIndicatorVariants({ variant: 'default' }),
      `${base} bg-border-strong-brand`,
    );
    expectClassNames(
      tabsListIndicatorVariants({ variant: 'grayscale' }),
      `${base} bg-border-strong-primary`,
    );
  });
});
