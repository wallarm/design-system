// The scenarios of components/Radio/Radio.e2e.ts on the lab stories, under the same titles (R364).
// jsdom has no pixels: the visual ones check what the screenshot shows (the radios, which one is
// checked, which is disabled, the variant); the look parity in RadioGroup.test.tsx checks the classes.
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../../testing/labStory';
import * as Stories from './RadioGroup.stories';

/** The lab group's radios: checked value, disabled values, and the variant of its items. */
const shows = (testId: string, checked: string, variant: 'default' | 'card') => {
  const group = within(screen.getByTestId('lab')).getByTestId(testId);
  const radios = within(group).getAllByRole('radio');
  expect(radios.map(radio => (radio as HTMLInputElement).value)).toEqual([
    'react',
    'solid',
    'vue',
    'svelte',
  ]);
  expect(
    radios
      .filter(radio => (radio as HTMLInputElement).checked)
      .map(radio => radio.getAttribute('value')),
  ).toEqual([checked]);
  expect(
    radios
      .filter(radio => (radio as HTMLInputElement).disabled)
      .map(radio => radio.getAttribute('value')),
  ).toEqual(['vue']);
  expect(
    within(group).getAllByText('By selected this value, you agree to the terms and conditions.')
      .length,
  ).toBeGreaterThan(0);
  expect(group.className.includes('[data-slot=radio-group-item][data-state=checked]')).toBe(
    variant === 'card',
  );
};

describe('Visual', () => {
  it('Should render basic radio group correctly', () => {
    renderStory(Stories.Basic);
    shows('radio-group', 'svelte', 'default');
  });

  it('Should render card variant correctly', () => {
    renderStory(Stories.Card);
    shows('radio-group', 'vue', 'card');
  });

  it('Should render form field correctly', () => {
    renderStory(Stories.FormField);
    const lab = within(screen.getByTestId('lab'));
    expect(lab.getAllByText('Label')).toHaveLength(2);
    expect(lab.getAllByText('This is an input description.')).toHaveLength(2);
    shows('radio-group-default', 'svelte', 'default');
    shows('radio-group-card', 'svelte', 'card');
  });
});

describe('Interactions', () => {
  it('Should select a different option when clicked', async () => {
    renderStory(Stories.Basic);
    const react = screen.getByTestId('radio-react');
    expect(react).toHaveAttribute('data-state', 'unchecked');

    await userEvent.click(react);
    expect(react).toHaveAttribute('data-state', 'checked');
  });
});
