// The scenarios of components/WallySkeleton/WallySkeleton.e2e.ts on the lab stories, under the same
// titles (R364). jsdom has no layout or computed animations, so the footprint is read off the
// placeholder's size variables and "no motion" off the markup: the classes that stop every
// animation, and the same markup on every render. The pixel checks run in `lab:a11y`.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './WallySkeleton.stories';

describe('Interactions', () => {
  it('Should hold the greeting Wally footprint of 120 × 113 px', () => {
    renderStory(Stories.Default);
    const wally = screen.getByTestId('wally-loading--wally');
    expect(wally.style.getPropertyValue('--skeleton-width')).toBe('120px');
    expect(wally.style.getPropertyValue('--skeleton-height')).toBe('113px');
  });

  it('Should preserve the image when the next loading stage remounts', async () => {
    renderStory(Stories.Handoff);
    const before = screen.getByTestId('wally-loading');
    const html = before.outerHTML;
    await userEvent.click(screen.getByTestId('next-stage'));
    const after = screen.getByTestId('wally-loading');
    expect(after).not.toBe(before);
    expect(after.outerHTML).toBe(html);
  });
});

describe('Accessibility', () => {
  it('Should expose a single loading status without keyboard stops', async () => {
    renderStory(Stories.Default);
    const loading = screen.getByTestId('wally-loading');
    expect(loading).toHaveAccessibleName('Loading Wally');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(loading).toHaveAttribute('aria-busy', 'true');
    await userEvent.tab();
    expect(loading.contains(document.activeElement)).toBe(false);
  });

  it('Should keep visible placeholders without motion', () => {
    renderStory(Stories.Default);
    expect(screen.getByTestId('wally-loading--chat')).toHaveClass('[&_*]:animate-none!');
    const first = screen.getByTestId('wally-loading').outerHTML;
    renderStory(Stories.Default);
    expect(screen.getAllByTestId('wally-loading')[1]?.outerHTML).toBe(first);
  });
});
