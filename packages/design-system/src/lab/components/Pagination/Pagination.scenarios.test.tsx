// The scenarios of components/Pagination/Pagination.e2e.ts on the lab stories, under the same
// titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Pagination.stories';

describe('Interactions', () => {
  it('Should navigate to next page when Next button is clicked', async () => {
    renderStory(Stories.Playground);
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByRole('button', { name: /page 2/i })).toHaveAttribute('aria-current', 'page');
  });

  it('Should disable Previous button when on the first page', () => {
    renderStory(Stories.Playground);
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });

  it('Should change the page size when a new option is selected', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Playground);
    const pageSize = screen.getByRole('combobox', { name: /rows per page/i });
    await user.click(pageSize);
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(pageSize).toHaveTextContent('50');
  });
});

describe('Accessibility', () => {
  it('Should be navigable via navigation landmark', () => {
    renderStory(Stories.Full);
    expect(screen.getByRole('navigation', { name: 'Search results' })).toBeVisible();
  });
});
