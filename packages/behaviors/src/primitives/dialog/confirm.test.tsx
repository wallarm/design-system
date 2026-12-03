// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `alert-dialog.test.ts`, on our React dialog parts: `confirm()` with your own alert dialog.
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as Dialog from '../../react/parts/dialog/Dialog';
import { settle } from '../../testing/input';
import { createConfirm } from './confirm';

type Question = { name: string };

function Name() {
  const name = Dialog.useDialogState(
    (_state, api) => (api.payload() as Question | undefined)?.name,
  );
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
    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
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
    let first!: Promise<boolean>;
    act(() => {
      first = confirm({ name: 'Acme' });
    });
    await press('yes');
    expect(await first).toBe(true);
    let second!: Promise<boolean>;
    act(() => {
      second = confirm({ name: 'Globex' });
    });
    expect(shown()).toBe('Globex');
    await press('no');
    expect(await second).toBe(false);
  });
});
