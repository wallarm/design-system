// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Whether a person can use an element: what the agent bridge refuses and the testing kit skips.

/**
 * An ancestor fieldset's `disabled` disables every control inside it, except
 * those in its first legend.
 */
export function fieldsetDisabled(el: Element): boolean {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (!(node instanceof HTMLFieldSetElement) || !node.disabled) {
      continue;
    }
    const legend = node.querySelector(':scope > legend');
    if (!legend?.contains(el)) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a person can't use `el`: natively disabled, by itself or a fieldset,
 * or marked `aria-disabled`.
 */
export const isDisabledElement = (el: Element): boolean =>
  el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true';
