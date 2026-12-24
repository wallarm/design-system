// The scenarios of components/Tree/Tree.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Tree.stories';

const args = { 'data-testid': 'tree' };

describe('Interactions', () => {
  it('Should expand collapsed item when header is clicked', async () => {
    renderStory(Stories.Collapsible, args);
    const content = screen.getAllByTestId('tree--content')[1];
    expect(content).toHaveAttribute('data-state', 'closed');
    await userEvent.click(
      within(defined(screen.getAllByTestId('tree--header')[1], 'the second header')).getByRole(
        'button',
      ),
    );
    expect(content).toHaveAttribute('data-state', 'open');
  });

  it('Should collapse expanded item on second click', async () => {
    renderStory(Stories.Collapsible, args);
    const content = screen.getAllByTestId('tree--content')[0];
    expect(content).toHaveAttribute('data-state', 'open');
    await userEvent.click(
      within(defined(screen.getAllByTestId('tree--header')[0], 'the first header')).getByRole(
        'button',
      ),
    );
    expect(content).toHaveAttribute('data-state', 'closed');
  });
});

describe('Accessibility', () => {
  it('Should render an item for each tree node', () => {
    renderStory(Stories.Basic, args);
    expect(screen.getAllByTestId('tree--item')).toHaveLength(3);
  });

  it('Should toggle via keyboard when header is focused', async () => {
    renderStory(Stories.Collapsible, args);
    const content = screen.getAllByTestId('tree--content')[1];
    expect(content).toHaveAttribute('data-state', 'closed');
    within(defined(screen.getAllByTestId('tree--header')[1], 'the second header'))
      .getByRole('button')
      .focus();
    await userEvent.keyboard('{Enter}');
    expect(content).toHaveAttribute('data-state', 'open');
  });
});
