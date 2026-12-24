// The scenarios of components/Banner/Banner.e2e.ts on the lab stories, under the same titles. The
// screenshot ones are the look: Banner.test.tsx (lookParity) and `lab:a11y`.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Banner.stories';

describe('Inline Link', () => {
  it('Inline link is rendered and clickable', async () => {
    renderStory(Stories.WithInlineLink);
    const link = screen.getByTestId('banner--link');
    expect(screen.getByTestId('banner')).toHaveAttribute('data-variant', 'warning');
    expect(link).toBeVisible();
    expect(link).toHaveAccessibleName('Learn more');
    await userEvent.click(link);
  });
});

describe('Close Button', () => {
  it('Close button - clicked dismisses banner', async () => {
    renderStory(Stories.Closable);
    expect(screen.getByTestId('banner')).toHaveAttribute('data-variant', 'primary');
    await userEvent.click(screen.getByTestId('banner--close'));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('banner-show')).toBeVisible();
  });

  it('Close button - keyboard accessible', async () => {
    renderStory(Stories.Closable);
    const close = screen.getByTestId('banner--close');
    close.focus();
    expect(close).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Actions', () => {
  it('Action buttons are clickable', async () => {
    renderStory(Stories.WithActions);
    expect(screen.getByTestId('banner')).toHaveAttribute('data-variant', 'destructive');
    const renew = screen.getByTestId('banner-renew');
    expect(renew).toBeEnabled();
    await userEvent.click(renew);
  });
});
