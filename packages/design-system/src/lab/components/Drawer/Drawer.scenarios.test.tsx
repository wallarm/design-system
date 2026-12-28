// The scenarios of components/Drawer/Drawer.e2e.ts on the lab stories, under the same titles (R364).
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Drawer.stories';

const content = () => screen.queryByTestId('drawer--content');
const trigger = () => screen.getByTestId('drawer--trigger');
const open = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  expect(content()).toBeNull();
  await user.click(trigger());
  expect(content()).toBeVisible();
  return user;
};
const openByKeyboard = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  await user.tab();
  expect(trigger()).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(content()).toBeVisible();
  return user;
};
const closed = () => waitFor(() => expect(content()).toBeNull());

describe('Interactions', () => {
  it('Should open drawer when trigger button is clicked', async () => {
    await open(Stories.Basic);
  });

  it('Should close drawer when overlay is clicked', async () => {
    const user = await open(Stories.Basic);
    await user.click(screen.getByTestId('drawer--overlay'));
    await closed();
  });

  it('Should close drawer when close button is clicked', async () => {
    const user = await open(Stories.Scrollable);
    const drawer = within(screen.getByTestId('drawer--content'));
    await user.click(drawer.getByRole('button', { name: 'Close' }));
    await closed();
  });

  it('Should open nested drawer when nested trigger is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithNested);
    await user.click(screen.getByRole('button', { name: '1st level drawer' }));
    expect(screen.getByText('[Level 1] Main Drawer')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '2nd level drawer' }));
    expect(screen.getByText('[Level 2] Detail View')).toBeVisible();
  });

  describe('Exit complete', () => {
    afterEach(() => {
      rs.restoreAllMocks();
    });

    const exitCount = () => screen.getByTestId('exit-count');
    const overlay = () => screen.getByTestId('drawer--overlay');

    // jsdom has no CSS animations: only the backdrop "animates", so it finishes last, as in a
    // browser (its fade is 200ms, the panel's 150ms).
    const animateBackdrop = () => {
      const real = window.getComputedStyle.bind(window);
      rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        if (element.getAttribute('data-testid') !== 'drawer--overlay') return real(element, pseudo);
        return Object.defineProperties(real(element, pseudo), {
          animationName: {
            get: () => (element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter'),
          },
          animationDuration: { value: '0.2s' },
          display: { value: 'block' },
        });
      });
    };

    it('Should report one finished exit per close when the drawer closes', async () => {
      animateBackdrop();
      const user = await open(Stories.ExitComplete);
      await user.keyboard('{Escape}');
      await closed();
      // The panel's shorter exit has ended; the backdrop still fades, so nothing is reported yet.
      expect(exitCount()).toHaveTextContent('Exits finished: 0');
      fireEvent.animationEnd(overlay());
      await waitFor(() => expect(exitCount()).toHaveTextContent('Exits finished: 1'));

      await user.click(trigger());
      expect(content()).toBeVisible();
      await user.keyboard('{Escape}');
      await closed();
      fireEvent.animationEnd(overlay());
      await waitFor(() => expect(exitCount()).toHaveTextContent('Exits finished: 2'));
    });

    // jsdom runs no animation, as under reduced motion: both exits end at once.
    it('Should report the finished exit when reduced motion is preferred', async () => {
      const user = await open(Stories.ExitComplete);
      await user.keyboard('{Escape}');
      await closed();
      await waitFor(() => expect(exitCount()).toHaveTextContent('Exits finished: 1'));
    });
  });
});

describe('Accessibility', () => {
  it('Should be closed with focus returned to the trigger via Escape key', async () => {
    const user = await openByKeyboard(Stories.NonModal);
    await user.keyboard('{Escape}');
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it('Should be dismissed without refocusing the trigger via a click on the page', async () => {
    const user = await openByKeyboard(Stories.NonModal);
    await user.click(screen.getByTestId('lab'));
    await closed();
    expect(trigger()).not.toHaveFocus();
  });

  it('Should close drawer via Escape key', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('Should not close drawer via Escape key when closeOnEscape is false', async () => {
    const user = await open(Stories.NoClosableOnEsc);
    await user.keyboard('{Escape}');
    expect(content()).toBeVisible();
    expect(content()).toHaveAttribute('data-state', 'open');
  });
});
