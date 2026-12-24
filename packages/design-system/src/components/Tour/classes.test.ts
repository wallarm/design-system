import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import {
  tourBodyVariants,
  tourContentVariants,
  tourFooterVariants,
  tourMediaVariants,
  tourPositionerVariants,
  tourProgressVariants,
  tourSpotlightVariants,
} from './classes';

// Pin the recipes; Oxfmt may reorder the tokens.
describe('Tour recipes', () => {
  it('tourContentVariants({ type: dialog })', () => {
    expectClassNames(
      tourContentVariants({ type: 'dialog' }),
      'relative z-50 flex flex-col overflow-clip focus-visible:outline-none w-[400px] motion-dialog origin-center items-center bg-bg-surface-2 text-text-primary border border-border-primary-light rounded-12 shadow-xl',
    );
  });
  it('tourContentVariants({ type: tooltip })', () => {
    expectClassNames(
      tourContentVariants({ type: 'tooltip' }),
      'relative z-50 flex flex-col overflow-clip focus-visible:outline-none motion-popup origin-(--transform-origin) min-w-[256px] max-w-[400px] items-start bg-component-tooltip-bg text-text-primary-alt rounded-16 shadow-md',
    );
  });
  it('tourMediaVariants({ type: dialog })', () => {
    expectClassNames(tourMediaVariants({ type: 'dialog' }), 'w-full overflow-clip shrink-0');
  });
  it('tourMediaVariants({ type: tooltip })', () => {
    expectClassNames(tourMediaVariants({ type: 'tooltip' }), 'w-full overflow-clip');
  });
  it('tourFooterVariants({ type: dialog, alignment: between })', () => {
    expectClassNames(
      tourFooterVariants({ type: 'dialog', alignment: 'between' }),
      'flex items-center w-full px-24 py-16 justify-between',
    );
  });
  it('tourFooterVariants({ type: tooltip, alignment: end })', () => {
    expectClassNames(
      tourFooterVariants({ type: 'tooltip', alignment: 'end' }),
      'flex items-center w-full px-16 pb-16 justify-end',
    );
  });
  it('tourProgressVariants({ type: dialog })', () => {
    expectClassNames(
      tourProgressVariants({ type: 'dialog' }),
      'font-sans font-normal tabular-nums text-sm leading-sm text-text-secondary',
    );
  });
  it('tourProgressVariants({ type: tooltip })', () => {
    expectClassNames(
      tourProgressVariants({ type: 'tooltip' }),
      'font-sans font-normal tabular-nums text-sm leading-sm text-text-secondary-alt',
    );
  });
  it('tourBodyVariants({ type: dialog })', () => {
    expectClassNames(
      tourBodyVariants({ type: 'dialog' }),
      'flex flex-col gap-2 py-12 outline-none w-full px-24',
    );
  });
  it('tourBodyVariants({ type: tooltip })', () => {
    expectClassNames(
      tourBodyVariants({ type: 'tooltip' }),
      'flex flex-col gap-2 py-12 outline-none pl-16 pr-48',
    );
  });
  it('tourSpotlightVariants({ shape: rect })', () => {
    expectClassNames(
      tourSpotlightVariants({ shape: 'rect' }),
      'border-2 border-border-strong-brand outline-[5px] outline-states-brand-pressed outline-offset-[3px] z-50 animate-pulse motion-reduce:animate-none transition-[top,left,width,height] duration-indicator ease-panel motion-reduce:transition-none pointer-events-none rounded-md',
    );
  });
  it('tourSpotlightVariants({ shape: circle })', () => {
    expectClassNames(
      tourSpotlightVariants({ shape: 'circle' }),
      'border-2 border-border-strong-brand outline-[5px] outline-states-brand-pressed outline-offset-[3px] z-50 animate-pulse motion-reduce:animate-none transition-[top,left,width,height] duration-indicator ease-panel motion-reduce:transition-none pointer-events-none rounded-full!',
    );
  });
  it('tourPositionerVariants({ type: dialog })', () => {
    expectClassNames(
      tourPositionerVariants({ type: 'dialog' }),
      'focus-visible:outline-none fixed inset-0 z-50 flex items-center justify-center',
    );
  });
  it('tourPositionerVariants({ type: tooltip })', () => {
    expectClassNames(
      tourPositionerVariants({ type: 'tooltip' }),
      'focus-visible:outline-none z-50',
    );
  });
});
