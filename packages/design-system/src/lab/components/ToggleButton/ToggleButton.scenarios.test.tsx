// The scenarios of components/ToggleButton/ToggleButton.e2e.ts on the lab stories, under the same
// titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './ToggleButton.stories';

const button = () => screen.getByTestId('toggle-button');

describe('Interactions', () => {
  it('Should toggle active state when clicked', async () => {
    renderStory(Stories.Basic);
    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    expect(button().className).toContain('overlay-states-brand-active');
    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(button().className).not.toContain('overlay-states-brand-active');
  });

  it('Should show focus ring when focused', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(button()).toHaveFocus();
    expect(button().className).toContain('focus-visible:ring-3');
  });
});
