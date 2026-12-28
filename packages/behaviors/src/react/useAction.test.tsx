// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The `button` action cases of `packages/core/test/toggle.test.ts` and `action-source.test.ts`, on
// our hook (the `button` primitive's cases are in `parts/button/Button.test.tsx`).
import type { MouseEvent } from 'react';

import { afterEach, beforeEach, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { type ActionDetails, popupResult } from '../behaviors/core/action';
import { setAnnouncer } from '../behaviors/platform/announce';
import { withSource } from '../kernel/source';
import { defined } from '../tests/dom';
import { useAction } from './useAction';

const said: string[] = [];
beforeEach(() => {
  said.length = 0;
  setAnnouncer(text => said.push(text));
});
afterEach(() => {
  setAnnouncer(undefined);
  rs.useRealTimers();
  rs.restoreAllMocks();
});

type Handler = (event: MouseEvent<HTMLElement>, details: ActionDetails) => unknown;

function Save({
  onSave,
  type = 'button',
  ...options
}: {
  onSave: Handler;
  type?: 'button' | 'submit';
  onActionError?: (error: unknown) => void;
  pendingAnnouncement?: string;
}) {
  const { pending, error, props } = useAction(onSave, options);
  return (
    <>
      <button data-testid='save' {...props} type={type}>
        Save
      </button>
      <output data-testid='state'>
        {pending ? 'pending' : typeof error === 'string' ? error : 'idle'}
      </output>
    </>
  );
}

const save = () => screen.getByTestId('save');
const state = () => screen.getByTestId('state').textContent;

// An action that waits until `finish` or `fail` runs.
function waiting() {
  let settle: { finish: () => void; fail: (error: unknown) => void } | undefined;
  const onSave = rs.fn<Handler>(
    () =>
      new Promise<void>((finish, fail) => {
        settle = { finish, fail };
      }),
  );
  return {
    onSave,
    finish: () => act(async () => defined(settle, 'the pending save').finish()),
    fail: (error: unknown) => act(async () => defined(settle, 'the pending save').fail(error)),
  };
}

it('a promise sets aria-busy until it settles', async () => {
  const { onSave, finish } = waiting();
  render(<Save onSave={onSave} />);
  const before = save().outerHTML;
  fireEvent.click(save());
  expect(save()).toHaveAttribute('aria-busy', 'true');
  expect(save()).toHaveAttribute('aria-disabled', 'true');
  expect(save()).toHaveAttribute('data-pending', '');
  expect(state()).toBe('pending');
  await finish();
  expect(save().outerHTML).toBe(before);
  expect(state()).toBe('idle');
});

it('"Loading" is announced only after a second', () => {
  rs.useFakeTimers();
  const { onSave } = waiting();
  render(<Save onSave={onSave} />);
  fireEvent.click(save());
  act(() => {
    rs.advanceTimersByTime(999);
  });
  expect(said).toEqual([]);
  act(() => {
    rs.advanceTimersByTime(1);
  });
  expect(said).toEqual(['Loading']);
});

it('a rejection reaches onActionError and error, not the console as unhandled', async () => {
  const unhandled = rs.fn();
  process.on('unhandledRejection', unhandled);
  const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  const onActionError = rs.fn();
  const { onSave, fail, finish } = waiting();
  render(<Save onSave={onSave} onActionError={onActionError} />);
  fireEvent.click(save());
  await fail('offline');
  await act(() => new Promise(resolve => setTimeout(resolve)));
  process.off('unhandledRejection', unhandled);
  expect(onActionError.mock.calls).toEqual([['offline']]);
  expect(state()).toBe('offline');
  expect(unhandled).not.toHaveBeenCalled();
  expect(warn.mock.calls).toEqual([[expect.stringContaining('(WDS-B031)')]]);
  // The next press clears it.
  fireEvent.click(save());
  await finish();
  expect(state()).toBe('idle');
});

it("a handler that opens a dialog isn't a wait", () => {
  const closed = popupResult(new Promise(() => undefined));
  render(<Save onSave={() => closed} />);
  fireEvent.click(save());
  expect(state()).toBe('idle');
  expect(save()).not.toHaveAttribute('aria-busy');
});

it("an agent's press passes source 'agent'", () => {
  const sources: string[] = [];
  render(<Save onSave={(_event, { source }) => sources.push(source)} />);
  act(() => withSource('agent', () => save().click()));
  act(() => save().click());
  expect(sources).toEqual(['agent', 'programmatic']);
});

it('a second press waits, and an unmount before it settles changes nothing', async () => {
  rs.useFakeTimers();
  const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
  const { onSave, finish } = waiting();
  const { unmount } = render(<Save onSave={onSave} />);
  // In one task, before React renders the first press.
  act(() => {
    save().click();
    save().click();
  });
  expect(onSave).toHaveBeenCalledTimes(1);
  unmount();
  await finish();
  rs.advanceTimersByTime(2000);
  expect(said).toEqual([]);
  expect(error).not.toHaveBeenCalled();
});

// Upstream's button prevents a refused press's click, so a submit button doesn't submit twice.
it('a refused press submits nothing', () => {
  const { onSave } = waiting();
  render(<Save onSave={onSave} type='submit' />);
  expect(fireEvent.click(save())).toBe(true);
  expect(fireEvent.click(save())).toBe(false);
});
