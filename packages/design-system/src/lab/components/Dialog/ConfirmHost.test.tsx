import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ConfirmOptions, confirm } from '@wallarm-org/behaviors';

import { Button } from '../../../components/Button';
import { DIALOG_SIZES } from '../../../components/Dialog/constants';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import { ConfirmHost } from './ConfirmHost';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './index';

const flush = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

// Asks through the shared `confirm()` the host renders; every test answers what it asked, so the
// next question isn't queued behind it.
async function ask(options: ConfirmOptions) {
  let asked: Promise<boolean> | undefined;
  await act(async () => {
    asked = confirm(options);
  });
  await flush();
  // Wrapped, so awaiting `ask` doesn't wait for the answer.
  return { asked: defined(asked, 'the confirm() promise') };
}

afterEach(cleanup);

const QUESTION = { title: 'Delete project?', description: 'It can’t be undone.' };

describe('ConfirmHost', () => {
  it('ConfirmHost renders the lab dialog look', async () => {
    const { asked } = await ask(QUESTION);
    const hand = (
      <Dialog data-testid='ask' defaultOpen width={DIALOG_SIZES.small}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{QUESTION.title}</DialogTitle>
            <DialogDescription>{QUESTION.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='outline' color='neutral' size='large'>
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant='primary' color='brand' size='large'>
                Continue
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
    // The question waits in the shared overlays while no host is mounted.
    expect(await lookParity(<ConfirmHost data-testid='ask' />, hand, { prepare: flush })).toBe('');
    render(<ConfirmHost data-testid='ask' />);
    await flush();
    await userEvent.click(screen.getByTestId('ask--cancel'));
    expect(await asked).toBe(false);
  });

  it('a destructive tone colors the confirm button destructive', async () => {
    render(
      <>
        <ConfirmHost data-testid='ask' />
        <Button data-testid='reference' variant='primary' color='destructive' size='large'>
          Delete
        </Button>
      </>,
    );
    const { asked } = await ask({ title: 'Delete?', confirmLabel: 'Delete', tone: 'destructive' });
    expect(screen.getByTestId('ask--confirm').className).toBe(
      screen.getByTestId('reference').className,
    );
    await userEvent.click(screen.getByTestId('ask--confirm'));
    expect(await asked).toBe(true);
  });

  it('an alertdialog focuses its first Close part and stays open on an outside press', async () => {
    render(
      <>
        <button type='button' data-testid='page'>
          Page
        </button>
        <ConfirmHost data-testid='ask' />
      </>,
    );
    const { asked } = await ask(QUESTION);
    await act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    await flush();
    // The header's close is the first Close part, before Cancel.
    expect(screen.getByTestId('ask--close')).toHaveFocus();
    expect(screen.getByTestId('ask--content')).toHaveAttribute('aria-modal', 'true');
    await userEvent.click(document.body);
    expect(screen.getByTestId('ask--content')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('ask--cancel'));
    expect(await asked).toBe(false);
  });

  it('test ids cascade', async () => {
    render(<ConfirmHost data-testid='ask' />);
    const { asked } = await ask({ title: 'Leave?', requiresHuman: true });
    expect(screen.getByTestId('ask--content')).toHaveAttribute('role', 'alertdialog');
    expect(screen.getByTestId('ask--title')).toHaveTextContent('Leave?');
    expect(screen.getByTestId('ask--confirm')).toHaveAttribute('data-agent-human', 'Leave?');
    await userEvent.click(screen.getByTestId('ask--cancel'));
    expect(await asked).toBe(false);
  });
});
