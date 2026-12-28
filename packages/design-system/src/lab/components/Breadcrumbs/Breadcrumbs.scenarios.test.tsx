// The scenarios of components/Breadcrumbs/Breadcrumbs.e2e.ts on the lab stories, under the same
// titles (its Visual block is screenshots only).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Breadcrumbs.stories';

describe('Interactions', () => {
  it('Should expand truncated breadcrumbs when ellipsis is clicked', async () => {
    renderStory(Stories.WithTruncation);
    const ellipsis = screen.getByRole('button', { name: 'Show more breadcrumbs' });
    expect(ellipsis).toBeVisible();

    await userEvent.click(ellipsis);

    expect(screen.getByText('Level 2')).toBeVisible();
    expect(screen.getByText('Level 3')).toBeVisible();
    expect(ellipsis).not.toBeInTheDocument();
  });

  it('Should navigate breadcrumb links correctly', () => {
    renderStory(Stories.Basic);
    const trail = within(screen.getByTestId('breadcrumbs'));
    expect(trail.getByText('Home').closest('a')).toHaveAttribute('href', '#home');
    expect(trail.getByText('Products').closest('a')).toHaveAttribute('href', '#products');
  });
});
