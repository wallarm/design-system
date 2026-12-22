import { describe, expect, it } from '@rstest/core';

import {
  tourBodyVariants,
  tourContentVariants,
  tourFooterVariants,
  tourMediaVariants,
  tourPositionerVariants,
  tourProgressVariants,
  tourSpotlightVariants,
} from './classes';

// The strings the Tour part files rendered inline before the move (a pure move).
describe('Tour recipes', () => {
  it('tourContentVariants({ type: dialog })', () => {
    expect(tourContentVariants({ type: 'dialog' })).toBe(
      'relative z-50 flex flex-col overflow-clip focus-visible:outline-none w-[400px] items-center bg-bg-surface-2 text-text-primary border border-border-primary-light rounded-12 shadow-xl',
    );
  });
  it('tourContentVariants({ type: tooltip })', () => {
    expect(tourContentVariants({ type: 'tooltip' })).toBe(
      'relative z-50 flex flex-col overflow-clip focus-visible:outline-none min-w-[256px] max-w-[400px] items-start bg-component-tooltip-bg text-text-primary-alt rounded-16 shadow-md',
    );
  });
  it('tourMediaVariants({ type: dialog })', () => {
    expect(tourMediaVariants({ type: 'dialog' })).toBe('w-full overflow-clip shrink-0');
  });
  it('tourMediaVariants({ type: tooltip })', () => {
    expect(tourMediaVariants({ type: 'tooltip' })).toBe('w-full overflow-clip');
  });
  it('tourFooterVariants({ type: dialog, alignment: between })', () => {
    expect(tourFooterVariants({ type: 'dialog', alignment: 'between' })).toBe(
      'flex items-center w-full px-24 py-16 justify-between',
    );
  });
  it('tourFooterVariants({ type: tooltip, alignment: end })', () => {
    expect(tourFooterVariants({ type: 'tooltip', alignment: 'end' })).toBe(
      'flex items-center w-full px-16 pb-16 justify-end',
    );
  });
  it('tourProgressVariants({ type: dialog })', () => {
    expect(tourProgressVariants({ type: 'dialog' })).toBe(
      'font-sans font-regular text-sm leading-sm text-text-secondary',
    );
  });
  it('tourProgressVariants({ type: tooltip })', () => {
    expect(tourProgressVariants({ type: 'tooltip' })).toBe(
      'font-sans font-regular text-sm leading-sm text-text-secondary-alt',
    );
  });
  it('tourBodyVariants({ type: dialog })', () => {
    expect(tourBodyVariants({ type: 'dialog' })).toBe(
      'flex flex-col gap-2 py-12 outline-none w-full px-24',
    );
  });
  it('tourBodyVariants({ type: tooltip })', () => {
    expect(tourBodyVariants({ type: 'tooltip' })).toBe(
      'flex flex-col gap-2 py-12 outline-none pl-16 pr-48',
    );
  });
  it('tourSpotlightVariants({ shape: rect })', () => {
    expect(tourSpotlightVariants({ shape: 'rect' })).toBe(
      'border-2 border-border-strong-brand outline-[5px] outline-states-brand-pressed outline-offset-[3px] z-50 animate-pulse pointer-events-none rounded-md',
    );
  });
  it('tourSpotlightVariants({ shape: circle })', () => {
    expect(tourSpotlightVariants({ shape: 'circle' })).toBe(
      'border-2 border-border-strong-brand outline-[5px] outline-states-brand-pressed outline-offset-[3px] z-50 animate-pulse pointer-events-none rounded-full!',
    );
  });
  it('tourPositionerVariants({ type: dialog })', () => {
    expect(tourPositionerVariants({ type: 'dialog' })).toBe(
      'focus-visible:outline-none fixed inset-0 z-50 flex items-center justify-center',
    );
  });
  it('tourPositionerVariants({ type: tooltip })', () => {
    expect(tourPositionerVariants({ type: 'tooltip' })).toBe('focus-visible:outline-none z-50');
  });
});
