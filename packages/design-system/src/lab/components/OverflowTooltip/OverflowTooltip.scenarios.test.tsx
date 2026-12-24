// The scenarios of components/OverflowTooltip/OverflowTooltip.e2e.ts on the lab stories, under the
// same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './OverflowTooltip.stories';

const hoverFirst = async (story: unknown) => {
  renderStory(story);
  await userEvent.setup({ delay: null }).hover(screen.getByText('Short text'));
  await runFor(500);
};

describe('Interactions', () => {
  withFakeTimers();

  it('Should show tooltip when force tooltip is enabled', async () => {
    await hoverFirst(Stories.ForceTooltip);
    expect(screen.getByRole('tooltip')).toBeVisible();
  });

  it('Should not show tooltip when non-overflowing text is hovered', async () => {
    await hoverFirst(Stories.AutoDetection);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
