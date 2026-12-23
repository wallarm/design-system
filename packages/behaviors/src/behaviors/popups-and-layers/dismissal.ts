// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `dismissible` and `onDismissAttempt`, shared by every layer a person can
// dismiss: whether Escape, an outside press, focus leaving and an agent's close
// may close it, and what the app hears when one is refused. Ours: a drawer swipe is
// one more reason, no `sheet` or `refused`, and an agent's close counts as a dismissal (R356).
// Android's back gesture (`back`) from c0159a7b (ae79760a).
import { changeSource } from '../../kernel/source';
import type { ChangeSource } from '../../kernel/types';

/**
 * A dismissal made on purpose. `imperative` is `api.dismiss()`, which an agent's close calls; `swipe` a drawer dragged closed;
 * `back` Android's back gesture.
 * @experimental
 */
export type DismissAttemptReason = 'escape-key' | 'outside-press' | 'imperative' | 'swipe' | 'back';

/**
 * What `onDismissAttempt` receives: the dismissal that was refused.
 * @experimental
 */
export interface DismissAttemptDetails {
  reason: DismissAttemptReason;
  source: ChangeSource;
  event?: Event;
}

/**
 * The options a dismissable layer takes.
 * @experimental
 */
export interface DismissOptions {
  /**
   * Default true: whether Escape, Android's back, an outside press, focus leaving and an agent can close it.
   * Triggers, Close parts and your own code always can. Pass `false` while it holds unsaved work,
   * and ask in `onDismissAttempt`.
   */
  dismissible?: boolean;
  /**
   * Called when `dismissible` refused a dismissal made on purpose: Escape, an outside press or an
   * agent's close. Focus leaving is refused without it. Ask "Discard changes?" here.
   */
  onDismissAttempt?: (details: DismissAttemptDetails) => void;
}

/**
 * What a layer refuses beyond `dismissible`, like a dialog's closes while an action runs.
 * @experimental
 */
export interface DismissRules {
  /**
   * How a close is refused: `'attempt'` tells `onDismissAttempt` when someone tried on purpose,
   * `'silent'` refuses it without a word, and undefined leaves it to `dismissible`.
   */
  refusal?: (reason: string) => 'attempt' | 'silent' | undefined;
}

// UI SDK's `DismissAttemptReason` and `focus-out`; ours: `imperative` comes only from `dismiss()`,
// since `setOpen` never asks `allows`.
const isAttempt = (reason: string): reason is DismissAttemptReason =>
  /^(escape-key|outside-press|imperative|swipe|back)$/.test(reason);
const refusable = (reason: string) => reason === 'focus-out' || isAttempt(reason);

/**
 * The dismissal policy of a layer, from its options and any rules of its own:
 * `allows(reason, event)` decides a close, and tells the app of a refused attempt.
 * @experimental
 */
export function createDismissal(
  options: () => DismissOptions,
  rules: DismissRules = {},
): { allows(reason: string, event?: Event): boolean } {
  return {
    allows(reason, event) {
      const { dismissible = true, onDismissAttempt } = options();
      const refused =
        rules.refusal?.(reason) ?? (refusable(reason) && !dismissible ? 'attempt' : undefined);
      if (!refused) return true;
      // Focus leaving isn't a try to dismiss it, nor is a reason no one picks on purpose.
      if (refused === 'attempt' && isAttempt(reason)) {
        onDismissAttempt?.({
          reason,
          source: changeSource(reason, event),
          event,
        });
      }
      return false;
    },
  };
}
