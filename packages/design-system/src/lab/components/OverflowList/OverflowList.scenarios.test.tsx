// The scenarios of components/OverflowList/OverflowList.e2e.ts on the lab stories, under the same
// titles (R364). Widths come from a stand-in ResizeObserver (`fakeResize`); the cover placement
// needs a real layout and runs in `lab:a11y`.
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { fakeResize } from '../../testing/fakeResize';
import { renderStory } from '../../testing/labStory';
import * as Stories from './OverflowList.stories';

let resize: ReturnType<typeof fakeResize>;
// Tags 60px wide, the "+N more" chip 70px, the row `row` wide.
const layout = (row: number) =>
  resize.layout(el =>
    el.getAttribute('data-slot') === 'overflow-list'
      ? row
      : el.textContent?.startsWith('+')
        ? 70
        : 60,
  );
const visibleTags = () =>
  screen.getByTestId('tags').children.length -
  screen.queryAllByTestId('tags--more--trigger').length;

beforeEach(() => {
  resize = fakeResize();
});
afterEach(() => {
  resize.restore();
});

describe('Interactions', () => {
  it('Should keep the last items in the row when the start collapses', async () => {
    renderStory(Stories.CollapseFromStart);
    await layout(240);
    const row = screen.getByTestId('tags');
    expect(row.firstElementChild).toBe(screen.getByTestId('tags--more--trigger'));
    expect(row).toHaveTextContent('IDOR');
    expect(row).not.toHaveTextContent('XSS');
  });

  it('Should collapse items into the overflow indicator when the container shrinks', async () => {
    renderStory(Stories.ResizableContainer);
    await layout(760);
    const wide = visibleTags();
    await layout(120);
    expect(visibleTags()).toBeLessThan(wide);
    expect(screen.getByTestId('tags--more--trigger')).toBeVisible();
  });

  it('Should restore items when the container grows back', async () => {
    renderStory(Stories.ResizableContainer);
    await layout(120);
    const narrow = visibleTags();
    await layout(760);
    expect(visibleTags()).toBeGreaterThan(narrow);
  });

  it('Should dim the row items when the popover lists every item', async () => {
    renderStory(Stories.WithHeader);
    await layout(120);
    await userEvent.click(screen.getByTestId('attacks--more--trigger'));
    const list = screen.getByTestId('attacks--more--items');
    for (const name of ['RCE', 'XSS', 'SQL Injection', 'CSRF']) {
      expect(within(list).getByText(name)).toBeVisible();
    }
    expect(within(list).getAllByTestId('attacks--more--items--item')[0]).toHaveClass('opacity-60');
  });

  it('Should list only the hidden items when show is hidden', async () => {
    renderStory(Stories.HiddenOnly);
    await layout(120);
    const trigger = screen.getByTestId('attacks--more--trigger');
    const hidden = Number(trigger.textContent?.replace(/\D/g, ''));
    await userEvent.click(trigger);
    const list = screen.getByTestId('attacks--more--items');
    expect(within(list).getAllByTestId('attacks--more--items--item')).toHaveLength(hidden);
  });
});

describe('Accessibility', () => {
  it('Should be openable and closable via keyboard Enter and Escape', async () => {
    renderStory(Stories.WithHeader);
    await layout(120);
    screen.getByTestId('attacks--more--trigger').focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('attacks--more--content')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    // Focus was inside: the content stays until focus is back on the trigger, a frame on.
    await waitFor(() => expect(screen.queryByTestId('attacks--more--content')).toBe(null));
  });
});
