import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { scrollAreaScrollbarThumbVariants, scrollAreaScrollbarVariants } from './classes';

// Keep geometry and motion tokens pinned; Oxfmt may reorder the tokens.
describe('ScrollArea recipes', () => {
  it('the scrollbar renders each orientation as before', () => {
    const base =
      'z-30 bg-transparent rounded-8 transition-opacity duration-fade ease-out overflow-hidden';
    expectClassNames(
      scrollAreaScrollbarVariants({ orientation: 'vertical' }),
      `${base} w-4 mr-3 my-auto`,
    );
    expectClassNames(
      scrollAreaScrollbarVariants({ orientation: 'horizontal' }),
      `${base} h-4 mb-3 mx-auto`,
    );
  });

  it('the thumb renders each orientation as before', () => {
    const base =
      'bg-badge-slate-dark-alt opacity-0 transition-opacity duration-slow ease-out data-hover:duration-fade';
    expectClassNames(scrollAreaScrollbarThumbVariants({ orientation: 'vertical' }), `${base} w-4`);
    expectClassNames(
      scrollAreaScrollbarThumbVariants({ orientation: 'horizontal' }),
      `${base} h-4`,
    );
  });
});
