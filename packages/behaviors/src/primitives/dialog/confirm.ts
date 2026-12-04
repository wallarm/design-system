// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `confirm()` on our dialog (`components/dialog/alert-dialog.ts`): an alert dialog is our dialog
// with `role: 'alertdialog'` and `closeOnOutsidePress: false`, so only the controller and
// `confirm()` are ported (R305).
import { type Overlays, overlays as sharedOverlays } from '../../behaviors/overlays';
import {
  type ControllerSubscription,
  createController,
  isControllerAttached,
} from '../../kernel/controller';
import type { DialogApi } from './dialogPrimitive';

/**
 * What `confirm()` asks, which the overlay host's alert dialog shows.
 * @experimental
 */
export type ConfirmOptions = {
  title: string;
  description?: string;
  /** @defaultValue "Continue" */
  confirmLabel?: string;
  /** @defaultValue "Cancel" */
  cancelLabel?: string;
  /** `destructive` colors the agreeing button as a destructive action. */
  tone?: 'default' | 'destructive';
  /** Marks the agreeing button `data-agent-human`, so an agent step on it is refused. */
  requiresHuman?: boolean;
};

/**
 * One question the overlay host renders: an alert dialog with `controller` and the `payload`.
 * The host calls `open()` once the dialog is mounted and `done()` once it has finished closing.
 * @experimental
 */
export type ConfirmEntry<P = ConfirmOptions> = {
  controller: DialogApi;
  payload?: P;
  open(): void;
  done(): void;
};

/**
 * Opens, closes and inspects an alert dialog from outside it. Pass it as the `controller` option.
 * `open()` resolves once it closes, with why and the `value` of the Close part that closed it.
 * @experimental
 */
export function createAlertDialogController<_P = unknown>(): DialogApi & ControllerSubscription {
  return createController<DialogApi>();
}

/**
 * Asks a question with an alert dialog and resolves with the answer, for
 * `if (await confirm({ title: "Delete it?" })) remove()`. With your own alert dialog, pass it
 * `confirm.controller` and give the Close part that agrees `value="confirm"`. Without one, the
 * overlay host renders an alert dialog from the options, one question at a time. Any other close,
 * like Cancel or Escape, resolves `false`.
 * @experimental
 */
export function createConfirm<P = ConfirmOptions>({
  overlays = sharedOverlays,
}: {
  /**
   * The registry whose host renders the alert dialog when you render none.
   * @defaultValue the shared `overlays`
   */
  overlays?: Overlays;
} = {}): ((payload?: P) => Promise<boolean>) & { controller: DialogApi & ControllerSubscription } {
  const controller = createAlertDialogController<P>();
  // Each question waits for the one before it, so an answer never goes to the wrong question.
  let previous: Promise<unknown> = Promise.resolve();
  let unanswered = 0;
  // Questions the host has mounted and not finished closing. A count, not a flag: an earlier
  // question's `done()` can land after the next one mounted (a host with an exit animation).
  let hosted = 0;
  const own = () => isControllerAttached(controller) && hosted === 0;

  const ask = (payload?: P) =>
    new Promise<boolean>(resolve => {
      let opened = false;
      let finished = false;
      const open = () => {
        // Once, even when a framework runs the host's effect twice, like React's StrictMode.
        if (opened) return;
        opened = true;
        controller.open({ payload }).then(({ reason, returnValue }) => {
          // Ours (R305): our dialog settles `open()` with `unmount` when it disconnects, which
          // StrictMode's rehearsal does too. Not an answer: open it again once it's back.
          if (reason === 'unmount') {
            opened = false;
            if (isControllerAttached(controller)) open();
            return;
          }
          resolve(returnValue === 'confirm');
        });
      };
      const id = overlays.mount('confirm', {
        controller,
        payload,
        open,
        done: () => {
          if (finished) return;
          finished = true;
          hosted--;
          overlays.unmount(id);
          // The open dialog answers itself, even when it settles after this.
          // A host that went away before opening it counts as a no.
          if (!opened) resolve(false);
        },
      } satisfies ConfirmEntry<P>);
      hosted++;
    });

  const answer = (payload?: P) =>
    own()
      ? controller.open({ payload }).then(({ returnValue }) => returnValue === 'confirm')
      : ask(payload);

  const confirm = (payload?: P) => {
    // Your idle alert dialog opens at once, in the press that asked.
    const asked = !unanswered && own() ? answer(payload) : previous.then(() => answer(payload));
    unanswered++;
    asked.then(() => unanswered--);
    previous = asked;
    return asked;
  };
  return Object.assign(confirm, {
    /** The alert dialog's controller. Pass it as the `controller` option of your own alert dialog. */
    controller,
  });
}

/**
 * Asks a question and resolves with the answer, through the overlay host's alert dialog:
 * `if (await confirm({ title: "Delete this project?" })) remove()`.
 * @experimental
 */
export const confirm = /* @__PURE__ */ createConfirm();
