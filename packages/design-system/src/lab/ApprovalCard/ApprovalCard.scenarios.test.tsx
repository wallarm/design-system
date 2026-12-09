// The scenarios of components/ApprovalCard/ApprovalCard.e2e.ts on the lab stories, under the same
// titles (R364). jsdom has no pixels: the visual ones check what the screenshot shows (caption,
// surface, parts, status row); `lab:a11y` checks the look. Allow Once Menu starts closed in the lab
// (overlays closed by default), so its visual scenario opens it first.
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../testing/labStory';
import * as Stories from './ApprovalCard.stories';

const pending = () => {
  expect(screen.getByTestId('approval-card--caption')).toHaveTextContent('Requires your approval');
  expect(screen.getByTestId('approval-card--surface')).toBeVisible();
  expect(screen.queryByTestId('approval-card--status')).toBeNull();
};

describe('Visual', () => {
  it('Should render pending state correctly', () => {
    renderStory(Stories.Pending);
    pending();
    expect(screen.getByTestId('approval-card--content')).toHaveTextContent(
      'Add 203.0.113.42 to the denylist on all applications',
    );
    const actions = screen.getByTestId('approval-card--actions');
    expect(within(actions).getByRole('group')).toHaveAttribute('data-slot', 'split-button');
    expect(within(actions).getByRole('button', { name: 'Reject' })).toBeEnabled();
  });

  it('Should render an agent requester correctly', () => {
    renderStory(Stories.WithRequester);
    pending();
    const content = screen.getByTestId('approval-card--content');
    expect(content.firstElementChild).toBe(screen.getByTestId('approval-card-requester'));
    expect(content).toHaveTextContent('False Positive Analyzer');
  });

  it('Should render long text wrapped correctly', () => {
    renderStory(Stories.PendingLongText);
    pending();
    expect(screen.getByTestId('approval-card--content')).toHaveClass('break-words');
  });

  it('Should render with code snippet correctly', async () => {
    renderStory(Stories.PendingWithCodeSnippet);
    // The snippet measures itself after mount.
    await act(() => Promise.resolve());
    pending();
    expect(screen.getByTestId('approval-card--content')).toHaveTextContent(
      'wallarm-cli rules disable --id 4021 --app payments-api',
    );
  });

  it.each([
    ['approved', Stories.Approved, 'Approved'],
    ['rejected', Stories.Rejected, 'Denylist change rejected'],
  ] as const)('Should render %s state correctly', (_, story, text) => {
    renderStory(story);
    expect(screen.getByTestId('approval-card--caption')).toBeVisible();
    expect(screen.getByTestId('approval-card--status')).toHaveTextContent(text);
    expect(screen.queryByTestId('approval-card--surface')).toBeNull();
  });

  it('Should render open Allow once menu correctly', async () => {
    renderStory(Stories.AllowOnceMenu);
    await userEvent.click(screen.getByTestId('approval-card-more'));
    expect(screen.getByTestId('approval-card-allow-once')).toBeVisible();
  });
});

describe('Interactions', () => {
  it('Should open Allow once menu when chevron is clicked', async () => {
    renderStory(Stories.Pending);
    const trigger = screen.getByTestId('approval-card-more');
    expect(screen.queryByTestId('approval-card-allow-once')).toBeNull();
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('approval-card-allow-once')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be named by its caption via group role', () => {
    renderStory(Stories.Pending);
    expect(screen.getByRole('group', { name: 'Requires your approval' })).toBe(
      screen.getByTestId('approval-card'),
    );
  });

  it('Should be announced as resolved via status role', () => {
    renderStory(Stories.Approved);
    expect(screen.getByRole('status')).toHaveTextContent('Approved');
  });
});
