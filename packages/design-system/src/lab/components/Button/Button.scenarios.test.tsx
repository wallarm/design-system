// The scenarios of components/Button/Button.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Button.stories';

describe('Interactions', () => {
  it('Should be clickable when enabled', async () => {
    renderStory(Stories.Basic);
    const button = screen.getByTestId('button');
    expect(button).toBeVisible();
    await userEvent.click(button);
    expect(button).toHaveFocus();
  });
});
