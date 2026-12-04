// The scenarios of components/HoverCard/HoverCard.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory, runFor, withFakeTimers } from '../testing/labStory';
import * as Stories from './HoverCard.stories';

const OPEN_DELAY = 600;
const CLOSE_DELAY = 300;

const trigger = () => screen.getByTestId('lab-lens-card--trigger');
const content = () => screen.queryByTestId('lab-lens-card--content');
const setup = (story: unknown = Stories.WithoutAction) => {
  renderStory(story);
  return userEvent.setup({ delay: null });
};
const hoverOpen = async () => {
  const user = setup();
  await user.hover(trigger());
  await runFor(OPEN_DELAY);
  expect(content()).toBeVisible();
  return user;
};
const focusOpen = async () => {
  const user = setup();
  await user.tab();
  expect(trigger()).toHaveFocus();
  await runFor(OPEN_DELAY);
  expect(content()).toBeVisible();
  return user;
};

withFakeTimers();

describe('Interactions', () => {
  it('Should open card when trigger is hovered', async () => {
    const user = setup();
    expect(content()).toBeNull();

    await user.hover(trigger());
    await runFor(OPEN_DELAY - 100);
    expect(content()).toBeNull();

    await runFor(100);
    expect(content()).toBeVisible();
  });

  it('Should stay open when pointer moves onto the card', async () => {
    const user = await hoverOpen();
    await user.hover(screen.getByTestId('lab-lens-card--header'));
    await runFor(CLOSE_DELAY * 3);
    expect(content()).toBeVisible();
  });

  it('Should close card when pointer leaves', async () => {
    const user = await hoverOpen();
    await user.unhover(trigger());
    await runFor(CLOSE_DELAY);
    expect(content()).toBeNull();
  });

  it('Should open no card from touch pointer and follow link when trigger is tapped', async () => {
    const user = setup();
    fireEvent.pointerOver(trigger(), { pointerType: 'touch' });
    await runFor(OPEN_DELAY * 2);
    expect(content()).toBeNull();

    // Focus alone may still open the card, so that is not asserted here, as in DS.
    await user.pointer({ keys: '[TouchA]', target: trigger() });
    await runFor(0);
    expect(window.location.href).toMatch(/#$/);
  });
});

describe('Accessibility', () => {
  it('Should be opened via Tab focus and closed via Tab away', async () => {
    const user = await focusOpen();
    // Focus never moves into the card; Tab goes on and blur closes it.
    await user.tab();
    expect(trigger()).not.toHaveFocus();
    await runFor(CLOSE_DELAY);
    expect(content()).toBeNull();
  });

  it('Should be dismissible via Escape key', async () => {
    const user = await focusOpen();
    await user.keyboard('{Escape}');
    await runFor(CLOSE_DELAY);
    expect(content()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it.each(['Agent', 'User'] as const)(
    'Should be announced via the trigger name with no popup role in %s card',
    async story => {
      const user = setup(Stories[story]);
      const card = `lab-${story.toLowerCase()}-card`;
      const link = screen.getByTestId(`${card}--trigger`);
      await user.hover(link);
      await runFor(OPEN_DELAY);

      expect(link).toHaveAccessibleName(/\S/);
      expect(link).not.toHaveAttribute('aria-haspopup');
      expect(link).not.toHaveAttribute('aria-expanded');
      expect(screen.getByTestId(`${card}--content`)).not.toHaveAttribute('role');
      expect(screen.getByTestId(`${card}--content`)).toHaveAttribute('tabindex', '-1');
    },
  );
});
