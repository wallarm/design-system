// The scenarios of components/Toast/Toast.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Toast.stories';

describe('Close Button', () => {
  it('Close button - keyboard accessible', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    const still = ofType(screen.getByText(/^static/).parentElement, HTMLElement);
    await user.click(within(still).getByRole('button', { name: 'Success' }));
    const title = await screen.findByText('Success!');

    const close = screen.getByRole('button', { name: 'Close' });
    act(() => close.focus());
    expect(close).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(title).not.toBeInTheDocument());
  });
});

describe('Interactions', () => {
  it('Shows three toasts; the fourth comes in when the front one closes', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    const still = ofType(screen.getByText(/^static/).parentElement, HTMLElement);
    for (const name of ['Success', 'Error', 'Warning', 'Info']) {
      await user.click(within(still).getByRole('button', { name }));
    }
    const toastOf = async (title: string) =>
      ofType((await screen.findByText(title)).closest('[role=status]'), HTMLElement);
    const fourth = await toastOf('Success!');
    const front = await toastOf('New update available');
    // Rendered behind the stack but hidden, so it can slide in instead of popping in.
    expect(fourth.style.visibility).toBe('hidden');

    await user.click(within(front).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(fourth.style.visibility).not.toBe('hidden'));
  });
});
