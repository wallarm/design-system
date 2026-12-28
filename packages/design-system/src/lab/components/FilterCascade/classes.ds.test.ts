// The DS oracle: components/FilterCascade/classes.test.ts, unchanged but for the import lines. The twin's parts
// draw with these DS recipes (FilterCascadeContent, FilterCascadeLevel import them), so the strings stay pinned here too.
import { describe, expect, it } from '@rstest/core';

import {
  filterCascadeCheckboxItemClassNames,
  filterCascadeEmptyClassNames,
  filterCascadeErrorClassNames,
  filterCascadeItemClassNames,
  filterCascadePanelClassNames,
  filterCascadePositionerClassNames,
  filterCascadeSectionClassNames,
  filterCascadeSkeletonClassNames,
} from '../../../components/FilterCascade/classes';

// The strings the FilterCascade parts wrote inline before the move (a pure move).
describe('FilterCascade recipes', () => {
  it('filterCascadePanelClassNames is the 320px level panel', () => {
    expect(filterCascadePanelClassNames).toBe(
      'flex w-320 shrink-0 flex-col gap-1 overflow-y-auto overscroll-none max-h-[min(400px,var(--available-height))] rounded-12 border border-border-primary-light bg-bg-surface-2 p-8 shadow-md not-first:-ml-4',
    );
  });

  it('filterCascadeItemClassNames follows the menu item recipe', () => {
    expect(filterCascadeItemClassNames).toBe(
      'items-start gap-4 data-[state=checked]:bg-states-primary-active',
    );
  });

  it('filterCascadeCheckboxItemClassNames follows the menu item recipe', () => {
    expect(filterCascadeCheckboxItemClassNames).toBe(
      'w-full text-left focus-visible:bg-states-primary-hover data-[state=checked]:bg-states-primary-active',
    );
  });

  it('the status rows', () => {
    expect(filterCascadeEmptyClassNames).toBe('px-8 py-10 text-center text-sm text-text-secondary');
    expect(filterCascadeSkeletonClassNames).toBe('flex items-center gap-8 px-8 py-8');
    expect(filterCascadeErrorClassNames).toBe(
      'flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary',
    );
  });

  it('filterCascadeSectionClassNames draws the divider above the section', () => {
    expect(filterCascadeSectionClassNames).toBe(
      'flex flex-col gap-1 before:mx-8 before:my-4 before:h-px before:bg-border-primary',
    );
  });

  it('filterCascadePositionerClassNames strips the menu surface off the content', () => {
    expect(filterCascadePositionerClassNames).toBe(
      'overflow-visible rounded-none border-0 bg-transparent p-0 shadow-none',
    );
  });
});
