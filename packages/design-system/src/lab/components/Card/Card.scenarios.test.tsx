// The scenarios of components/Card/Card.e2e.ts on the lab stories, under the same titles. The
// screenshot ones (View, Hover / Focus state) are left out by the scenario reader.
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Card.stories';

describe('Interactive States', () => {
  it('Focus via Tab - card is focused', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(screen.getAllByTestId('card')[0]).toHaveFocus();
  });

  it('No tabindex on non-interactive card', async () => {
    renderStory(Stories.VariousContent);
    // The CodeSnippet in the story settles its highlighting after mount.
    await act(async () => undefined);
    expect(screen.getAllByTestId('card')[0]).not.toHaveAttribute('tabindex');
  });
});

describe('Click Isolation', () => {
  it('Button click - does not trigger card click', async () => {
    renderStory(Stories.Basic);
    const card = screen.getByTestId('card');
    expect(card).toHaveAttribute('data-last-click', 'none');
    await userEvent.click(within(card).getByRole('button', { name: 'Button' }));
    expect(card).toHaveAttribute('data-last-click', 'button');
  });

  it('Card area click - triggers card click', async () => {
    renderStory(Stories.Basic);
    const card = screen.getByTestId('card');
    expect(card).toHaveAttribute('data-last-click', 'none');
    await userEvent.click(within(card).getByTestId('card--content'));
    expect(card).toHaveAttribute('data-last-click', 'card');
  });
});

describe('Disabled State', () => {
  it('Disabled cards - aria-disabled present', () => {
    renderStory(Stories.Variants);
    const cards = screen.getAllByTestId('disabled-card');
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card).toHaveAttribute('aria-disabled', 'true');
  });

  // jsdom has no Tailwind stylesheet, so the class that sets the CSS stands in for it.
  it('Disabled card - pointer events none', () => {
    renderStory(Stories.Variants);
    expect(screen.getAllByTestId('disabled-card')[0]).toHaveClass('pointer-events-none');
  });
});
