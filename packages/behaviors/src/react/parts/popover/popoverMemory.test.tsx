// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `packages/core/test/popover-memory.test.ts`, on the React parts.

import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

import { afterEach, beforeEach, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { Content, Positioner, Root, Trigger } from './Popover';

setFlagsFromString('--expose-gc');
const exposed: unknown = runInNewContext('gc');
if (typeof exposed !== 'function') throw new Error('No gc: run with --expose-gc');
const gc = (): void => {
  exposed();
};

const Fixture = ({ open }: { open: boolean }) => (
  <Root open={open}>
    <Trigger>Profile</Trigger>
    <Positioner>
      <Content aria-label='Profile' data-testid='content'>
        <input aria-label='Name' />
      </Content>
    </Positioner>
  </Root>
);

// Ours: rstest keeps every timer it ran, and what its callback holds, until the file ends; fake
// timers don't.
beforeEach(() => {
  rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  rs.useRealTimers();
});
const settle = () => act(async () => rs.runAllTimers());

it('a closed popover lets go of the content it unmounted', async () => {
  const { rerender } = render(<Fixture open />);
  await settle();
  const content = new WeakRef(screen.getByTestId('content'));
  rerender(<Fixture open={false} />);
  await settle();
  expect(screen.queryByTestId('content')).toBeNull();
  // Ours: React keeps the previous tree for one more render, and jsdom the last element it styled.
  rerender(<Fixture open={false} />);
  getComputedStyle(document.body).getPropertyValue('display');
  await new Promise(resolve => setImmediate(resolve));
  gc();
  expect(content.deref()).toBeUndefined();
});
