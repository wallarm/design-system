// The scenarios of components/Toast/Toast.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Toast.stories';

describe('Close Button', () => {
  it('Close button - keyboard accessible', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    const still = screen.getByText(/^static/).parentElement as HTMLElement;
    await user.click(within(still).getByRole('button', { name: 'Success' }));
    const title = await screen.findByText('Success!');

    const close = screen.getByRole('button', { name: 'Close' });
    act(() => close.focus());
    expect(close).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(title).not.toBeInTheDocument());
  });
});
