// The scenarios of components/Radio/Radio.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../testing/labStory';
import * as Stories from './RadioGroup.stories';

describe('Interactions', () => {
  it('Should select a different option when clicked', async () => {
    renderStory(Stories.Basic);
    const react = screen.getByTestId('radio-react');
    expect(react).toHaveAttribute('data-state', 'unchecked');

    await userEvent.click(react);
    expect(react).toHaveAttribute('data-state', 'checked');
  });
});
