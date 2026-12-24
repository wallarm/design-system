// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK's "useAsyncOptions loads once React mounts" test (packages/react/test/lifecycle.test.tsx).
import { StrictMode } from 'react';

import { expect, test } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { useAsyncOptions } from './useAsyncOptions';

const signals: AbortSignal[] = [];
const load = (_query: string, { signal }: { signal: AbortSignal }) => {
  signals.push(signal);
  return new Promise<string[]>(() => {
    /* never settles */
  });
};

function Options() {
  const { status } = useAsyncOptions(load, { immediate: true });
  return <p>{status}</p>;
}

test('useAsyncOptions loads once React mounts, not while rendering, and cancels on unmount', async () => {
  signals.length = 0;
  expect(renderToString(<Options />)).toContain('loading');
  expect(signals).toHaveLength(0);
  const view = render(
    <StrictMode>
      <Options />
    </StrictMode>,
  );
  await act(() => Promise.resolve());
  expect(view.container.textContent).toBe('loading');
  expect(signals).toHaveLength(1);
  view.unmount();
  await act(() => Promise.resolve());
  expect(signals.map(signal => signal.aborted)).toEqual([true]);
});
