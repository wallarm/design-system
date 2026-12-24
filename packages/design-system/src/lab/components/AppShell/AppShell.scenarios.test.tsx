// The scenarios of components/AppShell/AppShell.e2e.ts on the lab stories, under the same titles.
// The visual ones are screenshots: `lab:a11y` and the look-parity tests check the look. The slide
// and the track width need layout, so `lab:a11y` runs them in a browser (scripts/lab-a11y).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './AppShell.stories';

const aside = () => screen.getByTestId('app-shell--aside');
const toggle = () => screen.getByRole('button', { name: 'Ask Wally' });
// The story's router renders its tree a tick after mount.
const mounted = () => screen.findByTestId('app-shell--aside');

describe('AppShell', () => {
  it('Should keep aside content when the header toggle closes and reopens it', async () => {
    renderStory(Stories.WithAside, { ambient: true });
    await mounted();
    const message = within(aside()).getByRole('textbox', { name: 'Message Wally' });
    // jsdom has no layout: the remote's right border is pinned through its class hook on an
    // open aside sibling (the DS AppShell.test.tsx does the same).
    expect(screen.getByTestId('app-shell--remote').className).toContain(
      '[data-slot=app-shell-aside][data-state=open]',
    );
    await userEvent.type(message, 'Show recent attacks');

    await userEvent.click(toggle());
    expect(aside()).not.toBeVisible();
    expect(aside()).toHaveAttribute('data-state', 'closed');
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(toggle());
    expect(aside()).toHaveAttribute('data-state', 'open');
    expect(message).toHaveValue('Show recent attacks');
  });

  it('Should be closable via keyboard from inside the panel with focus returned to the toggle', async () => {
    renderStory(Stories.WithAside, { ambient: true });
    await mounted();
    const close = within(aside()).getByRole('button', { name: 'Close' });
    close.focus();
    expect(close).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(aside()).not.toBeVisible();
    expect(toggle()).toHaveFocus();
  });
});
