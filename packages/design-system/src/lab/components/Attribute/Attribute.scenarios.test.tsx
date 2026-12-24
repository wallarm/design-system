// The scenarios of components/Attribute/Attribute.e2e.ts on the lab stories, under the same titles.
// jsdom lays nothing out: the lab IpList reads its widths from a stubbed `offsetWidth`.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Attribute.stories';

afterEach(() => {
  rs.restoreAllMocks();
});

describe('Interactions', () => {
  it('Should open actions dropdown when clicking a non-interactive area of the value', async () => {
    renderStory(Stories.HorizontalWithActionsMenuOnly);
    await userEvent.click(screen.getByTestId('attr-ip-overflow--target'));
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open actions dropdown when clicking a plain-text value', async () => {
    renderStory(Stories.HorizontalWithActions);
    await userEvent.click(screen.getByTestId('attr-source-ip--target'));
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open actions dropdown when clicking a decorative Badge value', async () => {
    renderStory(Stories.HorizontalWithActions);
    await userEvent.click(screen.getByTestId('attr-badge-value'));
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open actions dropdown when clicking a decorative Tag inside an OverflowList', async () => {
    renderStory(Stories.HorizontalWithActions);
    await userEvent.click(defined(screen.getAllByTestId('attr-tag')[0]));
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open IP overflow popover and not the dropdown in default mode', async () => {
    // The IP row 300px, each address 150px: some fold into the "+N" badge.
    rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('data-slot') === 'ip-list' ? 300 : 150;
    });
    renderStory(Stories.HorizontalWithActions);
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    const overflowTrigger = screen.getByTestId('attr-ip-overflow--list-overflow-trigger');
    await userEvent.click(overflowTrigger);
    expect(screen.getByTestId('attr-ip-overflow--list-overflow-content')).toBeVisible();
    expect(screen.queryByRole('menu')).toBe(null);
  });
});
