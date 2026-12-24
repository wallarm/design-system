// The scenarios of components/Dialog/Dialog.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Dialog.stories';

const content = () => screen.queryByTestId('dialog--content');
const open = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  expect(content()).toBeNull();
  await user.click(screen.getByTestId('dialog--trigger'));
  expect(content()).toBeVisible();
  return user;
};
const closed = () => waitFor(() => expect(content()).toBeNull());

describe('Interactions', () => {
  it('Should open dialog when trigger button is clicked', async () => {
    await open(Stories.Basic);
  });

  it('Should close dialog when overlay is clicked', async () => {
    const user = await open(Stories.Basic);
    await user.click(screen.getByTestId('dialog--overlay'));
    await closed();
  });

  it('Should close dialog when close button is clicked', async () => {
    const user = await open(Stories.Scrollable);
    const dialog = within(screen.getByTestId('dialog--content'));
    await user.click(dialog.getByRole('button', { name: 'Close' }));
    await closed();
  });

  it('Should open nested dialog when nested trigger is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithNested);
    await user.click(screen.getByRole('button', { name: '1st level dialog' }));
    expect(screen.getByText('[Level 1] Main Dialog')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '2nd level dialog' }));
    expect(screen.getByText('[Level 2] Detail View')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should close dialog via Escape key', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('Should not close dialog via Escape key when closeOnEscape is false', async () => {
    const user = await open(Stories.NoClosableOnEsc);
    await user.keyboard('{Escape}');
    expect(content()).toBeVisible();
    expect(content()).toHaveAttribute('data-state', 'open');
  });
});
