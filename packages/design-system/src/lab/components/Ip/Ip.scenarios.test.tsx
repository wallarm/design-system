// The scenarios of components/Ip/Ip.e2e.ts on the lab stories, under the same titles. jsdom lays
// nothing out: the horizontal list reads its widths from a stubbed `offsetWidth`.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Ip.stories';

const EXPECTED_LIST_LENGTH = 4;

afterEach(() => {
  rs.restoreAllMocks();
});

describe('Ip Component', () => {
  it('Vertical Multiple - popover open', async () => {
    renderStory(Stories.VerticalMultiple);
    await userEvent.click(screen.getByText(`+${EXPECTED_LIST_LENGTH} addresses`));
    const popover = screen.getByRole('dialog');
    expect(popover).toBeVisible();
    expect(within(popover).getAllByTestId('ip--address')).toHaveLength(EXPECTED_LIST_LENGTH);
  });

  it('Horizontal Multiple - popover open', async () => {
    // The row 600px, each address 150px: some fold into the "+N" badge.
    rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('data-slot') === 'ip-list' ? 600 : 150;
    });
    renderStory(Stories.HorizontalMultiple);
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    await userEvent.click(screen.getByTestId('horizontal-ips-overflow-trigger'));
    expect(screen.getByTestId('horizontal-ips-overflow-content')).toBeVisible();
  });
});
