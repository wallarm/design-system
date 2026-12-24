// The scenarios of components/NotificationCenter/NotificationCenter.e2e.ts on the lab stories, under
// the same titles (R364). The visual ones are screenshots: `lab:a11y` and the look-parity tests
// check the look. "Should keep the header in place when the list scrolls" needs layout and a real
// wheel, so `lab:a11y` runs it (BROWSER_SCENARIOS).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './NotificationCenter.stories';

const trigger = () => screen.getByTestId('notification-center--trigger');
const content = () => screen.queryByTestId('notification-center--content');

const openInbox = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  await user.click(trigger());
  expect(content()).toBeVisible();
  return user;
};

// The tab just left leaves the page, so only the Read panel holds the panel test id.
const openReadTab = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('tab', { name: 'Read' }));
  await waitFor(() =>
    expect(screen.getAllByTestId('notification-center--tabs--content')).toHaveLength(1),
  );
};

describe('Interactions', () => {
  it('Should show read items when the Read tab is clicked', async () => {
    const user = await openInbox(Stories.Basic);
    await openReadTab(user);
    expect(screen.getByTestId('notification-center--tabs--content')).toHaveTextContent(
      'Node wallarm-node-2 is back online',
    );
  });

  it('Should close when an item is clicked', async () => {
    const user = await openInbox(Stories.Basic);
    await user.click(screen.getByTestId('notification-center--item-patch--title'));
    await waitFor(() => expect(content()).toBeNull());
  });

  it('Should clear the unread badge when Mark all as read is clicked', async () => {
    renderStory(Stories.Controlled);
    expect(trigger()).toHaveAccessibleName('Notifications, 1 unread');
    const user = userEvent.setup();
    await user.click(trigger());
    expect(content()).toBeVisible();
    const markAll = screen.getByTestId('notification-center--header-action');
    await user.click(markAll);
    expect(markAll).toBeDisabled();
    expect(trigger()).toHaveAccessibleName('Notifications');
  });
});

describe('Accessibility', () => {
  it('Should be named with the unread count via aria-label', () => {
    renderStory(Stories.Basic);
    expect(trigger()).toHaveAccessibleName('Notifications, 5 unread');
  });

  it('Should be openable via keyboard Enter key', async () => {
    renderStory(Stories.Basic);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    expect(content()).toBeVisible();
    expect(content()).toHaveAccessibleName('Notifications');
  });

  it('Should be navigable between tabs via ArrowRight key', async () => {
    const user = await openInbox(Stories.Basic);
    screen.getByRole('tab', { name: /New/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Read' })).toHaveFocus();
  });

  it('Should be closable via Escape with focus back on the bell', async () => {
    const user = await openInbox(Stories.Basic);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(content()).toBeNull());
    // Playwright's `toBeFocused` retries; the focus can come back after the content leaves.
    await waitFor(() => expect(trigger()).toHaveFocus());
  });
});
