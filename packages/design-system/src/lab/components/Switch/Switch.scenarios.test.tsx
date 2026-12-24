// The scenarios of components/Switch/Switch.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Switch.stories';

const control = () => screen.getByTestId('switch');

describe('Interactions', () => {
  it('Should toggle on when clicked', async () => {
    renderStory(Stories.Basic);
    expect(control()).toHaveAttribute('data-state', 'unchecked');

    await userEvent.click(control());
    expect(control()).toHaveAttribute('data-state', 'checked');
  });

  it('Should toggle off when clicked again', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.click(control());
    expect(control()).toHaveAttribute('data-state', 'checked');

    await user.click(control());
    expect(control()).toHaveAttribute('data-state', 'unchecked');
  });
});

describe('Accessibility', () => {
  it('Should be toggleable via keyboard Space key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.tab();
    await user.keyboard(' ');
    expect(control()).toHaveAttribute('data-state', 'checked');
  });
});
