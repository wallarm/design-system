import { describe, expect, it } from '@rstest/core';

import { scrollAreaScrollbarThumbVariants, scrollAreaScrollbarVariants } from './classes';

// The strings ScrollAreaScrollbar.tsx rendered inline before the move (a pure move).
describe('ScrollArea recipes', () => {
  it('the scrollbar renders each orientation as before', () => {
    const base = 'z-30 bg-transparent rounded-8 transition-opacity overflow-hidden';
    expect(scrollAreaScrollbarVariants({ orientation: 'vertical' })).toBe(
      `${base} w-4 mr-3 my-auto`,
    );
    expect(scrollAreaScrollbarVariants({ orientation: 'horizontal' })).toBe(
      `${base} h-4 mb-3 mx-auto`,
    );
  });

  it('the thumb renders each orientation as before', () => {
    const base = 'bg-badge-slate-dark-alt opacity-0 transition-opacity';
    expect(scrollAreaScrollbarThumbVariants({ orientation: 'vertical' })).toBe(`${base} w-4`);
    expect(scrollAreaScrollbarThumbVariants({ orientation: 'horizontal' })).toBe(`${base} h-4`);
  });
});
