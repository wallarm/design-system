// The scenarios of components/DateInput/DateInput.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './DateInput.stories';

const segment = (name: RegExp) =>
  defined(screen.getAllByRole('spinbutton', { name })[0], `segment ${name}`);

describe('Interactions', () => {
  it('Should accept typed digits into the day segment', async () => {
    renderStory(Stories.States);
    act(() => segment(/^day/).focus());
    await userEvent.keyboard('15');
    expect(segment(/^day/)).toHaveTextContent(/^15$/);
  });

  it('Should render AM/PM segment in uppercase', () => {
    renderStory(Stories.Filled);
    expect(segment(/^AM\/PM/)).toHaveTextContent(/^(AM|PM)$/);
  });

  it('Should not render a clear button in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    for (const testId of ['date-input-read-only', 'date-input-read-only-datetime']) {
      const field = screen.getByTestId(testId);
      expect(field).toBeVisible();
      expect(within(field).queryByRole('button')).toBeNull();
    }
  });

  // DS hides a read-only segment from a screen reader; the lab keeps it (OB-DI15).
  it('Should not allow focusing segments in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    const day = screen.getByTestId('date-input-read-only--segment-day');
    expect(day).toHaveAttribute('aria-readonly', 'true');
    expect(day).not.toHaveAttribute('tabindex');

    act(() => day.focus());
    expect(day).not.toHaveFocus();
  });
});

describe('Accessibility', () => {
  it('Should be focusable via Tab key', async () => {
    renderStory(Stories.States);
    await userEvent.tab();
    expect(screen.getAllByRole('spinbutton')[0]).toHaveFocus();
  });

  it('Should move between segments via ArrowRight', async () => {
    renderStory(Stories.States);
    act(() => segment(/^day/).focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(segment(/^month/)).toHaveFocus();
  });
});
