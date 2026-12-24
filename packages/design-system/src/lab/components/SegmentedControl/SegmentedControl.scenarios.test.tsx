// The scenarios of components/SegmentedControl/SegmentedControl.e2e.ts on the lab stories, under
// the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './SegmentedControl.stories';

const item = (n: number) => defined(screen.getAllByTestId('segmented-control--item')[n - 1]);

describe('Interactions', () => {
  it('Should switch segment when item is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    expect(item(1)).toHaveAttribute('data-state', 'checked');

    await user.click(item(2));
    expect(item(2)).toHaveAttribute('data-state', 'checked');
    expect(item(1)).toHaveAttribute('data-state', 'unchecked');

    await user.click(item(3));
    expect(item(3)).toHaveAttribute('data-state', 'checked');
    expect(item(2)).toHaveAttribute('data-state', 'unchecked');
  });

  it('Should not switch to disabled segment when clicked', async () => {
    renderStory(Stories.Disabled);
    expect(item(1)).toHaveAttribute('data-state', 'checked');
    await userEvent.click(item(2));
    expect(item(1)).toHaveAttribute('data-state', 'checked');
  });
});

describe('Accessibility', () => {
  it('Should be focusable via Tab key', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(item(1)).toHaveFocus();
  });
});
