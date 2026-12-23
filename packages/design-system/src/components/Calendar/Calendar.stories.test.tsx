import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { composeStories } from 'storybook-react-rsbuild';

import * as stories from './Calendar.stories';

const { SingleCustomPresets } = composeStories(stories);

const selectedDay = () => document.querySelector('[data-part="table-cell-trigger"][data-selected]');

describe('SingleCustomPresets story', () => {
  afterEach(() => {
    rs.useRealTimers();
  });

  describe('on December 31', () => {
    beforeEach(() => {
      rs.useFakeTimers({ toFake: ['Date'] });
      rs.setSystemTime(new Date(2026, 11, 31, 12));
    });

    it.each([
      ['custom-presets-tomorrow', '2027-01-01'],
      ['custom-presets-next-week', '2027-01-07'],
      ['custom-presets-next-month', '2027-01-31'],
    ])('%s rolls over into the next year (%s)', async (testId, expected) => {
      render(<SingleCustomPresets />);
      await userEvent.click(screen.getByTestId('custom-presets-trigger'));
      await userEvent.click(screen.getByTestId(testId));
      expect(selectedDay()).toHaveAttribute('data-value', expected);
    });
  });

  it('Next Month on December 23 selects January 23 of the next year', async () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date(2026, 11, 23, 12));
    render(<SingleCustomPresets />);
    await userEvent.click(screen.getByTestId('custom-presets-trigger'));
    await userEvent.click(screen.getByTestId('custom-presets-next-month'));
    expect(selectedDay()).toHaveAttribute('data-value', '2027-01-23');
  });
});
