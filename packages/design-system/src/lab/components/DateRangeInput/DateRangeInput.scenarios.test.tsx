// The scenarios of components/DateRangeInput/DateRangeInput.e2e.ts on the lab stories, under the
// same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './DateRangeInput.stories';

// By index: the first field's start, then its end.
const segment = (name: RegExp, index = 0) =>
  defined(screen.getAllByRole('spinbutton', { name })[index], `segment ${name} ${index}`);

describe('Interactions', () => {
  it('Should render separator as text arrow between fields', () => {
    renderStory(Stories.Filled);
    expect(screen.getByTestId('date-range-input-filled--input-group--separator')).toHaveTextContent(
      /^→$/,
    );
  });

  it('Should accept typed digits into the start day segment', async () => {
    renderStory(Stories.States);
    act(() => segment(/day/).focus());
    await userEvent.keyboard('10');
    expect(segment(/day/)).toHaveTextContent(/^10$/);
  });

  it('Should not render a clear button in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    for (const testId of ['date-range-input-read-only', 'date-range-input-read-only-datetime']) {
      const field = screen.getByTestId(testId);
      expect(field).toBeVisible();
      expect(within(field).queryByRole('button')).toBeNull();
    }
  });

  // DS hides a read-only segment from a screen reader; the lab keeps it (OB-R4).
  it('Should not allow focusing segments in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    const day = screen.getByTestId('date-range-input-read-only--start--segment-day');
    expect(day).toHaveAttribute('aria-readonly', 'true');
    expect(day).not.toHaveAttribute('tabindex');

    act(() => day.focus());
    expect(day).not.toHaveFocus();
  });
});

describe('Accessibility', () => {
  it('Should move from start to end segments via ArrowRight', async () => {
    renderStory(Stories.States);
    act(() => segment(/year/).focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(segment(/day/, 1)).toHaveFocus();
  });
});
