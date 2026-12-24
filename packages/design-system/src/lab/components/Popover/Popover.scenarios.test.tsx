// The scenarios of components/Popover/Popover.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Popover.stories';

const content = () => screen.queryByTestId('popover--content');
const open = async () => {
  const user = userEvent.setup();
  renderStory(Stories.Basic);
  expect(content()).toBeNull();
  await user.click(screen.getByTestId('popover--trigger'));
  expect(content()).toBeVisible();
  return user;
};
const closed = () => waitFor(() => expect(content()).toBeNull());

const hoverShared = async () => {
  const user = userEvent.setup();
  renderStory(Stories.WithTooltip);
  const trigger = screen.getByTestId('popover-tooltip-trigger');
  await user.hover(trigger);
  expect(await screen.findByTestId('with-tooltip-tooltip--content')).toBeVisible();
  return { user, trigger };
};

describe('Interactions', () => {
  it('Should open popover when trigger is clicked', async () => {
    await open();
  });

  it('Should close popover when trigger is clicked again', async () => {
    const user = await open();
    await user.click(screen.getByTestId('popover--trigger'));
    await closed();
  });

  it('Should close popover when clicking outside', async () => {
    const user = await open();
    await user.click(document.body);
    await closed();
  });

  it('Should show tooltip when a combined tooltip+popover trigger is hovered', async () => {
    await hoverShared();
  });

  it('Should hide tooltip and open popover when a combined tooltip+popover trigger is clicked', async () => {
    const { user, trigger } = await hoverShared();
    await user.click(trigger);
    expect(screen.getByTestId('with-tooltip-popover--content')).toBeVisible();
    await waitFor(() => expect(screen.queryByTestId('with-tooltip-tooltip--content')).toBeNull());
  });
});

describe('Accessibility', () => {
  it('Should close popover via Escape key', async () => {
    const user = await open();
    await user.keyboard('{Escape}');
    await closed();
  });
});
