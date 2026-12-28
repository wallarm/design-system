import { expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createAgent } from '@wallarm-org/behaviors/agent';

import { Toolbar, ToolbarItem } from '../lab/components/Toolbar';
import { captureAnalyticsClicks } from './captureAnalyticsClicks';

it("records a person's click and skips the agent's press", async () => {
  const agent = createAgent({ announce: false });
  const spy = captureAnalyticsClicks();
  render(
    <Toolbar aria-label='Format'>
      <ToolbarItem data-analytics-id='BOLD' data-testid='bold'>
        Bold
      </ToolbarItem>
    </Toolbar>,
  );

  const outcome = await agent.act({ steps: [{ ref: 'Format', action: 'press', args: ['Bold'] }] });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(spy).not.toHaveBeenCalled();

  await userEvent.click(screen.getByTestId('bold'));
  expect(spy.mock.calls).toEqual([['BOLD']]);
});
