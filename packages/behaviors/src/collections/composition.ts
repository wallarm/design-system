// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `endComposition` reports through the component's `createChange`, forced, which logs,
// calls `on<Key>Change` and runs the watchers as upstream's `log`/`callbackName`/`watchers` did,
// and takes the store the composition is held in. `isAndroid` is `behaviors/shortcut.ts`'s.
import { isAndroid } from '../behaviors/focus-and-keys/shortcut';
import { isComposing } from '../kernel/events';
import type { Store } from '../kernel/types';

type ComposingState = { composingFrom: string | null };

const hangul = /[ᄀ-ᇿ㄰-㆏가-힯]/;

// Text an input method is still converting, like a half-typed とうk, follows the
// input, so a controlled value keeps it, but the list filters by the text from before.
// Android keyboards compose every word and Hangul every syllable, so that's typing.
function composingInput(
  store: Store<ComposingState>,
  event: Event | undefined,
  filterText: () => string,
): boolean {
  const input: Partial<InputEvent> | undefined = event;
  const composing =
    !!event && isComposing(event) && !isAndroid() && !hangul.test(input?.data ?? '');
  const held = store.get().composingFrom !== null;
  if (composing && !held) {
    store.set({ composingFrom: filterText() });
  } else if (!composing && held) {
    store.set({ composingFrom: null });
  }
  return composing;
}

// What `endComposition` reports through: a component's `createChange`.
type Change = (
  key: string,
  value: string,
  details: { reason: string; event?: Event; composing: boolean },
  force?: boolean,
) => boolean;

// Chrome's last `input` of a composition is still composing, so the text a
// composition ends with is reported again when no later `input` changes it.
function endComposition(
  store: Store<ComposingState>,
  change: Change,
  key: string,
  value: string,
  event: Event,
): void {
  if (store.get().composingFrom === null) {
    return;
  }
  store.set({ composingFrom: null });
  // Ours: one forced change instead of upstream's log, callback and watchers by hand.
  change(key, value, { reason: 'input-change', event, composing: false }, true);
}

export { type ComposingState, composingInput, endComposition };
