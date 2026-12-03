// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A set step that waited for a late take lets the change render before the next step. Ours:
// React checkbox parts stand in for `bind`, the owner's late take is a rerender, and the
// inert component's refusal is our "takes no … now" until upstream's "is behind what is open"
// (cede51f3) lands with Task 12.
import { afterEach, expect, it, rs } from '@rstest/core';
import { cleanup, render, screen } from '@testing-library/react';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
  rs.useRealTimers();
});

// A checkbox with its label, the way the lab renders one.
function Terms({
  text,
  testId,
  ...props
}: {
  text: string;
  testId: string;
  checked?: boolean;
  onCheckedChange?: (checked: unknown) => void;
}) {
  return (
    <Checkbox.Root {...props}>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input data-testid={testId} />
    </Checkbox.Root>
  );
}

it('a step after a change its parent takes late waits for the page to render it', async () => {
  rs.useFakeTimers();
  const page = (checked: boolean) => (
    <>
      <main data-testid='main'>
        <Terms text='Accept the terms' testId='terms' />
      </main>
      <Terms text='Show the panel' testId='panel' checked={checked} onCheckedChange={takeLate} />
    </>
  );
  // Like a parent that opens a modal after a request, which then renders
  // a moment after its state, making the page behind it inert.
  function takeLate(checked: unknown) {
    setTimeout(() => {
      view.rerender(page(checked === true));
      setTimeout(() => screen.getByTestId('main').setAttribute('inert', ''), 30);
    }, 100);
  }
  const view = render(page(false));
  const agent = createAgent();
  const outcome = agent.act({
    steps: [
      { ref: 'Show the panel', action: 'setChecked', args: [true] },
      { ref: 'Accept the terms', action: 'setChecked', args: [true] },
    ],
  });
  await rs.advanceTimersByTimeAsync(2000);
  expect((await outcome).error?.message).toMatch(/takes no setChecked now/);
  expect((screen.getByTestId('terms') as HTMLInputElement).checked).toBe(false);
});
