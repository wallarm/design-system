// The scenarios of components/Calendar/Calendar.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Calendar.stories';
import {
  Calendar,
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  CalendarInputHeader,
  CalendarTrigger,
} from './index';

const content = () => screen.queryByTestId('calendar--content');
const open = async () => {
  expect(content()).toBeNull();
  await userEvent.click(screen.getByTestId('calendar--trigger'));
  expect(content()).toBeVisible();
};

describe('Interactions', () => {
  it('Should open popover when trigger is clicked', async () => {
    renderStory(Stories.Single);
    await open();
  });

  // Not on the Single Readonly story, as in DS: it has no segments to check.
  it('Should not make readOnly segments tabbable', async () => {
    render(
      <Calendar data-testid='calendar' readOnly defaultValue='2025-01-15'>
        <CalendarTrigger>
          <button type='button'>View date</button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarInputHeader />
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>,
    );
    await open();
    for (const segment of screen.getAllByRole('spinbutton')) expect(segment.tabIndex).toBe(-1);
  });
});

describe('Accessibility', () => {
  it('Should render month/year header correctly', async () => {
    renderStory(Stories.SingleReadonly);
    await open();
    expect(content()).toHaveTextContent('January');
    expect(content()).toHaveTextContent('2025');
  });
});
