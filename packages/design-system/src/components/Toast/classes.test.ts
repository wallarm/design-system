import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { toastVariants } from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Toast recipes', () => {
  it('toastVariants renders each layout as before', () => {
    const base =
      'group relative flex min-w-[256px] max-w-[560px] items-start gap-12 rounded-16 bg-component-toast-bg text-text-primary-alt p-12 pl-16 shadow-lg transition-all';
    expectClassNames(toastVariants(), `${base} flex-row items-center`);
    expectClassNames(toastVariants({ variant: 'simple' }), `${base} flex-row items-center`);
    expectClassNames(toastVariants({ variant: 'extended' }), `${base} flex-col`);
  });
});
