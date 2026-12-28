// The scenarios of components/FeedbackPulse/FeedbackPulse.e2e.ts on the lab stories, under the
// same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './FeedbackPulse.stories';

describe('Interactions', () => {
  it('Should reveal comment + Send when a score is selected', async () => {
    renderStory(Stories.Rating);
    await userEvent.click(screen.getByRole('radio', { name: '3' }));
    expect(screen.getByPlaceholderText('Tell us why? (optional)')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Send' }).closest('[inert]')).toBeNull();
  });

  it('Should show the confirmation when feedback is sent', async () => {
    renderStory(Stories.Playground);
    await userEvent.click(screen.getByRole('radio', { name: '4' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Thanks a lot! — Wallarm Team')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should move scale selection via arrow keys', async () => {
    renderStory(Stories.Rating);
    await userEvent.click(screen.getByRole('radio', { name: '3' }));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '4' })).toHaveAttribute('aria-checked', 'true');
  });

  it('Should be dismissible via the Escape key even when focus stays outside the card', async () => {
    renderStory(Stories.Playground);
    const trigger = screen.getByRole('button', { name: 'Show FeedbackPulse' });
    await userEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
