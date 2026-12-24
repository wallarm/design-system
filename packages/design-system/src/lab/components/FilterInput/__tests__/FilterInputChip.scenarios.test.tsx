// The scenarios of components/FilterInput/__tests__/FilterInputChip.e2e.ts on the lab stories,
// under the same titles (R364). jsdom has no Tailwind, so "hidden until hover" reads the classes
// that hide the remove button and reveal it on the chip's hover.
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../../testing/dom';
import { renderStory } from '../../../testing/labStory';
import meta, * as Stories from '../stories/FilterInputChip.stories';

type Story = { args?: object };
const show = (story: Story) => renderStory(story, { ...meta.args, ...story.args });

const chips = () => screen.queryAllByTestId('filter-input-chip');
const removeButton = (chip: HTMLElement) =>
  within(chip).getByRole('button', { name: 'Remove filter' });

describe('Interactions', () => {
  it('Should show delete button when chip is hovered', async () => {
    const user = userEvent.setup();
    show(Stories.WithDeleteButton);
    const chip = defined(chips()[0]);
    const deleteButton = removeButton(chip);

    // In the DOM but transparent until the chip (group/chip) is hovered.
    expect(deleteButton).toHaveClass('opacity-0', 'group-hover/chip:opacity-100');
    expect(chip).toHaveClass('group/chip');
    await user.hover(chip);
    expect(deleteButton).toBeVisible();
  });

  it('Should remove chip when delete button is clicked', async () => {
    const user = userEvent.setup();
    show(Stories.InteractiveDeleteExample);
    expect(chips()).toHaveLength(3);

    const firstChip = defined(chips()[0]);
    await user.hover(firstChip);
    await user.click(removeButton(firstChip));

    await waitFor(() => expect(chips()).toHaveLength(2));
  });

  it('Should remove all chips in sequence when delete is clicked', async () => {
    const user = userEvent.setup();
    show(Stories.InteractiveDeleteExample);

    while (chips().length > 0) {
      const firstChip = defined(chips()[0]);
      await user.hover(firstChip);
      await user.click(removeButton(firstChip));
    }

    expect(screen.getByText('All filters removed')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be focusable via keyboard for chip delete button', async () => {
    const user = userEvent.setup();
    show(Stories.WithDeleteButton);
    const chip = defined(chips()[0]);
    await user.hover(chip);

    const deleteButton = removeButton(chip);
    expect(deleteButton).toBeVisible();
    // Focus alone reveals it too (focus:opacity-100).
    expect(deleteButton).toHaveClass('focus:opacity-100');

    deleteButton.focus();
    expect(deleteButton).toHaveFocus();

    await user.keyboard('{Enter}');
  });

  it('Should have proper ARIA label for delete button', async () => {
    const user = userEvent.setup();
    show(Stories.WithDeleteButton);
    const chip = defined(chips()[0]);
    await user.hover(chip);

    expect(removeButton(chip)).toHaveAttribute('aria-label', 'Remove filter');
  });
});
