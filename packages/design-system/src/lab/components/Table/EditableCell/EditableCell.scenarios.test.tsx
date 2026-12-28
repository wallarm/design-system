// The scenarios of components/Table/EditableCell/EditableCell.e2e.ts on the lab story, under the
// same titles. DS drives the Table story; the lab cells need no Table (EditableCell.stories).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../../testing/labStory';
import * as Stories from './EditableCell.stories';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe('Interactions', () => {
  it('Should edit a text cell in place and commit on Enter', async () => {
    renderStory(Stories.InlineCellEditing);
    const cell = screen.getByTestId('editable-text-cell');
    await userEvent.click(cell);
    const input = within(cell).getByRole('textbox');
    expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, 'Renamed via e2e{Enter}');
    await flush();
    expect(within(cell).queryByRole('textbox')).toBeNull();
    expect(cell).toHaveTextContent('Renamed via e2e');
  });

  it('Should revert a text edit on Escape', async () => {
    renderStory(Stories.InlineCellEditing);
    const cell = screen.getByTestId('editable-text-cell');
    const original = cell.textContent?.trim() ?? '';
    await userEvent.click(cell);
    const input = within(cell).getByRole('textbox');
    await userEvent.clear(input);
    await userEvent.type(input, 'discard me{Escape}');
    await flush();
    expect(cell).toHaveTextContent(original);
  });

  it('Should open a select cell and commit the picked option', async () => {
    renderStory(Stories.InlineCellEditing);
    const cell = within(screen.getByTestId('editable-select-cell')).getByRole('combobox');
    await userEvent.click(cell);
    await userEvent.click(screen.getByRole('option', { name: 'Monitoring' }));
    await flush();
    expect(cell).toHaveTextContent('Monitoring');
  });

  it('Should show the consumer placeholder for an empty select cell', () => {
    renderStory(Stories.InlineCellEditing);
    // The Category column starts empty → placeholder text.
    const empty = screen.getAllByRole('combobox').filter(el => el.textContent?.includes('Select'));
    expect(empty[0]).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should expose the idle text cell as a focusable button', async () => {
    renderStory(Stories.InlineCellEditing);
    const cell = screen.getByTestId('editable-text-cell');
    expect(cell).toHaveAttribute('role', 'button');
    act(() => cell.focus());
    expect(cell).toHaveFocus();
    // Enter activates edit mode from the keyboard.
    await userEvent.keyboard('{Enter}');
    expect(within(cell).getByRole('textbox')).toHaveFocus();
  });
});
