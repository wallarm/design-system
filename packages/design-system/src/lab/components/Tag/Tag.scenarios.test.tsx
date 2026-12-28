// The scenarios of components/Tag/Tag.e2e.ts on the lab stories, under the same titles. Selecting
// the label by double click needs a real selection, so it runs in `lab:a11y`.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Tag.stories';

describe('Interactions', () => {
  it('Should dismiss tag when close button is clicked', async () => {
    renderStory(Stories.Closable);
    const tag = screen.getByTestId('tag');
    expect(tag).toBeVisible();
    await userEvent.click(screen.getByTestId('tag--close'));
    expect(tag).not.toBeInTheDocument();
  });
});
