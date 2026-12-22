import { describe, expect, it } from '@rstest/core';

import {
  tabsListIndicatorVariants,
  tabsListScrollAreaClassNames,
  tabsListVariants,
  tabsScrollButtonVariants,
  tabsScrollGradientVariants,
} from './classes';

// The strings the TabsList files rendered inline before the move (a pure move).
describe('Tabs list recipes', () => {
  it('tabsListVariants is the same for both sizes', () => {
    const base = 'relative flex items-center px-24 gap-4 border-b-1 border-border-primary-light';
    expect(tabsListVariants()).toBe(base);
    expect(tabsListVariants({ size: 'medium' })).toBe(base);
    expect(tabsListVariants({ size: 'small' })).toBe(base);
  });

  it('the indicator renders each variant as before', () => {
    const base = 'bottom-[-1px] h-2 left-(--left) w-(--width)';
    expect(tabsListIndicatorVariants({ variant: 'default' })).toBe(
      `${base} bg-border-strong-brand`,
    );
    expect(tabsListIndicatorVariants({ variant: 'grayscale' })).toBe(
      `${base} bg-border-strong-primary`,
    );
  });

  it('the scroll button renders each side and visibility as before', () => {
    const base =
      'absolute top-0 bottom-0 flex items-center justify-center w-32 bg-white shadow-[0_-1px_0_0_inset_var(--color-slate-200)] transition-opacity duration-200 cursor-pointer z-11';
    expect(tabsScrollButtonVariants({ side: 'left', visible: true })).toBe(
      `${base} left-0 opacity-100 pointer-events-auto`,
    );
    expect(tabsScrollButtonVariants({ side: 'left', visible: false })).toBe(
      `${base} left-0 opacity-0 pointer-events-none`,
    );
    expect(tabsScrollButtonVariants({ side: 'right', visible: true })).toBe(
      `${base} right-0 opacity-100 pointer-events-auto`,
    );
    expect(tabsScrollButtonVariants({ side: 'right', visible: false })).toBe(
      `${base} right-0 opacity-0 pointer-events-none`,
    );
  });

  it('the scroll gradient renders each side as before', () => {
    const base =
      'absolute top-0 bottom-2 w-8 from-white to-transparent bg-gradient-to-r pointer-events-none z-10';
    expect(tabsScrollGradientVariants({ side: 'left' })).toBe(
      `${base} right-[-8px] bg-gradient-to-r`,
    );
    expect(tabsScrollGradientVariants({ side: 'right' })).toBe(
      `${base} left-[-8px] bg-gradient-to-l`,
    );
  });

  it('the scroll area hides its scrollbar as before', () => {
    expect(tabsListScrollAreaClassNames).toBe(
      'overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]',
    );
  });
});
