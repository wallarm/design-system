// The scenarios of components/NumericBadge/NumericBadge.e2e.ts on the lab stories, under the same
// titles. The hover overlay and the press / focus rings are computed CSS, which jsdom does not
// lay out: lab:a11y runs those in a browser.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './NumericBadge.stories';

const appearances = [
  'solid brand',
  'solid danger',
  'secondary neutral',
  'secondary neutral-alt',
  'secondary info',
  'secondary success',
  'secondary danger',
  'secondary brand',
  'outline neutral',
  'outline success',
  'outline danger',
  'outline brand',
] as const;

describe('Interactions', () => {
  it('Should activate every appearance when clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Clickable);
    const activations = screen.getByLabelText('Activations');
    expect(activations).toHaveTextContent('0');

    for (const [index, appearance] of appearances.entries()) {
      await user.click(screen.getByRole('button', { name: appearance }));
      expect(activations).toHaveTextContent(String(index + 1));
    }
  });
});

describe('Accessibility', () => {
  it('Should be activatable once via Enter and Space keys', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Clickable);
    await user.tab();
    expect(screen.getByRole('button', { name: 'solid brand' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Activations')).toHaveTextContent('1');
    await user.keyboard(' ');
    expect(screen.getByLabelText('Activations')).toHaveTextContent('2');
  });
});
