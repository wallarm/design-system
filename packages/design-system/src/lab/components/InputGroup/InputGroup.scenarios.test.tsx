// The scenarios of components/InputGroup/InputGroup.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './InputGroup.stories';

describe('Interactions', () => {
  it('Should accept text input when typed into', async () => {
    renderStory(Stories.Basic);
    const input = defined(screen.getAllByTestId('input-group-input')[0], 'the input');
    await userEvent.type(input, 'Hello World');
    expect(input).toHaveValue('Hello World');
  });
});
