// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A control and the form around it: a form reset puts its default back, and a
// disabled fieldset disables it.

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

export { afterReset, watchFieldsets };
