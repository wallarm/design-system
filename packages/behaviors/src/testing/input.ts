// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The event sequences a browser sends for a person's keys and typing, in the
// order it sends them. A DOM made for tests has no Tab, so Tab follows tab
// order here.
import { trustSent } from '../kernel/trusted';

// The events the testing kit marks as a person's, since a test DOM can't.
const sent = new WeakSet<Event>();
trustSent(sent);

/**
 * Marks `event` as one a person caused, so `sourceOf` reads its input kind rather than
 * `programmatic`. `keys()` leaves its events untrusted.
 * @experimental
 */
function trustedEvent<E extends Event>(event: E): E {
  sent.add(event);
  return event;
}

const focusable =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable=false])';

/**
 * Waits for what a component schedules after rendering or an event: microtasks,
 * a timer and two frames. A tooltip's name and focus moving into a menu that
 * opened on a press both arrive this way. `checkPattern` waits the same after each key.
 *
 * @example
 * await user.click(screen.getByRole('button', { name: 'Options' }))
 * await act(settle)
 * await checkPattern(screen.getByRole('menu'), 'menu')
 *
 * @experimental
 */
async function settle() {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve();
  }
  await new Promise(resolve => setTimeout(resolve));
  const frame = () =>
    new Promise(resolve =>
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(resolve)
        : setTimeout(resolve, 16),
    );
  await frame();
  await frame();
}

// "Shift+Tab" is Tab with Shift held, and "Space" is " ".
function parseKey(name: string) {
  const parts = name.split('+');
  const key = parts.pop()!;
  const held = new Set(parts.map(part => part.toLowerCase()));
  return {
    key: key === 'Space' ? ' ' : key,
    shiftKey: held.has('shift'),
    altKey: held.has('alt'),
    ctrlKey: held.has('control') || held.has('ctrl'),
    metaKey: held.has('meta') || held.has('cmd'),
  };
}

const codeOf = (key: string) =>
  key === ' '
    ? 'Space'
    : /^[a-z]$/i.test(key)
      ? `Key${key.toUpperCase()}`
      : /^\d$/.test(key)
        ? `Digit${key}`
        : key;

function isEditable(
  el: Element | null,
): el is HTMLInputElement | HTMLTextAreaElement | HTMLElement {
  if (!el) {
    return false;
  }
  if (el instanceof HTMLTextAreaElement) {
    return !el.readOnly && !el.matches(':disabled');
  }
  if (el instanceof HTMLInputElement) {
    return (
      !el.readOnly &&
      !el.matches(':disabled') &&
      !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/.test(el.type)
    );
  }
  return (el as HTMLElement).isContentEditable;
}

// Tab skips what isn't rendered or can't be used, but not `aria-hidden`, as browsers do.
const isHidden = (el: Element) => !!el.closest('[hidden], [inert]');

// The elements Tab stops at, in order: positive tabindex first, then the page's order.
function tabOrder(doc: Document) {
  const stops = [...doc.querySelectorAll<HTMLElement>(focusable)].filter(
    el => el.tabIndex >= 0 && !el.matches(':disabled') && !isHidden(el),
  );
  const positive = stops.filter(el => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...stops.filter(el => el.tabIndex === 0)];
}

function moveTab(doc: Document, backward: boolean, scope?: Element) {
  const stops = tabOrder(doc);
  const active = doc.activeElement as HTMLElement | null;
  // With focus outside `scope`, like on a page's own button, Tab goes into it.
  if (scope && !(active && scope.contains(active))) {
    const inside = stops.filter(el => scope.contains(el));
    return (backward ? inside.at(-1) : inside[0])?.focus();
  }
  const index = active ? stops.indexOf(active) : -1;
  const next = backward ? (index < 0 ? stops.at(-1) : stops[index - 1]) : stops[index + 1];
  if (next) {
    next.focus();
  } else {
    active?.blur();
  }
}

// Enter and Space click a button as a browser does: a click with no pointer
// behind it, which the key that sent it explains.
const keyClick = (el: HTMLElement) =>
  el.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail: 0,
    }),
  );

function keyEvent(type: string, init: ReturnType<typeof parseKey>) {
  return new KeyboardEvent(type, {
    ...init,
    code: codeOf(init.key),
    bubbles: true,
    cancelable: true,
    composed: true,
  });
}

// Writes one character where the caret is, as typing does: beforeinput, which
// can cancel it, then the value, then input.
function insert(el: HTMLInputElement | HTMLTextAreaElement | HTMLElement, data: string) {
  const before = new InputEvent('beforeinput', {
    data,
    inputType: 'insertText',
    bubbles: true,
    cancelable: true,
  });
  if (!el.dispatchEvent(before)) {
    return;
  }
  if ('setRangeText' in el) {
    const start = el.selectionStart ?? el.value.length;
    el.setRangeText(data, start, el.selectionEnd ?? start, 'end');
  } else {
    el.textContent = (el.textContent ?? '') + data;
  }
  el.dispatchEvent(new InputEvent('input', { data, inputType: 'insertText', bubbles: true }));
}

const activates = (el: Element | null, key: string) =>
  !!el &&
  (key === 'Enter'
    ? el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement
    : key === ' ' &&
      (el instanceof HTMLButtonElement ||
        (el instanceof HTMLInputElement && /^(checkbox|radio)$/.test(el.type))));

/**
 * Presses keys one after another on the focused element, like `keys("Tab", "ArrowDown", "Enter")`.
 * Tab from outside `scope` goes into it.
 */
async function keys(doc: Document, names: string[], scope?: Element) {
  for (const name of names) {
    const init = parseKey(name);
    const target = (doc.activeElement as HTMLElement | null) ?? doc.body;
    const proceeds = target.dispatchEvent(keyEvent('keydown', init));
    if (proceeds && init.key === 'Tab') {
      moveTab(doc, init.shiftKey, scope);
    }
    const printable = init.key.length === 1 && !init.ctrlKey && !init.metaKey;
    if (proceeds && printable && isEditable(target)) {
      insert(target, init.key);
    }
    if (proceeds && init.key === 'Enter' && activates(target, 'Enter')) {
      keyClick(target);
    }
    const up = (doc.activeElement as HTMLElement | null) ?? doc.body;
    up.dispatchEvent(keyEvent('keyup', init));
    if (proceeds && init.key === ' ' && activates(target, ' ')) {
      keyClick(target);
    }
    await settle();
  }
}

export { keys, settle, trustedEvent };
