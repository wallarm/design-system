// The scenarios of components/MessageActions/MessageActions.e2e.ts on the lab stories, under the
// same titles (R364). jsdom has no pixels: the visual ones check what the screenshot shows, and the
// hover/focus reveal is read off the classes that drive it (the DS classes, re-exported). Where the
// tooltip sits beside the open menu's trigger is a browser scenario (lab:a11y).
import { describe, expect, it, onTestFinished, rs } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './MessageActions.stories';

describe('Visual', () => {
  it('Should render user message actions correctly', () => {
    renderStory(Stories.User);
    const row = screen.getByTestId('user-actions');
    expect(row).toHaveClass('opacity-100');
    expect(row.firstElementChild).toBe(screen.getByText('2m ago'));
    expect(within(row).getByRole('button', { name: 'Copy' })).toBe(
      screen.getByTestId('user-actions--copy'),
    );
  });

  it('Should render Wally message actions correctly', () => {
    renderStory(Stories.Wally);
    const row = screen.getByTestId('wally-actions');
    expect(
      within(row)
        .getAllByRole('button')
        .map(button => button.getAttribute('aria-label')),
    ).toEqual(['Copy', 'Good response', 'Bad response', 'More actions']);
    expect(row.lastElementChild?.tagName).toBe('TIME');
  });

  it('Should render pressed feedback correctly', () => {
    renderStory(Stories.PressedFeedback);
    expect(screen.getByTestId('feedback-up')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('feedback-up')).toHaveClass('aria-pressed:bg-states-primary-active');
    expect(screen.getByTestId('feedback-down')).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Interactions', () => {
  it('Should show the tooltip when an action is hovered', async () => {
    renderStory(Stories.Wally);
    await userEvent.hover(screen.getByTestId('wally-actions--up'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Good response');
  });

  it('Should open the menu with the tooltip anchored when Ellipsis is clicked', async () => {
    renderStory(Stories.Wally);
    const more = screen.getByTestId('wally-actions--more');
    await userEvent.hover(more);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('More actions');
    expect(more).toHaveAttribute('aria-describedby', tooltip.id);

    await userEvent.click(more);
    expect(await screen.findByRole('menu')).toHaveAttribute('aria-labelledby', more.id);
    expect(more).toHaveAttribute('data-state', 'open');
  });

  it('Should reveal the actions when the message is hovered', async () => {
    renderStory(Stories.Visible);
    const actions = screen.getByTestId('actions-default');
    expect(actions).toHaveClass('opacity-0', 'group-hover/message:opacity-100');
    await userEvent.hover(screen.getByTestId('message-default'));
    expect(screen.getByTestId('message-default')).toHaveClass('group/message');
  });

  it('Should toggle aria-pressed when a thumb is clicked', async () => {
    renderStory(Stories.PressedFeedback);
    await userEvent.click(screen.getByTestId('feedback-down'));
    expect(screen.getByTestId('feedback-down')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('feedback-up')).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Accessibility', () => {
  it('Should be revealed via keyboard focus', async () => {
    // jsdom lays nothing out: the toolbar's roving tabindex skips zero-size buttons.
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    renderStory(Stories.Visible);
    const actions = screen.getByTestId('actions-default');
    expect(actions).toHaveClass('opacity-0', 'focus-within:opacity-100');
    await userEvent.tab();
    expect(screen.getByTestId('actions-default--copy')).toHaveFocus();
  });

  it('Should be exposed as a named group via role', () => {
    renderStory(Stories.Wally);
    expect(screen.getByRole('toolbar', { name: 'Message actions' })).toBe(
      screen.getByTestId('wally-actions'),
    );
  });
});
