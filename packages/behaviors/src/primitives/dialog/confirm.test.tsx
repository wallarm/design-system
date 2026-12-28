// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `alert-dialog.test.ts`, on our React dialog parts: `confirm()` with your own alert dialog, and
// with a signal (855ceed5); the host cases render `OverlayHost`.
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { createOverlays } from '../../behaviors/popups-and-layers/overlays';
import { prop } from '../../kernel/narrow';
import { OverlayHost } from '../../react/OverlayHost';
import * as Dialog from '../../react/parts/dialog/Dialog';
import { settle } from '../../testing/input';
import { createConfirm } from './confirm';

type Question = { name: string };

/** Calls `open` or `done` of a hosted question (`ConfirmEntry`), which overlays keep untyped. */
function run(entry: unknown, method: 'open' | 'done') {
  const call = prop(entry, method);
  if (typeof call !== 'function') throw new Error(`Expected the entry to have ${method}()`);
  call();
}

function Name() {
  const name = Dialog.useDialogState((_state, api) => {
    const given = prop(api.payload(), 'name');
    return typeof given === 'string' ? given : undefined;
  });
  return <>{name}</>;
}

describe('confirm with your own alert dialog', () => {
  function setup() {
    const confirm = createConfirm<Question>();
    render(
      <Dialog.Root controller={confirm.controller} role='alertdialog' closeOnOutsidePress={false}>
        <Dialog.Content data-testid='question'>
          <Dialog.Title>
            <Name />
          </Dialog.Title>
          <Dialog.Close data-testid='no'>No</Dialog.Close>
          <Dialog.Close data-testid='yes' value='confirm'>
            Yes
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>,
    );
    return confirm;
  }
  const shown = () => screen.queryByTestId('question')?.querySelector('h2')?.textContent;
  const press = async (id: string) => {
    fireEvent.click(screen.getByTestId(id));
    await act(settle);
  };

  it('a question asked while another is open waits for it, and gets its own answer', async () => {
    const confirm = setup();
    let first: Promise<boolean> | undefined;
    let second: Promise<boolean> | undefined;
    act(() => {
      first = confirm({ name: 'Acme' });
      second = confirm({ name: 'Globex' });
    });
    expect(shown()).toBe('Acme');
    await press('no');
    expect(await first).toBe(false);
    await waitFor(() => expect(shown()).toBe('Globex'));
    await press('yes');
    expect(await second).toBe(true);
  });

  it('an idle alert dialog opens at once', async () => {
    const confirm = setup();
    let first: Promise<boolean> | undefined;
    act(() => {
      first = confirm({ name: 'Acme' });
    });
    await press('yes');
    expect(await first).toBe(true);
    let second: Promise<boolean> | undefined;
    act(() => {
      second = confirm({ name: 'Globex' });
    });
    expect(shown()).toBe('Globex');
    await press('no');
    expect(await second).toBe(false);
  });
});

describe('confirm with a signal', () => {
  function setup() {
    const confirm = createConfirm<Question>();
    render(
      <Dialog.Root controller={confirm.controller} role='alertdialog' closeOnOutsidePress={false}>
        <Dialog.Content data-testid='question'>
          <Dialog.Title>
            <Name />
          </Dialog.Title>
          <Dialog.Close data-testid='no'>No</Dialog.Close>
          <Dialog.Close data-testid='yes' value='confirm'>
            Yes
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>,
    );
    return confirm;
  }
  const shown = () => screen.queryByTestId('question')?.querySelector('h2')?.textContent;
  const open = () => confirm_.controller.isOpen();
  let confirm_: ReturnType<typeof setup>;
  const press = async (id: string) => {
    fireEvent.click(screen.getByTestId(id));
    await act(settle);
  };

  it('an abort closes the open question and resolves false', async () => {
    confirm_ = setup();
    const stop = new AbortController();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm_({ name: 'Acme' }, { signal: stop.signal });
    });
    expect(open()).toBe(true);
    act(() => stop.abort());
    expect(await answer).toBe(false);
    await act(settle);
    expect(open()).toBe(false);
  });

  it('a waiting question that aborts resolves false at once, and the next one is asked', async () => {
    confirm_ = setup();
    const stop = new AbortController();
    let first: Promise<boolean> | undefined;
    let second: Promise<boolean> | undefined;
    let third: Promise<boolean> | undefined;
    act(() => {
      first = confirm_({ name: 'Acme' });
      second = confirm_({ name: 'Globex' }, { signal: stop.signal });
      third = confirm_({ name: 'Initech' });
    });
    stop.abort();
    expect(await second).toBe(false);
    await press('no');
    expect(await first).toBe(false);
    await waitFor(() => expect(shown()).toBe('Initech'));
    await press('yes');
    expect(await third).toBe(true);
  });

  it('an abort after the answer leaves the answer and the next question alone', async () => {
    confirm_ = setup();
    const stop = new AbortController();
    let first: Promise<boolean> | undefined;
    act(() => {
      first = confirm_({ name: 'Acme' }, { signal: stop.signal });
    });
    await press('yes');
    expect(await first).toBe(true);
    let second: Promise<boolean> | undefined;
    act(() => {
      second = confirm_({ name: 'Globex' });
    });
    expect(shown()).toBe('Globex');
    act(() => stop.abort());
    await act(settle);
    expect(await first).toBe(true);
    expect(shown()).toBe('Globex');
    await press('no');
    expect(await second).toBe(false);
  });

  it('an already aborted signal never asks', async () => {
    confirm_ = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm_({ name: 'Acme' }, { signal: AbortSignal.abort() });
    });
    expect(await answer).toBe(false);
    expect(open()).toBe(false);
  });

  it('with no host, an abort takes the question off the overlays and resolves false', async () => {
    const overlays = createOverlays();
    const confirm = createConfirm({ overlays });
    const stop = new AbortController();
    const answer = confirm({ title: 'Delete it?' }, { signal: stop.signal });
    await waitFor(() => expect(overlays.entries()).toHaveLength(1));
    stop.abort();
    expect(await answer).toBe(false);
    expect(overlays.entries()).toHaveLength(0);
  });

  it('an abort closes the question a host opened', async () => {
    const overlays = createOverlays();
    const confirm = createConfirm({ overlays });
    render(<OverlayHost overlays={overlays} />);
    const stop = new AbortController();
    let answer: Promise<boolean> | undefined;
    await act(async () => {
      answer = confirm({ title: 'Delete it?' }, { signal: stop.signal });
    });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeNull());
    act(() => stop.abort());
    expect(await answer).toBe(false);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await waitFor(() => expect(overlays.entries()).toHaveLength(0));
  });

  it('a question a host gave up before opening, aborted later, leaves the next question to the host', async () => {
    const overlays = createOverlays();
    const confirm = createConfirm<Question>({ overlays });
    overlays.attachHost();
    const stop = new AbortController();
    const first = confirm({ name: 'Archive it?' }, { signal: stop.signal });
    await waitFor(() => expect(overlays.entries()).toHaveLength(1));
    run(overlays.entries()[0]?.data, 'done');
    expect(await first).toBe(false);
    const second = confirm({ name: 'Delete it?' });
    await waitFor(() => expect(overlays.entries()).toHaveLength(1));
    const entry = overlays.entries()[0]?.data;
    // A hosted question drives `confirm.controller`, the one alert dialog.
    expect(prop(entry, 'controller')).toBe(confirm.controller);
    render(
      <Dialog.Root controller={confirm.controller} role='alertdialog' closeOnOutsidePress={false}>
        <Dialog.Content data-testid='question'>
          <Dialog.Close data-testid='yes' value='confirm'>
            Yes
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>,
    );
    act(() => run(entry, 'open'));
    stop.abort();
    act(() => {
      confirm({ name: 'Rename it?' });
    });
    await press('yes');
    expect(await second).toBe(true);
    await waitFor(() => expect(overlays.entries()).toHaveLength(2));
    // The third waits for the host, not for the alert dialog that answered the second.
    expect(confirm.controller.isOpen()).toBe(false);
  });
});
