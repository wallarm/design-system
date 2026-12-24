// The scenarios of components/Select/Select.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Select.stories';

describe('Interactions', () => {
  it('Should select an option when option is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    const trigger = screen.getByTestId('select--button');

    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'React' }));

    expect(trigger).toHaveTextContent('React');
  });
});
