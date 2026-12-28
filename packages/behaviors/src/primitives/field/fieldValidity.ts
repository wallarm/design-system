// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { afterReset, onValidityChange } from '../../behaviors/fields-and-forms/form';
import { viewOf } from '../../kernel/narrow';

/**
 * The browser's validity flags, as `ValidityState` names them.
 * @stable
 */
export type ValidityKey =
  | 'valueMissing'
  | 'typeMismatch'
  | 'patternMismatch'
  | 'tooLong'
  | 'tooShort'
  | 'rangeUnderflow'
  | 'rangeOverflow'
  | 'stepMismatch'
  | 'badInput'
  | 'customError';

const validityKeys: ValidityKey[] = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
  'customError',
];

/**
 * The browser's own validation of a field's controls: the first problem's message, in the user's
 * language, and its flags.
 * @experimental
 */
export interface FieldValidity {
  valid: boolean;
  /** Empty while valid. */
  message: string;
  /** The first invalid control's `ValidityState` flags that are set (UI SDK `field-control`); empty while valid. */
  flags: Partial<Record<ValidityKey, boolean>>;
}

type Validated = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Ours: the listeners that follow the validity start with the reveal, not with the field; the
// browser keeps its own message and focuses the invalid control,
// as in a DS Field; no form-associated custom elements.
/**
 * Reports the browser's validation of the controls `owns` accepts inside `root` once a submit finds
 * one invalid, then as it changes, and `null` again after a form reset. Returns a cleanup.
 * `revealed` starts it over where an earlier binding left off.
 */
export function bindValidity(
  root: HTMLElement,
  owns: (el: HTMLElement) => boolean,
  revealed: boolean,
  listener: (validity: FieldValidity | null) => void,
): () => void {
  const doc = root.ownerDocument;
  let unwatch: (() => void) | undefined;
  // The form controls inside the field, not counting nested fields.
  const controlsIn = () =>
    Array.from(root.querySelectorAll<Validated>('input,select,textarea')).filter(
      el => el.type !== 'hidden' && owns(el),
    );
  const read = () => {
    const invalid = controlsIn().find(el => el.willValidate && !el.validity.valid);
    const flags: FieldValidity['flags'] = {};
    for (const key of validityKeys) if (invalid?.validity[key]) flags[key] = true;
    listener({ valid: !invalid, message: invalid?.validationMessage ?? '', flags });
  };
  const watch = () => {
    let active = true;
    let queued = false;
    const check = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (active) read();
      });
    };
    // React applies a controlled input's onChange in a microtask it queues from
    // its root listener. Rendering the field before that would put the input
    // back and lose the keystroke, so the field listens on the document, after
    // React's root, and reads validity a microtask after React updates.
    const onChange = (event: Event) => {
      const { target } = event;
      if (target instanceof viewOf(root).Node && root.contains(target)) check();
    };
    // A form reset hides the browser's validation again.
    const onReset = (event: Event) => {
      if (event.target !== (controlsIn()[0]?.form ?? root.closest('form'))) return;
      afterReset(event, () => {
        if (!active) return;
        stop();
        listener(null);
      });
    };
    doc.addEventListener('input', onChange);
    doc.addEventListener('change', onChange);
    doc.addEventListener('reset', onReset, true);
    // A component's own check, like a date picker's text that isn't a date,
    // changes its control's validity without an event.
    const unlisten = onValidityChange(control => {
      if (root.contains(control)) check();
    });
    // Controls that become required, disabled or enabled, or change their
    // pattern like an OTP input does, change validity without an event. So
    // does a control that leaves.
    const observer = new MutationObserver(check);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributeFilter: ['required', 'disabled', 'pattern'],
    });
    const stop = () => {
      active = false;
      unwatch = undefined;
      doc.removeEventListener('input', onChange);
      doc.removeEventListener('change', onChange);
      doc.removeEventListener('reset', onReset, true);
      unlisten();
      observer.disconnect();
    };
    unwatch = stop;
  };
  // A submit, or reportValidity(), found a control invalid. It doesn't bubble.
  const onInvalid = (event: Event) => {
    const { target } = event;
    if (!(target instanceof viewOf(root).HTMLElement) || !owns(target)) return;
    if (!unwatch) watch();
    read();
  };
  root.addEventListener('invalid', onInvalid, true);
  if (revealed) {
    watch();
    read();
  }
  return () => {
    root.removeEventListener('invalid', onInvalid, true);
    unwatch?.();
  };
}
