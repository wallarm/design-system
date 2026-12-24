// The scenarios of components/Tooltip/Tooltip.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Tooltip.stories';

const content = () => screen.queryByTestId('tooltip--content');
const hover = async () => {
  const user = userEvent.setup();
  renderStory(Stories.Basic);
  expect(content()).toBeNull();
  await user.hover(screen.getByTestId('tooltip--trigger'));
  expect(await screen.findByTestId('tooltip--content')).toBeVisible();
  return user;
};

describe('Interactions', () => {
  it('Should show tooltip when trigger is hovered', async () => {
    await hover();
    expect(content()).toHaveTextContent(/^Right$/);
  });

  it('Should hide tooltip when mouse leaves trigger', async () => {
    const user = await hover();
    await user.unhover(screen.getByTestId('tooltip--trigger'));
    await waitFor(() => expect(content()).toBeNull());
  });
});
