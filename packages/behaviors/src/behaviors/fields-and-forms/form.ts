// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A control and the form around it: a form reset puts its default back, a
// disabled fieldset disables it, and its own check can make it invalid.
import { shared, viewOf } from '../../kernel/narrow';

/**
 * Runs once a form reset has put every control back, unless it was canceled.
 * The reset event fires before the controls reset, and when the user pressed
 * the button, microtasks run in between, so this waits a task.
 * @experimental
 */
function afterReset(event: Event, run: () => void): void {
  setTimeout(() => {
    if (!event.defaultPrevented) {
      run();
    }
  });
}

/**
 * Reports whether ancestor fieldsets disable `el`, now and whenever that
 * changes. Vue binds before the element is in its parents, so fieldsets are
 * found a microtask later. Returns a cleanup.
 * @experimental
 */
function watchFieldsets(el: HTMLElement, listener: (disabled: boolean) => void): () => void {
  // Ours: no `elementMoved`, which only a custom element kept through a move needs.
  let disabled: boolean | undefined;
  let observer: MutationObserver | undefined;
  let active = true;
  // A move out of a fieldset removes `el`, or a node between it and the
  // fieldset, from its parent, so those parents are watched too.
  const check = () => {
    let lastFieldset: HTMLFieldSetElement | null = null;
    let now = false;
    for (let node = el.parentElement; node; node = node.parentElement) {
      if (node instanceof HTMLFieldSetElement) {
        lastFieldset = node;
        if (!now && node.disabled) {
          const legend = node.querySelector(':scope > legend');
          if (!legend?.contains(el)) {
            now = true;
          }
        }
      }
    }
    if (lastFieldset && typeof MutationObserver !== 'undefined') {
      observer ??= new MutationObserver(check);
      observer.disconnect();
      for (let node = el.parentElement; node; node = node.parentElement) {
        observer.observe(node, {
          childList: true,
          attributeFilter: ['disabled'],
        });
        if (node === lastFieldset) {
          break;
        }
      }
    } else {
      observer?.disconnect();
    }
    if (now !== disabled) {
      disabled = now;
      listener(now);
    }
  };
  const watch = () => {
    if (active) {
      check();
    }
  };
  if (el.isConnected) {
    watch();
  } else {
    queueMicrotask(watch);
  }
  return () => {
    active = false;
    observer?.disconnect();
  };
}

// Fields that read their controls' validity again when a component changes it
// in a way no event reports. Ours: one realm record (R290), so a field hears a control made with
// another copy of behaviors. Its shape is a protocol between copies.
const validityListeners = shared(
  'wds.validityListeners@1',
  (value): value is Set<(el: HTMLElement) => void> => value instanceof Set,
  () => new Set<(el: HTMLElement) => void>(),
);

// Calls `listener` with the control whenever its component changes its validity. Returns a cleanup.
function onValidityChange(listener: (el: HTMLElement) => void): () => void {
  validityListeners.add(listener);
  return () => {
    validityListeners.delete(listener);
  };
}

// The message a component holds on a control, and the app's own message it
// replaced. Kept by element, so a part that binds again, like under React's
// <Activity>, picks up what the element already carries.
const heldMessages = new WeakMap<HTMLElement, { message: string; app: string }>();

// Ours: no `flag`, since a field keeps no validity flags.
/**
 * Sets a native control's custom validity from a component's own check, like a
 * date picker's text that isn't a date, and tells fields around it. An empty
 * message gives the control back the message the app had set, unless the app
 * set another one since. A control barred from validation, like a disabled
 * one, reports no message, so there it's taken to still hold the component's.
 * @experimental
 */
function setComponentValidity(
  el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  message: string,
): void {
  const held = heldMessages.get(el);
  if ((held?.message ?? '') === message) {
    return;
  }
  if (message) {
    if (held) {
      held.message = message;
    } else {
      heldMessages.set(el, {
        message,
        app: el.validity.customError ? el.validationMessage : '',
      });
    }
    el.setCustomValidity(message);
  } else if (held) {
    heldMessages.delete(el);
    if (!el.willValidate || el.validationMessage === held.message) {
      el.setCustomValidity(held.app);
    }
  }
  for (const listener of validityListeners) {
    listener(el);
  }
}

// Ours: upstream's password input does this inside its primitive, with cancelable reasons.
/**
 * Hides a shown password before the browser reads the form or keeps the page:
 * when the form of `el` submits or resets, and when the page goes away. An
 * `<input>` turns into a password field at once, before any framework renders;
 * `hide` then updates the state that shows it. Returns a cleanup.
 * @experimental
 */
function hideOnLeave(el: HTMLElement, hide: () => void): () => void {
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  const leave = () => {
    if (el instanceof HTMLInputElement) {
      el.type = 'password';
    }
    hide();
  };
  const ownForm = (event: Event) =>
    event.target ===
    ((el instanceof viewOf(el).HTMLInputElement ? el.form : null) ?? el.closest('form'));
  // Captured, so the field is a password field before the page's own
  // submit handlers run, and before the browser decides whether to offer to save it.
  const onSubmit = (event: Event) => {
    if (ownForm(event)) {
      leave();
    }
  };
  const onReset = (event: Event) => {
    if (ownForm(event)) {
      afterReset(event, leave);
    }
  };
  doc.addEventListener('submit', onSubmit, true);
  doc.addEventListener('reset', onReset, true);
  // Browsers keep a text field's value in session history and the
  // back-forward cache, but never a password's.
  view?.addEventListener('pagehide', leave);
  return () => {
    doc.removeEventListener('submit', onSubmit, true);
    doc.removeEventListener('reset', onReset, true);
    view?.removeEventListener('pagehide', leave);
  };
}

export { afterReset, hideOnLeave, onValidityChange, setComponentValidity, watchFieldsets };
