import { DEV, devWarn } from '#dev';

/**
 * Every reason the kernel's changes report, with the DOM event classes behind it (`[]`: it never
 * carries one). Ours, not UI SDK's vocabulary; `PROGRAMMATIC_REASONS` (`source.ts`) are the ones no
 * person causes. A subclass matches its parent's name (a `PointerEvent` is a `MouseEvent`).
 */
export const REASON_EVENTS: Readonly<Record<string, readonly string[]>> = {
  'action-press': ['MouseEvent', 'KeyboardEvent'],
  'arrow-left': ['KeyboardEvent'],
  'anchor-hidden': [],
  'aspect-ratio-change': [],
  // Ours: a trigger menu's Home or End, or a caret its editor reported moving (no event).
  'caret-move': ['KeyboardEvent'],
  'clear-press': ['MouseEvent', 'KeyboardEvent'],
  close: [],
  'close-press': ['MouseEvent', 'KeyboardEvent', 'SubmitEvent'],
  // Ours: a token input's cut is the `cut` event, or the `deleteByCut` beforeinput (upstream: the first).
  cut: ['ClipboardEvent', 'InputEvent'],
  'content-commit': ['MouseEvent', 'KeyboardEvent', 'SubmitEvent'],
  // Ours: Shift+F10 or the menu key on a context trigger too.
  'context-menu': ['MouseEvent', 'KeyboardEvent'],
  'decrement-press': ['MouseEvent'],
  'delete-key': ['KeyboardEvent'],
  disabled: [],
  drag: ['PointerEvent', 'MouseEvent'],
  drop: ['DragEvent'],
  escape: ['KeyboardEvent'],
  'escape-key': ['KeyboardEvent'],
  filter: [],
  'find-in-page': ['Event'],
  'first-press': ['MouseEvent', 'KeyboardEvent'],
  focus: ['FocusEvent'],
  'focus-out': ['FocusEvent', 'KeyboardEvent'],
  'focus-outside': ['FocusEvent', 'KeyboardEvent'],
  // A value `createInputHistory` brought back.
  // A drawer handle's press, and its arrows, Home and End.
  'handle-key': ['KeyboardEvent'],
  'handle-press': ['MouseEvent', 'KeyboardEvent'],
  'history-key': ['KeyboardEvent'],
  hover: ['PointerEvent'],
  'image-error': ['Event'],
  'image-load': ['Event'],
  imperative: [],
  'increment-press': ['MouseEvent'],
  'input-change': ['Event'],
  'input-commit': ['FocusEvent', 'KeyboardEvent'],
  'item-hover': ['PointerEvent'],
  'item-press': ['MouseEvent', 'KeyboardEvent'],
  keyboard: ['KeyboardEvent'],
  'last-press': ['MouseEvent', 'KeyboardEvent'],
  lasso: ['PointerEvent', 'MouseEvent'],
  'list-navigation': ['KeyboardEvent'],
  'next-press': ['MouseEvent', 'KeyboardEvent'],
  'outside-press': ['MouseEvent'],
  'page-hidden': ['Event'],
  'page-size-reset': [],
  'parent-close': [],
  paste: ['ClipboardEvent', 'InputEvent'],
  picker: ['Event'],
  pinch: ['PointerEvent', 'MouseEvent', 'TouchEvent', 'WheelEvent'],
  pointer: ['PointerEvent'],
  'pointer-down': ['PointerEvent'],
  'pointer-leave': ['PointerEvent'],
  'preset-press': ['MouseEvent', 'KeyboardEvent'],
  press: ['MouseEvent', 'KeyboardEvent'],
  redo: ['KeyboardEvent', 'InputEvent'],
  'previous-press': ['MouseEvent', 'KeyboardEvent'],
  'remove-press': ['MouseEvent', 'KeyboardEvent'],
  // The form's `reset` event (UI SDK's reset carries none).
  reset: ['Event'],
  // A browser restoring a form control's saved value.
  restore: [],
  scroll: ['Event'],
  'select-all': ['KeyboardEvent'],
  shortcut: ['KeyboardEvent'],
  'step-key': ['KeyboardEvent'],
  // A drawer dragged toward its edge or to another snap point.
  swipe: ['PointerEvent'],
  'submenu-switch': ['PointerEvent', 'KeyboardEvent'],
  tab: ['KeyboardEvent'],
  'target-missing': [],
  'tooltip-switch': ['PointerEvent', 'FocusEvent'],
  'track-press': ['PointerEvent', 'MouseEvent'],
  'trigger-focus': ['FocusEvent'],
  'trigger-hover': ['PointerEvent'],
  'trigger-key': ['KeyboardEvent'],
  'trigger-press': ['MouseEvent', 'KeyboardEvent', 'TouchEvent'],
  typeahead: ['KeyboardEvent'],
  undo: ['KeyboardEvent', 'InputEvent'],
  unmount: [],
  wheel: ['WheelEvent'],
  'window-blur': ['FocusEvent'],
  'zoom-input': ['Event'],
  'zoom-key': ['KeyboardEvent'],
};

// Reason and event pairs already warned about.
const checked = new Set<string>();

/**
 * Warns once, in development, when a change reports an event its reason doesn't list. `from` names
 * what reported it.
 */
export function checkEvent(reason: string, event: Event | undefined, from: string): void {
  if (!DEV || !event || typeof window === 'undefined') return;
  const allowed = REASON_EVENTS[reason];
  if (!allowed) return;
  // Event constructors looked up by name, so an engine without one (a test DOM's DragEvent) skips
  // it instead of throwing; such an engine sends a plain `Event` for it.
  const constructors = window as unknown as Record<string, (new () => Event) | undefined>;
  const matches = allowed.some(name => {
    const Ctor = constructors[name];
    return Ctor ? event instanceof Ctor : event.constructor === window.Event;
  });
  if (matches) return;
  const name = event.constructor.name;
  const key = `${reason}:${name}`;
  if (checked.has(key)) return;
  checked.add(key);
  devWarn(
    'WDS-B004',
    `[behaviors] ${from} reported \`${reason}\` with a ${name} (\`${event.type}\`), which the reason map doesn't list.`,
  );
}
