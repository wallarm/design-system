// The scenarios of components/Slider/Slider.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Slider.stories';

const thumb = () => screen.getByRole('slider');
const press = async (key: string) => {
  act(() => thumb().focus());
  await userEvent.keyboard(key);
};
const enter = async (testId: string, text: string) => {
  const user = userEvent.setup();
  const input = screen.getByTestId(testId);
  await user.clear(input);
  await user.type(input, text);
  act(() => input.blur());
};

describe('Interactions', () => {
  it('Should increase the value when the right arrow key is pressed', async () => {
    renderStory(Stories.Basic);
    expect(thumb()).toHaveAttribute('aria-valuenow', '50');
    await press('{ArrowRight}');
    expect(thumb()).toHaveAttribute('aria-valuenow', '51');
  });

  it('Should sync the slider when the inline input changes', async () => {
    renderStory(Stories.WithInput);
    await enter('slider-with-input--input', '30');
    expect(thumb()).toHaveAttribute('aria-valuenow', '30');
  });

  it('Should clamp an out-of-range inline input entry to the maximum', async () => {
    renderStory(Stories.WithInput);
    await enter('slider-with-input--input', '150');
    expect(thumb()).toHaveAttribute('aria-valuenow', '100');
  });

  it('Should clamp the min inline input so it cannot cross the max thumb', async () => {
    renderStory(Stories.RangeWithInput);
    await enter('slider-range-with-input--input-0', '90');
    expect(screen.getAllByRole('slider')[0]).toHaveAttribute('aria-valuenow', '80');
  });

  it('Should update the controlled readout (onValueChange) on arrow key', async () => {
    renderStory(Stories.FieldWithValue);
    await press('{ArrowRight}');
    expect(screen.getByText('41')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be focusable via the Tab key', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(thumb()).toHaveFocus();
  });

  it('Should jump to the maximum via the End key', async () => {
    renderStory(Stories.Basic);
    await press('{End}');
    expect(thumb()).toHaveAttribute('aria-valuenow', '100');
  });

  it('Should expose two separately-labelled thumbs for a range', () => {
    renderStory(Stories.Range);
    expect(screen.getByRole('slider', { name: 'Minimum' })).toBeVisible();
    expect(screen.getByRole('slider', { name: 'Maximum' })).toBeVisible();
  });

  it('Should announce the ordinal mark label as aria-valuetext', () => {
    renderStory(Stories.Labeled);
    expect(thumb()).toHaveAttribute('aria-valuetext', 'Medium');
  });
});
