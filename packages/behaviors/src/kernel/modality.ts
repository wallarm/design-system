// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { trusted } from './trusted';
import type { ChangeSource } from './types';

let modality: 'keyboard' | 'pointer' = 'pointer';
let installed = false;
// Whether `trackInput` has an install waiting on a microtask.
let scheduled = false;
let restoring = false;
let moving = false;
// Whether the window lost focus since the last key or pointer press. The
// browser focuses the same element again when the user comes back, and that
// isn't keyboard use either.
let windowLeft = false;
// The kind of the last pointer that pressed, for clicks that don't carry one.
// "virtual" is a press a screen reader made up.
let lastPointer: 'mouse' | 'touch' | 'pen' | 'virtual' = 'mouse';
// A pointer press in the current task, which the touch event after it repeats.
let pointerPressed = false;
const forgetPointerPress = () => (pointerPressed = false);
// Held weakly both ways, so an element focus left doesn't keep a removed tree alive.
const cameFrom = new WeakMap<Element, WeakRef<HTMLElement>>();
// Where Enter or Space was pressed in the current task. A button turns that
// key into a click with no pointer behind it.
let keyTarget: Node | null = null;
const forgetKeyTarget = () => (keyTarget = null);

// Enter and Space on a button click it, Space on release, so both key events count.
function noteKey(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') {
    return;
  }
  keyTarget = event.target instanceof Node ? event.target : null;
  setTimeout(forgetKeyTarget);
}

function noteKeydown(event: KeyboardEvent) {
  noteKey(event);
  windowLeft = false;
  // Modifier keys alone, like Command held for a click, aren't keyboard use.
  // Tab always is, even with Option held, which Safari needs to reach buttons.
  const modifierOnly =
    event.metaKey || event.ctrlKey || event.altKey || /^(Meta|Control|Alt|Shift)$/.test(event.key);
  if (event.key === 'Tab' || !modifierOnly) {
    modality = 'keyboard';
  }
}

// Some engines send a tap as touch events and a click, without pointer events,
// so a touchstart counts as a touch press too.
function notePress(event: PointerEvent | TouchEvent) {
  modality = 'pointer';
  windowLeft = false;
  if (!('pointerType' in event)) {
    if (!pointerPressed) {
      lastPointer = 'touch';
    }
    return;
  }
  pointerPressed = true;
  setTimeout(forgetPointerPress);
  const type = event.pointerType;
  lastPointer = isSyntheticPointer(event)
    ? 'virtual'
    : type === 'touch' || type === 'pen'
      ? type
      : 'mouse';
}

function noteFocus(event: FocusEvent) {
  const from = event.relatedTarget;
  const [to] = event.composedPath();
  if (from instanceof HTMLElement && to instanceof Element) {
    cameFrom.set(to, new WeakRef(from));
  }
}

/**
 * What had focus before it moved to `el` and on through what `inside` holds, like the button that
 * opened a dialog whose field took focus as it mounted. Undefined when focus never came from
 * outside, or before input tracking started.
 * @experimental
 */
function focusedBefore(
  el: HTMLElement,
  inside: (node: HTMLElement) => boolean,
): HTMLElement | undefined {
  const seen = new Set<Element>();
  let from: HTMLElement | undefined = el;
  while (from && inside(from) && !seen.has(from)) {
    seen.add(from);
    from = cameFrom.get(from)?.deref();
  }
  return from && !inside(from) ? from : undefined;
}

function install() {
  if (installed || typeof document === 'undefined') {
    return;
  }
  installed = true;
  document.addEventListener('keydown', noteKeydown, true);
  document.addEventListener('keyup', noteKey, true);
  document.addEventListener('pointerdown', notePress, true);
  document.addEventListener('focusin', noteFocus, true);
  document.addEventListener('touchstart', notePress, {
    capture: true,
    passive: true,
  });
  window.addEventListener('blur', event => {
    if (event.target === window) {
      windowLeft = true;
    }
  });
}

/**
 * Starts tracking input, so later changes can tell how they were caused. A
 * microtask later, before any key or pointer press can come, so a primitive
 * that calls it as it's made reads no `document` then, as on a server. Safe
 * to call often.
 */
function trackInput() {
  if (installed || scheduled) {
    return;
  }
  scheduled = true;
  queueMicrotask(install);
}

// A pointer with no size and no pressure is one assistive technology made up,
// like VoiceOver's double tap on iOS. TalkBack's on Android is a one-pixel mouse
// with no pressure or click count, which some desktop clicks send too.
// Any event, read as the pointer event it may be: a field it lacks reads as undefined.
function isSyntheticPointer(event: Partial<PointerEvent>) {
  if (event.type === 'pointermove') {
    return false;
  }
  // Ours: a release has no pressure whoever makes it, so it takes the kind of its press. Upstream's
  // reorder reports its last move instead; here every drag's release would need that.
  if (event.type === 'pointerup') {
    return lastPointer === 'virtual';
  }
  if (event.width === 0 && event.height === 0 && event.pressure === 0) {
    return true;
  }
  return (
    event.pointerType === 'mouse' &&
    typeof navigator !== 'undefined' &&
    navigator.maxTouchPoints > 0 &&
    event.width === 1 &&
    event.height === 1 &&
    event.pressure === 0 &&
    event.detail === 0
  );
}

// A click carries no pointer type every engine agrees on. One after a press
// takes the press's kind. One with no press behind it came from Enter or Space
// on the element, or else from something virtual.
function clickSource(event: Partial<MouseEvent>) {
  if ((event.detail ?? 0) > 0) {
    return lastPointer;
  }
  const { target } = event;
  const fromKey = !!keyTarget && target instanceof Node && keyTarget.contains(target);
  return fromKey ? 'keyboard' : 'virtual';
}

// How the user is working now, by their last key or pointer press.
const currentSource = () => (modality === 'keyboard' ? 'keyboard' : lastPointer);

/**
 * How an event came about: a mouse, a finger, a pen or the keyboard. A click
 * with no pointer or key behind it is `"virtual"`, which may be assistive
 * technology. An event a script dispatched, like `el.click()`, is `"programmatic"`.
 * Without an event, how the user is working now, by their last key or pointer
 * press: `sourceOf() === "keyboard"` while they use the keyboard.
 * @experimental
 */
function sourceOf(event?: Event): ChangeSource {
  install();
  if (!event) {
    return currentSource();
  }
  if (!trusted(event)) {
    return 'programmatic';
  }
  if (event.type.startsWith('key')) {
    return 'keyboard';
  }
  if (event.type.startsWith('touch')) {
    return 'touch';
  }
  if (event.type === 'click') {
    return clickSource(event);
  }
  const pointer: Partial<PointerEvent> = event;
  const { pointerType } = pointer;
  if (pointerType === 'mouse' || pointerType === 'touch' || pointerType === 'pen') {
    return isSyntheticPointer(pointer) ? 'virtual' : pointerType;
  }
  // Other mouse events take the kind of the last press. A property check, not
  // `instanceof MouseEvent`, works without a DOM and for events from other frames.
  if ('button' in event) {
    return lastPointer;
  }
  return currentSource();
}

/**
 * Whether the focus that just moved came from the keyboard, rather than a
 * pointer, a popup moving it in or back, or the window getting focus back.
 * @experimental
 */
function isFocusFromKeyboard() {
  install();
  return modality === 'keyboard' && !restoring && !moving && !windowLeft;
}

// Moves focus back after a popup closed, marked as a restoration while it happens.
function restoreFocus(el: HTMLElement) {
  install();
  restoring = true;
  try {
    el.focus({ preventScroll: true });
  } finally {
    restoring = false;
  }
}

// Moves focus into a popup that's opening, marked so a tooltip on the element
// it lands on stays closed: the user opened the popup, not the tooltip.
function moveFocus(el: HTMLElement) {
  install();
  moving = true;
  try {
    el.focus({ preventScroll: true });
  } finally {
    moving = false;
  }
}

export { focusedBefore, isFocusFromKeyboard, moveFocus, restoreFocus, sourceOf, trackInput };
