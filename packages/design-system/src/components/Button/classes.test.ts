import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { buttonVariants } from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Button recipes', () => {
  it('buttonVariants({ variant: primary, color: brand })', () => {
    expectClassNames(
      buttonVariants({ variant: 'primary', color: 'brand' }),
      'not-focus:shadow-xs focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand bg-bg-fill-brand text-text-primary-alt overlay hover:not-disabled:overlay-states-on-fill-hover active:not-disabled:overlay-states-on-fill-pressed disabled:overlay-states-on-fill-disabled',
    );
  });
  it('buttonVariants({ variant: ghost, color: neutral })', () => {
    expectClassNames(
      buttonVariants({ variant: 'ghost', color: 'neutral' }),
      'text-text-primary disabled:opacity-50 focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary bg-transparent border-1 border-transparent hover:not-disabled:bg-states-primary-hover active:not-disabled:bg-states-primary-pressed focus-visible:border-border-primary data-[focus=true]:border-border-primary data-[state=open]:bg-states-primary-hover data-[state=open]:ring-0 data-[state=open]:border-transparent',
    );
  });
  it('buttonVariants({ variant: secondary, color: neutral-alt })', () => {
    expectClassNames(
      buttonVariants({ variant: 'secondary', color: 'neutral-alt' }),
      'text-text-primary-alt disabled:opacity-50 focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary bg-states-primary-alt-default-alt hover:bg-states-primary-alt-hover active:bg-states-primary-alt-pressed',
    );
  });
  it('buttonVariants({ variant: outline, color: destructive })', () => {
    expectClassNames(
      buttonVariants({ variant: 'outline', color: 'destructive' }),
      'not-focus:shadow-xs focus-visible:ring-focus-destructive data-[focus=true]:ring-focus-destructive border-1 border-border-danger bg-component-outline-button-bg text-text-danger overlay hover:not-disabled:overlay-states-danger-hover active:not-disabled:overlay-states-danger-pressed disabled:opacity-50',
    );
  });
});
