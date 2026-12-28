// The Behavior scenarios of components/FilterCascade/FilterCascade.e2e.ts on the lab stories, under
// the same titles (R364). The Visual ones are screenshots (`dsScenarios` skips them); their look is
// FilterCascade.test.tsx's lookParity against the DS stories.
// DS bugs kept fixed, asserted as fixed (MIGRATION.md):
// - 'Should clear the path with the ✕' also checks the focus stays on the trigger: DS drops it to
//   the page (`filter-cascade-api` #12).
import { describe, expect, it } from '@rstest/core';
import { act, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './FilterCascade.stories';

const byId = (id: string) => screen.getByTestId(id);

describe('Behavior', () => {
  it('Should pick an application with the keyboard', async () => {
    renderStory(Stories.ScopeFilter);
    await userEvent.click(byId('filter-cascade-scope--trigger'));
    // The search has the caret; ↓ hands the list over.
    expect(screen.getByRole('textbox', { name: 'Search Scope' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}'); // Organization only
    await userEvent.keyboard('{ArrowDown}'); // Production US — its applications start loading
    expect(await screen.findByText('mobile-gateway', {}, { timeout: 2000 })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}'); // Deployment level
    await userEvent.keyboard('{ArrowDown}'); // api
    await userEvent.keyboard('{Enter}');
    expect(byId('filter-cascade-scope--trigger')).toHaveAccessibleName(
      'Scope, Production US › api',
    );
  });

  it('Should open the path tooltip at the trigger', async () => {
    // jsdom has no layout: the geometry is the lab Tooltip's own; here, that it is anchored on the
    // control (DS anchors it by the control's id) and reads the whole path.
    renderStory(Stories.Picked);
    const trigger = byId('filter-cascade-picked--trigger');
    await act(() => new Promise(resolve => setTimeout(resolve)));
    await userEvent.hover(trigger);
    const tooltip = await screen.findByText(
      'Scope — production-eu-central-1-cluster › checkout-api',
      {},
      { timeout: 2000 },
    );
    expect(tooltip).toBeInTheDocument();
    expect(byId('filter-cascade-picked--control')).toHaveAttribute('aria-describedby');
  });

  it('Should clear the path with the ✕', async () => {
    renderStory(Stories.ScopeFilter);
    await userEvent.click(byId('filter-cascade-scope--trigger'));
    await userEvent.hover(screen.getByText('Production US'));
    await userEvent.click(await screen.findByText('Deployment level'));
    await userEvent.click(screen.getByRole('button', { name: 'Clear Scope' }));
    expect(byId('filter-cascade-scope--trigger')).toHaveAccessibleName('Scope');
    expect(byId('filter-cascade-scope--trigger')).toHaveFocus();
  });
});
