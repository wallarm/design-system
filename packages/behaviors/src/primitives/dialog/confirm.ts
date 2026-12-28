// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `confirm()` on our dialog (`components/dialog/alert-dialog.ts`): an alert dialog is our dialog
// with `role: 'alertdialog'`, which keeps it modal and open on an outside press (the primitive's
// alert defaults), so only the controller and `confirm()` are ported (R305).
import {
  type Overlays,
  overlays as sharedOverlays,
} from '../../behaviors/popups-and-layers/overlays';
import {
  type ControllerSubscription,
  createController,
  isControllerAttached,
} from '../../kernel/controller';
import { isRecord } from '../../kernel/narrow';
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
 * A question as `OverlayHost` hands it to its `confirm` renderer. The registry is shared by every
 * copy of the package and every `createConfirm`, so the payload is `unknown` (read it with
 * `confirmQuestion`) and the controller is only something to pass to an alert dialog's Root.
 * @experimental
 */
export type HostedConfirm = {
  controller: object;
  payload?: unknown;
  open(): void;
  done(): void;
};

/**
 * Whether a registry entry's data is a question `createConfirm` put there (of any copy).
 * @internal
 */
export const isHostedConfirm = (data: unknown): data is HostedConfirm =>
  isRecord(data) &&
  isRecord(data.controller) &&
  typeof data.open === 'function' &&
  typeof data.done === 'function';

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

/**
 * A hosted question's payload as `ConfirmOptions`: what isn't of its type is left out.
 * @experimental
 */
export function confirmQuestion(payload: unknown): Partial<ConfirmOptions> {
  if (!isRecord(payload)) return {};
  const { tone, requiresHuman } = payload;
  return {
    title: text(payload.title),
    description: text(payload.description),
    confirmLabel: text(payload.confirmLabel),
    cancelLabel: text(payload.cancelLabel),
    tone: tone === 'default' || tone === 'destructive' ? tone : undefined,
    requiresHuman: typeof requiresHuman === 'boolean' ? requiresHuman : undefined,
  };
}

/**
 * What one `confirm()` call takes besides its payload.
 * @experimental
 */
export type ConfirmCallOptions = {
  /** Withdraws the question when it aborts: an open dialog closes, a waiting one never opens, and it resolves `false`. */
  signal?: AbortSignal;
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
 * like Cancel or Escape, resolves `false`, and so does an abort of the `signal` passed as
 * `confirm(payload, { signal })`.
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
} = {}): ((payload?: P, options?: ConfirmCallOptions) => Promise<boolean>) & {
  controller: DialogApi & ControllerSubscription;
} {
  const controller = createAlertDialogController<P>();
  // Each question waits for the one before it, so an answer never goes to the wrong question.
  let previous: Promise<unknown> = Promise.resolve();
  let unanswered = 0;
  // Questions the host has mounted and not finished closing. A count, not a flag: an earlier
  // question's `done()` can land after the next one mounted (a host with an exit animation).
  let hosted = 0;
  const own = () => isControllerAttached(controller) && hosted === 0;

  const ask = (payload: P | undefined, signal?: AbortSignal) =>
    new Promise<boolean>(resolve => {
      let opened = false;
      let finished = false;
      const leave = () => {
        if (finished) return false;
        finished = true;
        hosted--;
        overlays.unmount(id);
        return true;
      };
      // An abort before the host opened it takes the question off the overlays; an open one
      // closes through `open()`'s own signal.
      const withdraw = () => {
        if (!opened && leave()) resolve(false);
      };
      const open = () => {
        // Once, even when a framework runs the host's effect twice, like React's StrictMode.
        if (opened) return;
        opened = true;
        void controller.open({ payload, signal }).then(({ reason, returnValue }) => {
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
          signal?.removeEventListener('abort', withdraw);
          if (!leave()) return;
          // The open dialog answers itself, even when it settles after this.
          // A host that went away before opening it counts as a no.
          if (!opened) resolve(false);
        },
      } satisfies ConfirmEntry<P>);
      hosted++;
      signal?.addEventListener('abort', withdraw, { once: true });
    });

  const answer = (payload: P | undefined, signal?: AbortSignal) => {
    if (signal?.aborted) return Promise.resolve(false);
    return own()
      ? controller.open({ payload, signal }).then(({ returnValue }) => returnValue === 'confirm')
      : ask(payload, signal);
  };

  // A waiting question resolves `false` at once on abort; its turn in the queue still passes.
  const withdrawable = (asked: Promise<boolean>, signal: AbortSignal) =>
    new Promise<boolean>(resolve => {
      if (signal.aborted) {
        resolve(false);
        return;
      }
      const withdraw = () => resolve(false);
      signal.addEventListener('abort', withdraw, { once: true });
      void asked.then(answered => {
        signal.removeEventListener('abort', withdraw);
        resolve(answered);
      });
    });

  const confirm = (payload?: P, { signal }: ConfirmCallOptions = {}) => {
    // Your idle alert dialog opens at once, in the press that asked.
    const asked =
      !unanswered && own() ? answer(payload, signal) : previous.then(() => answer(payload, signal));
    unanswered++;
    void asked.then(() => unanswered--);
    previous = asked;
    return signal ? withdrawable(asked, signal) : asked;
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
