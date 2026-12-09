// The scenarios of components/Attribute/Attribute.e2e.ts on the lab stories, under the same titles.
// The DS IP list is an OverflowList of tags here (Attribute.stories DESCRIPTION); its widths come
// from a stand-in ResizeObserver (`fakeResize`).
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeResize } from '../testing/fakeResize';
import { renderStory } from '../testing/labStory';
import * as Stories from './Attribute.stories';

let resize: ReturnType<typeof fakeResize>;
beforeEach(() => {
  resize = fakeResize();
});
afterEach(() => {
  resize.restore();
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
    await userEvent.click(screen.getAllByTestId('attr-tag')[0] as HTMLElement);
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open IP overflow popover and not the dropdown in default mode', async () => {
    renderStory(Stories.HorizontalWithActions);
    // Tags 60px wide, the "+N more" chip 70px, the row 150px: some IPs fold.
    await resize.layout(el =>
      el.getAttribute('data-slot') === 'overflow-list'
        ? 150
        : el.textContent?.startsWith('+')
          ? 70
          : 60,
    );
    const target = screen.getByTestId('attr-ip-overflow--target');
    await userEvent.click(within(target).getByTestId('attr-ip-overflow--list--more--trigger'));
    expect(screen.getByTestId('attr-ip-overflow--list--more--content')).toBeVisible();
    expect(screen.queryByRole('menu')).toBe(null);
  });
});
