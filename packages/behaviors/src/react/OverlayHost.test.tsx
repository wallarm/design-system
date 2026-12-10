// What `OverlayHost` renders for `confirm()` (R305): one question at a time, in order, an
// alertdialog an outside press leaves open, and a `requiresHuman` answer only a person can give.
import { StrictMode } from 'react';
import { afterEach, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '../agent';
import { createOverlays } from '../behaviors/popups-and-layers/overlays';
import {
  type ConfirmEntry,
  type ConfirmOptions,
  createConfirm,
} from '../primitives/dialog/confirm';
import { keys, settle } from '../testing/input';
import { OverlayHost } from './OverlayHost';
import * as Dialog from './parts/dialog/Dialog';

afterEach(() => {
  rs.useRealTimers();
  rs.restoreAllMocks();
});

function setup(host = true) {
  const overlays = createOverlays();
  const confirm = createConfirm({ overlays });
  if (host) render(<OverlayHost overlays={overlays} />);
  return confirm;
}

// Whether a promise has settled by now, and with what.
function track<T>(promise: Promise<T>) {
  const seen: { done: boolean; value?: T } = { done: false };
  promise.then(value => {
    seen.done = true;
    seen.value = value;
  });
  return seen;
}

const flush = () => act(settle);
const question = () => screen.queryByRole('alertdialog');
const button = (name: string) => screen.getByRole('button', { name });

it('two questions asked at once are answered in order', async () => {
  const confirm = setup();
  let a!: Promise<boolean>;
  let b!: Promise<boolean>;
  await act(async () => {
    a = confirm({ title: 'One' });
    b = confirm({ title: 'Two' });
  });
  await flush();
  expect(question()).toHaveTextContent('One');
  fireEvent.click(button('Continue'));
  expect(await a).toBe(true);
  await flush();
  await flush();
  expect(question()).toHaveTextContent('Two');
  await act(() => keys(document, ['Escape']));
  expect(await b).toBe(false);
});

it("an agent can't answer a requiresHuman confirm, a person can", async () => {
  const confirm = setup();
  let asked!: Promise<boolean>;
  await act(async () => {
    asked = confirm({ title: 'Delete?', requiresHuman: true });
  });
  await flush();
  const answer = track(asked);
  expect(button('Continue')).toHaveAttribute('data-agent-human', 'Delete?');
  const agent = createAgent();
  const ref = agent.snapshot().find(component => component.component === 'dialog')?.ref ?? '';
  const outcome = await agent.act({ steps: [{ ref, action: 'press', args: ['Continue'] }] });
  expect(outcome.ok).toBe(false);
  expect(outcome.error?.message).toBe('Needs a person: Delete?');
  await flush();
  expect(question()).toBeInTheDocument();
  expect(answer.done).toBe(false);
  await userEvent.click(button('Continue'));
  expect(await asked).toBe(true);
});

it('confirm() stays pending under StrictMode and resolves true on Continue', async () => {
  const overlays = createOverlays();
  const confirm = createConfirm({ overlays });
  render(
    <StrictMode>
      <OverlayHost overlays={overlays} />
    </StrictMode>,
  );
  let asked!: Promise<boolean>;
  await act(async () => {
    asked = confirm({ title: 'Leave?' });
  });
  await flush();
  await flush();
  const answer = track(asked);
  await flush();
  expect(answer.done).toBe(false);
  expect(question()).toHaveTextContent('Leave?');
  fireEvent.click(button('Continue'));
  expect(await asked).toBe(true);
});

it('with no host mounted, DEV warns WDS-B040 and the question waits', async () => {
  rs.useFakeTimers();
  const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  const confirm = setup(false);
  const answer = track(confirm({ title: 'Nobody hears' }));
  await rs.advanceTimersByTimeAsync(1000);
  expect(warn).toHaveBeenCalledWith(
    '[behaviors] A confirm opened, but no host renders it. (WDS-B040)',
  );
  expect(answer.done).toBe(false);
});

it("the dialog is an alertdialog that an outside press doesn't close", async () => {
  const confirm = setup();
  let asked!: Promise<boolean>;
  await act(async () => {
    asked = confirm({ title: 'Discard?' });
  });
  await flush();
  const answer = track(asked);
  expect(question()).toHaveAttribute('aria-modal', 'true');
  const outside = document.body;
  outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
  outside.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }));
  fireEvent.click(outside);
  await flush();
  expect(question()).toBeInTheDocument();
  expect(answer.done).toBe(false);
  fireEvent.click(button('Cancel'));
  expect(await asked).toBe(false);
});

// A host renderer whose exit outlasts the answer: `done()` waits until the test releases it.
const late: (() => void)[] = [];
function SlowExit({ entry }: { entry: ConfirmEntry }) {
  const title = (entry.payload as ConfirmOptions | undefined)?.title;
  const handleOpenChangeComplete = (open: boolean) => {
    if (!open) late.push(entry.done);
  };
  return (
    <Dialog.Root
      controller={entry.controller}
      role='alertdialog'
      closeOnOutsidePress={false}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      <Dialog.Content>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Close value='confirm'>Continue</Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  );
}

it("an earlier question's late done() doesn't hand the next question to a dialog still closing", async () => {
  late.length = 0;
  const overlays = createOverlays();
  const confirm = createConfirm({ overlays });
  render(<OverlayHost overlays={overlays} confirm={SlowExit} />);
  let a!: Promise<boolean>;
  let b!: Promise<boolean>;
  let c!: Promise<boolean>;
  await act(async () => {
    a = confirm({ title: 'One' });
    b = confirm({ title: 'Two' });
    c = confirm({ title: 'Three' });
  });
  await flush();
  fireEvent.click(button('Continue'));
  expect(await a).toBe(true);
  await flush();
  await flush();
  // One finishes closing while Two is up; a host that reports it twice counts once.
  act(() => {
    const done = late.shift();
    done?.();
    done?.();
  });
  expect(question()).toHaveTextContent('Two');
  fireEvent.click(button('Continue'));
  expect(await b).toBe(true);
  await flush();
  await flush();
  // Three gets a dialog of its own while Two is still closing.
  expect(overlays.entries()).toHaveLength(2);
  expect(question()).toHaveTextContent('Three');
  const answer = track(c);
  fireEvent.click(button('Continue'));
  await flush();
  expect(answer).toEqual({ done: true, value: true });
});
