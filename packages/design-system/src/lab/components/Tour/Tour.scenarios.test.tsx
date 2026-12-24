// The scenarios of components/Tour/Tour.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ofType } from '../../testing/dom';
import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './Tour.stories';

const content = () => screen.queryByTestId('tour--content');
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const shows = async (text: string) => {
  await waitFor(() => expect(content()).toHaveTextContent(text));
  expect(content()).toBeVisible();
  // `waitForStepEvent` listens from the next frame.
  await frame();
};
const closed = () => waitFor(() => expect(content()).toBeNull());

/** Starts the story's tour and presses the buttons with these names. */
const start = async (story: unknown, ...presses: string[]) => {
  const user = userEvent.setup({ delay: null });
  renderStory(story);
  await user.click(screen.getByTestId('lab-tour-start'));
  expect(await screen.findByTestId('tour--content')).toBeVisible();
  for (const name of presses) await user.click(await screen.findByRole('button', { name }));
  return user;
};

describe('Interactions', () => {
  it('Should navigate to previous step when Back button is clicked', async () => {
    await start(Stories.Basic, 'Start', 'Next', 'Back');
    await shows('Common use case');
  });

  it('Should dismiss tour when Skip button is clicked', async () => {
    await start(Stories.Basic, 'Skip');
    await closed();
  });

  it('Should dismiss tour when Finish button is clicked', async () => {
    await start(Stories.Basic, 'Start', 'Next', 'Next', 'Next', 'Next', 'Finish');
    await closed();
  });

  it('Should close tour when close button is clicked', async () => {
    const user = await start(Stories.Basic);
    await user.click(screen.getByTestId('tour--close'));
    await closed();
  });

  it('Should show tooltip when beacon target is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.BeaconTriggered);
    // The beacon starts by itself, and the card is hidden.
    await waitFor(() =>
      expect(document.querySelector('.animate-pulse:not([data-testid])')).toBeVisible(),
    );
    expect(content()).not.toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Quick tip' }));
    await shows('Quick tip');

    await user.click(screen.getByTestId('tour--close'));
    await closed();
  });

  it('Should complete interactive tour when all targets are clicked', async () => {
    const user = await start(Stories.WaitForInteraction, 'Start');
    await shows('Click the Add button');

    await user.click(screen.getByRole('button', { name: 'Add Item' }));
    await shows('Click the Change button');

    await user.click(screen.getByRole('button', { name: 'Change Item' }));
    await shows('Great!');

    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await closed();
  });

  describe('with timers', () => {
    withFakeTimers();

    it('Should advance step only when valid input is entered', async () => {
      const user = await start(Stories.WaitForInput);
      await shows('Enter Your Name');

      // One character fails the step's predicate.
      await user.type(screen.getByPlaceholderText('Enter your name'), 'J');
      await runFor(2000);
      await shows('Enter Your Name');

      await user.type(screen.getByPlaceholderText('Enter your name'), 'ohn');
      await runFor(2000);
      await shows('Enter Your Email');
    });
  });
});

describe('Accessibility', () => {
  it('Should navigate to next step via ArrowRight key', async () => {
    const user = await start(Stories.Basic, 'Start');
    await shows('Common use case');
    await user.keyboard('{ArrowRight}');
    await shows('Add an image, GIF, or video');
  });

  it('Should navigate to previous step via ArrowLeft key', async () => {
    const user = await start(Stories.Basic, 'Start', 'Next');
    await shows('Add an image, GIF, or video');
    await user.keyboard('{ArrowLeft}');
    await shows('Common use case');
  });

  it('Should dismiss tour via Escape key', async () => {
    const user = await start(Stories.Basic);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('Should trap focus within content via Tab key', async () => {
    const user = await start(Stories.Basic);
    for (let i = 0; i < 5; i++) await user.tab();
    expect(content()).toContainElement(ofType(document.activeElement, HTMLElement));
  });

  it('Should block ArrowRight key when step has active effect', async () => {
    const user = await start(Stories.WaitForInteraction, 'Start');
    await shows('Click the Add button');
    await user.keyboard('{ArrowRight}');
    await shows('Click the Add button');
  });
});
