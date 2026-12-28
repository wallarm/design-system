// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Development warnings for parts nobody can name, and labels that name nothing.

import { type DevCode, devWarn } from '#dev';

import { hasAccessibleName, roleOf } from './accessibleName';
import { byId as byIdIn } from './narrow';

// Roles a person needs a name to use.
const NAMED_ROLES = new Set([
  'button',
  'checkbox',
  'switch',
  'radio',
  'slider',
  'spinbutton',
  'textbox',
  'searchbox',
  'combobox',
  'link',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'treeitem',
  'dialog',
  'alertdialog',
  // UI SDK's progress and meter: their content never names them.
  'progressbar',
  'meter',
]);

// The timers as the module loaded, so a test's fake timers never hold a check back.
const soon = globalThis.queueMicrotask;
const later = globalThis.setTimeout;

// Each element is checked once, so StrictMode's ref detach and re-attach warn once.
const checked = new WeakSet<Element>();

const unnamed = (el: HTMLElement) =>
  !el.closest('[hidden], [aria-hidden="true"], [inert]') &&
  !el.matches('input[type=hidden]') &&
  (NAMED_ROLES.has(roleOf(el)) || el.matches('input, textarea, select')) &&
  !hasAccessibleName(el);

// What is wrong with `el`'s name or label now.
function problems(el: HTMLElement, part: string) {
  const found: [DevCode, string][] = [];
  if (unnamed(el)) {
    found.push([
      'WDS-B010',
      `[behaviors] ${part} has no accessible name. Add text, aria-label or aria-labelledby.`,
    ]);
  }
  const htmlFor = el.localName === 'label' ? el.getAttribute('for') : null;
  if (htmlFor && !byIdIn(el, htmlFor)) {
    found.push(['WDS-B011', `[behaviors] ${part} labels nothing: no element has id "${htmlFor}".`]);
  }
  return found;
}

/**
 * Warns when `part`'s element is a control with no accessible name, or a `<label for>` that
 * names no element. Hidden text, like an icon inside `aria-hidden`, names nothing. It checks
 * once, a microtask after the ref attached (so a label later in the same commit counts), and
 * warns only if the problem is still there a task later: what the commit's re-renders and
 * microtasks add (a field's found control taking its id, a title's labelledby) counts too.
 */
export function checkName(el: HTMLElement, part: string): void {
  // ponytail: "a task later", not "when the DOM settles": a name that arrives later still (a
  // passive effect a browser runs after that task, data loaded later) draws a false warning,
  // DEV only (R232). Upgrade: watch the element with a MutationObserver before warning.
  soon(() => {
    if (checked.has(el) || !el.isConnected) return;
    checked.add(el);
    if (problems(el, part).length === 0) return;
    later(() => {
      if (!el.isConnected) return;
      for (const [code, message] of problems(el, part)) devWarn(code, message);
    });
  });
}
