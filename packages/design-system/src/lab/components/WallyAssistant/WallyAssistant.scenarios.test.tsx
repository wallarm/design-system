// The scenarios of components/WallyAssistant/WallyAssistant.e2e.ts on the lab stories, under the
// same titles (R364). The visual ones are screenshots: `lab:a11y` and the look-parity tests check
// the look. The mock run replays on fake timers (`speed` as the story's args).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './WallyAssistant.stories';

const byId = (id: string) => screen.getByTestId(id);
const textarea = () => byId('wally--input--textarea');
const submit = () => byId('wally--input--submit');
const log = () => byId('wally--body');

/** Long enough for the whole mock script at `speed: 1`. */
const WHOLE_RUN = 60_000;

describe('Component: WallyAssistant', () => {
  withFakeTimers();
  const user = () => userEvent.setup({ delay: null, advanceTimers: ms => runFor(ms) });

  it('Should show loader, streamed answer and folded summary after a pill click', async () => {
    renderStory(Stories.StreamingSimulation, { speed: 1 });
    await user().click(byId('wally--suggestion-0'));
    expect(byId('wally--assistant-message-5--loader')).toBeVisible();
    await runFor(WHOLE_RUN);
    expect(byId('wally--assistant-message-5--content')).toBeVisible();
    expect(byId('wally--assistant-message-5--chain-of-thought--step-summary')).toHaveTextContent(
      'Worked for 12s',
    );
  });

  it('Should end the run when stop is clicked', async () => {
    renderStory(Stories.StreamingSimulation, { speed: 1 });
    await user().click(byId('wally--suggestion-0'));
    expect(submit()).toHaveAccessibleName('Stop response');
    await user().click(submit());
    expect(log()).toHaveAttribute('aria-busy', 'false');
    expect(submit()).toHaveAccessibleName('Send');
  });

  it('Should resolve the docked card when allow is clicked', async () => {
    renderStory(Stories.Approval);
    expect(submit()).toBeDisabled();
    await user().click(byId('wally--approval-card--option-allow-always'));
    await runFor(WHOLE_RUN);
    expect(byId('wally--approval-card--status')).toHaveTextContent('Approved');
  });

  it('Should keep send blocked while typing during a pending approval', async () => {
    renderStory(Stories.Approval);
    await user().type(textarea(), 'Also block 198.51.100.4');
    expect(textarea()).toHaveValue('Also block 198.51.100.4');
    expect(submit()).toBeDisabled();
  });

  it('Should toggle aria-pressed when a thumb is clicked', async () => {
    renderStory(Stories.Conversation);
    const dislike = () => byId('wally--assistant-message-3--actions--dislike');
    expect(dislike()).toHaveAttribute('aria-pressed', 'false');
    await user().click(dislike());
    expect(dislike()).toHaveAttribute('aria-pressed', 'true');
    await user().click(dislike());
    expect(dislike()).toHaveAttribute('aria-pressed', 'false');
  });

  it('Should toggle the summary row when clicked', async () => {
    renderStory(Stories.Conversation);
    // The summary test id sits on the row's toggle button.
    const toggle = byId('wally--assistant-message-1--chain-of-thought--step-summary');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user().click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should be reachable header → pills → textarea via Tab key without stopping on the log', async () => {
    renderStory(Stories.InDrawer);
    await user().click(byId('chat-trigger'));
    expect(byId('wally')).toBeVisible();
    // Last header action; Tab walks the log's own controls, then the pills, then the textarea.
    within(byId('wally')).getByRole('button', { name: 'Close chat' }).focus();
    const visited: (string | null)[] = [];
    for (let i = 0; i < 60 && visited.at(-1) !== 'wally--input--textarea'; i++) {
      await user().tab();
      visited.push(document.activeElement?.getAttribute('data-testid') ?? null);
    }
    expect(visited).not.toContain('wally--body');
    expect(visited.at(-1)).toBe('wally--input--textarea');
    const firstPill = visited.indexOf('wally--suggestion-0');
    expect(firstPill).toBeGreaterThanOrEqual(0);
    // After the first pill: only pills, then the textarea.
    expect(visited.slice(firstPill, -1).every(id => id?.startsWith('wally--suggestion-'))).toBe(
      true,
    );
  });

  it('Should be reachable pills → textarea via Tab key', async () => {
    renderStory(Stories.Empty);
    byId('wally--suggestion-0').focus();
    for (const index of [1, 2]) {
      await user().tab();
      expect(byId(`wally--suggestion-${index}`)).toHaveFocus();
    }
    await user().tab();
    expect(textarea()).toHaveFocus();
    expect(log()).toHaveAttribute('tabindex', '-1');
  });

  it('Should be marked aria-busy on the log via a streaming reply', async () => {
    renderStory(Stories.StreamingSimulation, { speed: 1 });
    expect(log()).toHaveAttribute('aria-busy', 'false');
    await user().click(byId('wally--suggestion-0'));
    expect(log()).toHaveAttribute('aria-busy', 'true');
    await runFor(WHOLE_RUN);
    expect(log()).toHaveAttribute('aria-busy', 'false');
  });

  it('Should be stoppable via Escape key without closing the drawer', async () => {
    renderStory(Stories.InDrawer);
    await user().click(byId('chat-trigger'));
    expect(screen.getByRole('dialog', { name: 'Wally' })).toBeVisible();
    await user().type(textarea(), 'Show top attacks{Enter}');
    expect(submit()).toHaveAccessibleName('Stop response');
    await user().keyboard('{Escape}');
    expect(submit()).toHaveAccessibleName('Send');
    expect(byId('wally')).toBeVisible();
  });
});
