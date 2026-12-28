// The scenarios of components/HoverCard/HoverCard.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './HoverCard.stories';

const OPEN_DELAY = 600;
const TOOLTIP_OPEN_DELAY = 400;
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
  it('Should respect tooltip, open and close delays', async () => {
    const user = setup(Stories.WithTooltip);
    const card = () => screen.queryByTestId('lab-tooltip-card--content');
    const tooltip = () => screen.queryByTestId('lab-tooltip-card-tooltip--content');
    expect(card()).toBeNull();
    expect(tooltip()).toBeNull();

    await user.hover(screen.getByTestId('lab-tooltip-card--trigger'));
    await runFor(TOOLTIP_OPEN_DELAY - 1);
    expect(tooltip()).toBeNull();
    expect(card()).toBeNull();
    await runFor(1);
    expect(tooltip()).toBeVisible();
    expect(card()).toBeNull();

    await runFor(OPEN_DELAY - TOOLTIP_OPEN_DELAY - 1);
    expect(card()).toBeNull();
    await runFor(1);
    expect(card()).toBeVisible();

    await user.unhover(screen.getByTestId('lab-tooltip-card--trigger'));
    await runFor(CLOSE_DELAY - 1);
    expect(card()).toHaveAttribute('data-state', 'open');
    await runFor(1);
    expect(card()).toBeNull();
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

  it('Should open no card from touch pointer', async () => {
    setup();
    fireEvent.pointerOver(trigger(), { pointerType: 'touch' });
    await runFor(OPEN_DELAY * 2);
    expect(content()).toBeNull();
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
      const user = setup(Reflect.get(Stories, story));
      const card = `lab-${story.toLowerCase()}-card`;
      const name = screen.getByTestId(`${card}--trigger`);
      await user.hover(name);
      await runFor(OPEN_DELAY);

      expect(name).toHaveTextContent(/\S/);
      expect(name).not.toHaveAttribute('aria-haspopup');
      expect(name).not.toHaveAttribute('aria-expanded');
      expect(screen.getByTestId(`${card}--content`)).not.toHaveAttribute('role');
      expect(screen.getByTestId(`${card}--content`)).toHaveAttribute('tabindex', '-1');
    },
  );
});
