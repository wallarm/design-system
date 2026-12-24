import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import {
  tabsListIndicatorVariants,
  tabsListScrollAreaClassNames,
  tabsListVariants,
  tabsScrollButtonVariants,
  tabsScrollGradientVariants,
} from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Tabs list recipes', () => {
  it('tabsListVariants is the same for both sizes', () => {
    const base = 'relative flex items-center px-24 gap-4 border-b-1 border-border-primary-light';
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

  it('the scroll button fades with the fade token on each side', () => {
    const base =
      'absolute top-0 bottom-0 flex items-center justify-center w-32 bg-white shadow-[0_-1px_0_0_inset_var(--color-slate-200)] transition-opacity duration-fade motion-reduce:transition-none cursor-pointer z-11';
    expectClassNames(
      tabsScrollButtonVariants({ side: 'left', visible: true }),
      `${base} left-0 opacity-100 pointer-events-auto`,
    );
    expectClassNames(
      tabsScrollButtonVariants({ side: 'left', visible: false }),
      `${base} left-0 opacity-0 pointer-events-none`,
    );
    expectClassNames(
      tabsScrollButtonVariants({ side: 'right', visible: true }),
      `${base} right-0 opacity-100 pointer-events-auto`,
    );
    expectClassNames(
      tabsScrollButtonVariants({ side: 'right', visible: false }),
      `${base} right-0 opacity-0 pointer-events-none`,
    );
  });

  it('the scroll gradient renders each side as before', () => {
    const base =
      'absolute top-0 bottom-2 w-8 from-white to-transparent bg-gradient-to-r pointer-events-none z-10';
    expectClassNames(
      tabsScrollGradientVariants({ side: 'left' }),
      `${base} right-[-8px] bg-gradient-to-r`,
    );
    expectClassNames(
      tabsScrollGradientVariants({ side: 'right' }),
      `${base} left-[-8px] bg-gradient-to-l`,
    );
  });

  it('the scroll area hides its scrollbar as before', () => {
    expectClassNames(
      tabsListScrollAreaClassNames,
      'overflow-x-auto scroll-smooth motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]',
    );
  });
});
