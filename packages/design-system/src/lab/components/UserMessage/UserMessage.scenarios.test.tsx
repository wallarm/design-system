// The scenarios of components/UserMessage/UserMessage.e2e.ts on the lab stories, under the same
// titles (R364). jsdom has no layout, so overflow is faked (400px of text in a 220px box) and the
// hover/focus reveal is read off the classes that drive it (the DS classes, re-exported, so the
// pixels are the DS e2e's).
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './UserMessage.stories';

beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.textContent?.includes('Line 16') ? 400 : 20;
  });
  rs.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (!this.textContent?.includes('Line 16')) return 20;
    return this.classList.contains('max-h-220') ? 220 : 400;
  });
});

afterEach(() => {
  rs.restoreAllMocks();
});

describe('Visual', () => {
  it('Should render a short message correctly', () => {
    renderStory(Stories.Short);
    expect(screen.getByTestId('short')).toBe(screen.getByRole('article', { name: 'You' }));
    expect(screen.getByTestId('short--bubble')).toHaveClass('py-12');
    expect(screen.queryByTestId('short--show-more')).toBeNull();
  });

  it('Should render a multiline message correctly', () => {
    renderStory(Stories.Multiline);
    const text = screen.getByTestId('multiline--text');
    expect(text).toHaveClass('whitespace-pre-wrap');
    expect(text.textContent).toContain('\n  - POST /api/v1/login');
  });

  it('Should render a long message collapsed correctly', () => {
    renderStory(Stories.LongCollapsed);
    expect(screen.getByTestId('long--show-more')).toHaveTextContent('Show more');
    expect(screen.getByTestId('long--text')).toHaveClass('max-h-220');
  });

  it('Should render the actions on hover correctly', async () => {
    renderStory(Stories.WithActions);
    await userEvent.hover(screen.getByTestId('with-actions--bubble'));
    expect(screen.getByTestId('with-actions')).toHaveClass('group/message');
    expect(screen.getByTestId('with-actions--actions')).toHaveClass(
      'group-hover/message:opacity-100',
    );
  });
});

describe('Interactions', () => {
  it('Should expand and collapse when the toggle is clicked', async () => {
    renderStory(Stories.LongCollapsed);
    const toggle = screen.getByTestId('long--show-more');
    await userEvent.click(toggle);
    expect(toggle).toHaveTextContent('Show less');
    expect(screen.getByTestId('long--text')).not.toHaveClass('max-h-220');
    await userEvent.click(toggle);
    expect(toggle).toHaveTextContent('Show more');
  });
});

describe('Accessibility', () => {
  it('Should be revealed via keyboard focus', async () => {
    // jsdom lays nothing out: the toolbar's roving tabindex skips zero-size buttons.
    rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    renderStory(Stories.WithActions);
    const actions = screen.getByTestId('with-actions--actions');
    expect(actions).toHaveClass('opacity-0', 'focus-within:opacity-100');
    await userEvent.tab();
    expect(screen.getByTestId('with-actions--actions--action')).toHaveFocus();
  });

  it('Should be expandable via keyboard Enter key', async () => {
    renderStory(Stories.LongCollapsed);
    const toggle = screen.getByRole('button', { name: 'Show more' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    toggle.focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('long--show-more')).toHaveAttribute('aria-expanded', 'true');
  });
});
