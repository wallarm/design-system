// The scenarios of components/InputOTP/OTPInput.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './OTPInput.stories';

const cell = (index: number) =>
  ofType(screen.getAllByRole('textbox')[index], HTMLInputElement, `cell ${index}`);
const open = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story, Stories.default.args);
  await user.click(cell(0));
  return user;
};
// The focus moves after the key.
const focused = (index: number) => waitFor(() => expect(cell(index)).toHaveFocus());

describe('Interactions', () => {
  it('Should accept input and auto-advance to next cell', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('A');
    expect(cell(0)).toHaveValue('A');
    await focused(1);
  });

  it('Should fill all cells when typing sequentially', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('5A1W0B');
    expect(screen.getAllByRole<HTMLInputElement>('textbox').map(({ value }) => value)).toEqual([
      '5',
      'A',
      '1',
      'W',
      '0',
      'B',
    ]);
  });

  it('Should move focus back on Backspace', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('AB');
    await focused(2);

    await user.keyboard('{Backspace}');
    await focused(1);
  });

  it('Should not accept input when disabled', () => {
    renderStory(Stories.Disabled, Stories.default.args);
    expect(cell(0)).toBeDisabled();
  });

  it('Should reject non-numeric input in numeric mode', async () => {
    const user = await open(Stories.Numeric);
    await user.keyboard('A');
    expect(cell(0)).toHaveValue('');
  });
});

describe('Accessibility', () => {
  it('Should be navigable via keyboard ArrowLeft/ArrowRight', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('A');
    await focused(1);

    await user.keyboard('{ArrowLeft}');
    await focused(0);

    await user.keyboard('{ArrowRight}');
    await focused(1);
  });
});
