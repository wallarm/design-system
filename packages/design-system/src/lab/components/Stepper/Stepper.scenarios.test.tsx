// The scenarios of components/Stepper/Stepper.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Stepper.stories';

const byId = (id: string) => screen.getByTestId(id);
const step = (index: number, base = 'stepper') => byId(`${base}--item-${index}--trigger`);
const basic = () => renderStory(Stories.Basic, Stories.Basic.args);

describe('Interactions', () => {
  it('Should change the current step when a later step is clicked', async () => {
    renderStory(Stories.Navigation);
    await userEvent.click(step(2));
    expect(step(2)).toHaveAttribute('aria-current', 'step');
    expect(step(2)).toHaveAttribute('data-status', 'active');
    expect(byId('stepper-readout')).toHaveTextContent(/^Current step: Scope$/);
  });

  it('Should change the current step when an earlier step is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Navigation);
    await user.click(step(3));
    expect(step(3)).toHaveAttribute('aria-current', 'step');
    await user.click(step(0));
    expect(step(0)).toHaveAttribute('aria-current', 'step');
    expect(step(3)).not.toHaveAttribute('aria-current');
  });

  it('Should advance the stepper when Next is clicked', async () => {
    renderStory(Stories.WithFooter);
    expect(screen.queryByTestId('stepper-back')).toBeNull();
    await userEvent.click(byId('stepper-next'));
    expect(step(1)).toHaveAttribute('aria-current', 'step');
    expect(step(0)).toHaveAttribute('data-status', 'completed');
    expect(byId('stepper-back')).toBeVisible();
  });

  it('Should show the submit button instead of Next when the last step is reached', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithFooter);
    expect(byId('stepper-next')).toHaveTextContent(/^Next: Rules$/);
    expect(screen.queryByTestId('stepper-submit')).toBeNull();
    for (const index of [1, 2, 3]) {
      await user.click(byId('stepper-next'));
      expect(step(index)).toHaveAttribute('aria-current', 'step');
    }
    expect(screen.queryByTestId('stepper-next')).toBeNull();
    expect(byId('stepper-submit')).toBeVisible();
    expect(byId('stepper-submit')).toHaveAttribute('type', 'submit');
    expect(byId('stepper-submit')).toHaveFocus();
    expect(byId('stepper-back')).toBeVisible();
  });

  it('Should show only the current step body when a step is clicked', async () => {
    renderStory(Stories.WithFooter);
    expect(byId('stepper--content-0')).toBeVisible();
    expect(byId('stepper--content-1')).not.toBeVisible();
    await userEvent.click(step(1));
    expect(byId('stepper--content-1')).toBeVisible();
    expect(byId('stepper--content-0')).not.toBeVisible();
  });

  it('Should go back when Back is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithFooter);
    await user.click(byId('stepper-next'));
    await user.click(byId('stepper-next'));
    await user.click(byId('stepper-back'));
    expect(step(1)).toHaveAttribute('aria-current', 'step');
  });

  it('Should not submit the form when a step or Next is clicked', async () => {
    const user = userEvent.setup();
    const inDrawer = (index: number) => step(index, 'lab-stepper');
    const notSubmitted = () =>
      expect(byId('lab-stepper-submitted')).toHaveTextContent(/^Submitted: 0$/);
    renderStory(Stories.InDrawer);
    await user.click(byId('lab-drawer-open'));
    await user.click(byId('lab-stepper--next'));
    expect(inDrawer(1)).toHaveAttribute('aria-current', 'step');
    await user.click(inDrawer(2));
    expect(inDrawer(2)).toHaveAttribute('aria-current', 'step');
    notSubmitted();
    // The click on Next into the last step swaps Next for the submit button: still no submit.
    await user.click(byId('lab-stepper--next'));
    expect(inDrawer(3)).toHaveAttribute('aria-current', 'step');
    const footer = within(byId('lab-stepper--footer'));
    expect(footer.getByRole('button', { name: 'Create policy' })).toBeVisible();
    notSubmitted();
  });

  it('Should land analytics attributes on the step and footer buttons when the story renders', () => {
    renderStory(Stories.AnalyticsAndTestIds);
    expect(step(0)).toHaveAttribute('data-analytics-id', 'POLICY_STEP_GENERAL');
    expect(byId('step-review')).toHaveAttribute('data-analytics-id', 'POLICY_STEP_REVIEW');
    expect(step(0)).toHaveAttribute(
      'data-analytics-props',
      JSON.stringify({ flow: 'create-policy', step: 0 }),
    );
    expect(byId('stepper--previous')).toHaveAttribute('data-analytics-id', 'POLICY_STEP_BACK');
    expect(byId('stepper--next')).toHaveAttribute('data-analytics-id', 'POLICY_STEP_NEXT');
  });
});

describe('Accessibility', () => {
  it('Should be focusable via Tab key', async () => {
    const user = userEvent.setup();
    basic();
    for (const index of [0, 1, 2, 3]) {
      await user.tab();
      expect(step(index)).toHaveFocus();
    }
  });

  it('Should be activatable via keyboard Enter key', async () => {
    const user = userEvent.setup();
    basic();
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(step(1)).toHaveAttribute('aria-current', 'step');
  });

  it('Should be activatable via keyboard Space key', async () => {
    const user = userEvent.setup();
    basic();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard(' ');
    expect(step(2)).toHaveAttribute('aria-current', 'step');
  });
});
