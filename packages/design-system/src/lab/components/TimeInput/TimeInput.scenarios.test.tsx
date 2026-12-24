// The scenarios of components/TimeInput/TimeInput.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './TimeInput.stories';

const segment = (name: RegExp) =>
  defined(screen.getAllByRole('spinbutton', { name })[0], `segment ${name}`);

describe('Interactions', () => {
  it('Should accept typed digits into the hour segment', async () => {
    renderStory(Stories.States);
    act(() => segment(/^hour/).focus());
    await userEvent.keyboard('09');
    expect(segment(/^hour/)).toHaveTextContent(/^09$/);
  });

  it('Should render AM/PM segment in uppercase', () => {
    renderStory(Stories.Filled);
    expect(segment(/^AM\/PM/)).toHaveTextContent(/^(AM|PM)$/);
  });

  it('Should open time dropdown when hour segment is focused', async () => {
    renderStory(Stories.TimeDropdownSteps);
    await userEvent.click(segment(/^hour/));
    expect(screen.getByRole('listbox', { name: 'Time selection' })).toBeVisible();
  });

  it('Should not render a clear button in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    for (const testId of [
      'time-input-read-only',
      'time-input-read-only-12h',
      'time-input-read-only-24h',
    ]) {
      const field = screen.getByTestId(testId);
      expect(field).toBeVisible();
      expect(within(field).queryByRole('button')).toBeNull();
    }
  });

  // DS hides a read-only segment from a screen reader; the lab keeps it (OB-DI15).
  it('Should not allow focusing segments in read-only mode', () => {
    renderStory(Stories.ReadOnly);
    const hour = screen.getByTestId('time-input-read-only--segment-hour');
    expect(hour).toHaveAttribute('aria-readonly', 'true');
    expect(hour).not.toHaveAttribute('tabindex');

    act(() => hour.focus());
    expect(hour).not.toHaveFocus();
  });
});

describe('Accessibility', () => {
  it('Should move between segments via ArrowRight', async () => {
    renderStory(Stories.States);
    act(() => segment(/^hour/).focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(segment(/^minute/)).toHaveFocus();
  });
});
