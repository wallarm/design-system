// The scenarios of components/Checkbox/Checkbox.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Checkbox.stories';

const checkbox = () => screen.getByTestId('checkbox');

describe('Interactions', () => {
  it('Should toggle checked state when clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    expect(checkbox()).toHaveAttribute('data-state', 'unchecked');

    await user.click(checkbox());
    expect(checkbox()).toHaveAttribute('data-state', 'checked');

    await user.click(checkbox());
    expect(checkbox()).toHaveAttribute('data-state', 'unchecked');
  });
});

describe('Accessibility', () => {
  it('Should be toggleable via keyboard Space key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.tab();
    await user.keyboard(' ');
    expect(checkbox()).toHaveAttribute('data-state', 'checked');
  });
});
