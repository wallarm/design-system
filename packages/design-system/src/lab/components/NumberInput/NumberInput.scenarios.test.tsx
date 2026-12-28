// The scenarios of components/NumberInput/NumberInput.e2e.ts on the lab stories, under the same
// titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './NumberInput.stories';

describe('Interactions', () => {
  it('Should increment value when increment button is clicked', async () => {
    renderStory(Stories.Basic);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveValue('0');

    await userEvent.click(screen.getByRole('button', { name: 'increment value' }));
    expect(input).toHaveValue('1');
  });

  it('Should decrement value when decrement button is clicked', async () => {
    renderStory(Stories.Basic);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveValue('0');

    await userEvent.click(screen.getByRole('button', { name: 'decrease value' }));
    expect(input).toHaveValue('-1');
  });
});
