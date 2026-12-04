// The scenarios of components/Drawer/Drawer.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../testing/labStory';
import * as Stories from './Drawer.stories';

const content = () => screen.queryByTestId('drawer--content');
const trigger = () => screen.getByTestId('drawer--trigger');
const open = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  expect(content()).toBeNull();
  await user.click(trigger());
  expect(content()).toBeVisible();
  return user;
};
const openByKeyboard = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  await user.tab();
  expect(trigger()).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(content()).toBeVisible();
  return user;
};
const closed = () => waitFor(() => expect(content()).toBeNull());

describe('Interactions', () => {
  it('Should open drawer when trigger button is clicked', async () => {
    await open(Stories.Basic);
  });

  it('Should close drawer when overlay is clicked', async () => {
    const user = await open(Stories.Basic);
    await user.click(screen.getByTestId('drawer--overlay'));
    await closed();
  });

  it('Should close drawer when close button is clicked', async () => {
    const user = await open(Stories.Scrollable);
    const drawer = within(screen.getByTestId('drawer--content'));
    await user.click(drawer.getByRole('button', { name: 'Close' }));
    await closed();
  });

  it('Should open nested drawer when nested trigger is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithNested);
    await user.click(screen.getByRole('button', { name: '1st level drawer' }));
    expect(screen.getByText('[Level 1] Main Drawer')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '2nd level drawer' }));
    expect(screen.getByText('[Level 2] Detail View')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be closed with focus returned to the trigger via Escape key', async () => {
    const user = await openByKeyboard(Stories.NonModal);
    await user.keyboard('{Escape}');
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it('Should be dismissed without refocusing the trigger via a click on the page', async () => {
    const user = await openByKeyboard(Stories.NonModal);
    await user.click(screen.getByTestId('lab'));
    await closed();
    expect(trigger()).not.toHaveFocus();
  });

  it('Should close drawer via Escape key', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('Should not close drawer via Escape key when closeOnEscape is false', async () => {
    const user = await open(Stories.NoClosableOnEsc);
    await user.keyboard('{Escape}');
    expect(content()).toBeVisible();
    expect(content()).toHaveAttribute('data-state', 'open');
  });
});
