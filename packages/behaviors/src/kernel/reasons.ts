// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { DEV, devWarn } from '#dev';

/**
 * Every reason a change can report, what it means, and the DOM event behind it (UI SDK's
 * vocabulary; ours: `reset`, `paste` and `cut` may carry an event, a drag and a drawer swipe may be
 * a mouse's). Components report a subset, exported as a union per callback, like `PopoverReason`.
 * Checking `details.reason` narrows `details.event` to the type listed here. Controllers and
 * cascades have no event, so `event` is always optional.
 * @stable
 */
export type ReasonVocabulary = {
  /** Click, tap, Enter or Space on the part that opens, closes or toggles. Arrow keys that open a menu or submenu count too, and a context trigger's open. */
  'trigger-press': MouseEvent | KeyboardEvent | TouchEvent;
  /** The pointer rested on a trigger, or left it, with hover opening. */
  'trigger-hover': PointerEvent;
  /** Keyboard focus reached a trigger that opens on focus, like a tooltip's. */
  'trigger-focus': FocusEvent;
  /** A member of a collection was chosen: a menu item, a tab, a radio or a checkbox item. */
  'item-press': MouseEvent | KeyboardEvent;
  /** A Close part was pressed, or a form with `method="dialog"` was submitted. */
  'close-press': MouseEvent | KeyboardEvent | SubmitEvent;
  /** A single-element control was pressed: a checkbox, a switch or a toggle. */
  press: MouseEvent | KeyboardEvent;
  /** Arrow, Home or End keys moved the selection, typing picked an item, or Ctrl or ⌘ with A selected every item of a listbox. */
  'list-navigation': KeyboardEvent;
  /** The pointer moved onto an item, which highlighted it, like in a command list. */
  'item-hover': PointerEvent;
  /** A press outside the layer. */
  'outside-press': MouseEvent;
  /** Escape, or a submenu's close key (ArrowLeft in left-to-right layouts). */
  'escape-key': KeyboardEvent;
  /** Focus left the layer, or Tab moved it out. */
  'focus-out': FocusEvent | KeyboardEvent;
  /** Keyboard focus moved into the component, like onto a canvas item, which brought it into view. */
  'focus-in': FocusEvent;
  /** The window lost focus. */
  'window-blur': FocusEvent;
  /** Another submenu in the same menu took over. */
  'submenu-switch': PointerEvent | KeyboardEvent;
  /** The parent layer closed. */
  'parent-close': undefined;
  /** The element the popup sits beside stopped rendering, or a tour step's target never showed. */
  'anchor-hidden': undefined;
  /** The browser's find in page matched hidden content. */
  'find-in-page': Event;
  /** The highlighted or selected item left the page, and another was picked. */
  'item-removed': undefined;
  /** A form reset: the form's `reset` event. */
  reset: Event | undefined;
  /** The browser restored state, like after going back, or a saved value was read back from storage. */
  restore: undefined;
  /** Another tab, or another storage with the same ID, saved a new value. */
  'storage-sync': StorageEvent | undefined;
  /** A swipe gesture: a finger, mouse or pen dragged it. */
  swipe: PointerEvent | TouchEvent;
  /** The user scrolled. */
  scroll: Event | undefined;
  /** A drawer's handle was pressed, which moved it to its next snap point. */
  'handle-press': MouseEvent | KeyboardEvent;
  /** Arrow keys, Home or End on a drawer's handle moved it between snap points. */
  'handle-key': KeyboardEvent;
  /** Going back: the Android back button or gesture (a CloseWatcher's `cancel`). */
  back: Event;
  /** A controller or `api` call. */
  imperative: undefined;
  /** A keyboard shortcut, like a trigger's `shortcut`. */
  shortcut: KeyboardEvent;
  /** A duration ran out. */
  timeout: undefined;
  /** An action part was pressed: Apply or Cancel, a calendar's Today, a tour's action. */
  action: MouseEvent | KeyboardEvent;
  /** The component left the page while open. */
  unmount: undefined;
  /** A Clear part was pressed, like on an input, a select or a combobox. */
  'clear-press': MouseEvent | KeyboardEvent;
  /** Typing, pasting or dropping changed a text field's value. */
  'input-change': Event;
  /** ArrowUp or ArrowDown brought back an earlier value with `createInputHistory`. */
  'history-key': KeyboardEvent;
  /** A chip's remove part was pressed, or Backspace or Delete removed a chip, a span or an edge. */
  'remove-press': MouseEvent | KeyboardEvent;
  /** Enter, or leaving a number input, committed what was typed. */
  'input-commit': FocusEvent | KeyboardEvent;
  /** Arrow, Page Up, Page Down, Home or End stepped a slider or a number input. */
  'step-key': KeyboardEvent;
  /** A press on a slider's track or an area's surface moved the nearest thumb there. */
  'track-press': PointerEvent | MouseEvent;
  /** A slider thumb or a resize handle was dragged, or an item was dragged to a new place. */
  drag: PointerEvent | MouseEvent;
  /** Space or Enter dropped a list item that arrow keys moved, or an arrow moved a span. */
  'move-key': KeyboardEvent;
  /** Enter or a double-click on a resize handle collapsed the panel beside it, or restored it. */
  collapse: KeyboardEvent | MouseEvent;
  /** The group changed size, so panels with sizes in pixels moved to stay within their bounds. */
  resize: undefined;
  /** A number input's increment button was pressed, or held. */
  'increment-press': PointerEvent | MouseEvent;
  /** A number input's decrement button was pressed, or held. */
  'decrement-press': PointerEvent | MouseEvent;
  /** The mouse wheel stepped a focused number input. */
  wheel: WheelEvent;
  /** Files were dropped on a drop zone, or text and tokens on a token input. */
  drop: DragEvent;
  /** Files were pasted, or text and tokens into a token input. */
  paste: ClipboardEvent | InputEvent;
  /** Files were chosen in the system's file picker. Its input's `change` event. */
  picker: Event;
  /** The caret left a trigger menu's match. */
  'caret-move': KeyboardEvent | PointerEvent | Event;
  /** A selection was cut from a token input. */
  cut: ClipboardEvent | InputEvent;
  /** Undo, from the keyboard, the Edit menu or a controller. */
  undo: KeyboardEvent | InputEvent;
  /** Redo, from the keyboard, the Edit menu or a controller. */
  redo: KeyboardEvent | InputEvent;
  /** An image loaded. */
  'image-load': Event | undefined;
  /** An image failed to load, or has no source. */
  'image-error': Event | undefined;
  /** The page was hidden. */
  'page-hide': Event;
  /** A toggle was pressed: a password input's, which shows or hides the password. */
  'toggle-press': MouseEvent | KeyboardEvent;
  /** The form was submitted, which hides a shown password so the browser offers to save it. */
  'form-submit': SubmitEvent;
  /** A Previous part was pressed. */
  'previous-press': MouseEvent | KeyboardEvent;
  /** A Next part was pressed. */
  'next-press': MouseEvent | KeyboardEvent;
  /** A pagination's First part was pressed. */
  'first-press': MouseEvent | KeyboardEvent;
  /** A pagination's Last part was pressed. */
  'last-press': MouseEvent | KeyboardEvent;
};

/**
 * A reason from the shared vocabulary.
 * @stable
 */
export type ChangeReason = keyof ReasonVocabulary;

/**
 * The DOM event a reason reports, from the vocabulary; any `Event` for a reason outside it.
 * @stable
 */
export type EventOf<Reason extends string> = Reason extends ChangeReason
  ? ReasonVocabulary[Reason]
  : Event;

/**
 * What a write method takes besides the value, like `setValue(value, { reason, event })`. Both
 * reach the change callback's details.
 * @stable
 */
export type ChangeOptions<Reason extends string> = {
  /**
   * The reason passed to the change callback.
   * @defaultValue "imperative"
   */
  reason?: Reason;
  /** The event behind the change, if any, passed to the change callback. */
  event?: Event;
};

/**
 * Why a text field's value changed: typing (`input-change`), a Clear part (`clear-press`), a form
 * reset (`reset`) or a controller (`imperative`). UI SDK's, from `forms/text-field`.
 * @stable
 */
export type InputValueChangeReason = 'input-change' | 'clear-press' | 'reset' | 'imperative';

const dismissReasons = [
  'escape-key',
  'outside-press',
  'focus-out',
  'window-blur',
  'back',
  'swipe',
] as const satisfies readonly ChangeReason[];

/**
 * The reasons that mean the user dismissed a layer, rather than chose something in it (UI SDK's).
 * @stable
 */
export type DismissReason = (typeof dismissReasons)[number];

/**
 * Whether a reason dismissed a layer: Escape, an outside press, focus or the window leaving,
 * Android's back, or a swipe. For "Discard changes?":
 * `if (!open && isDismissal(details.reason) && dirty) details.cancel()`.
 * @stable
 */
export function isDismissal(reason: string): reason is DismissReason {
  return (dismissReasons as readonly string[]).includes(reason);
}

/**
 * Every reason the kernel's changes report, with the DOM event classes behind it (`[]`: it never
 * carries one): UI SDK's vocabulary (`ReasonVocabulary`) and a few of ours, marked. `PROGRAMMATIC_REASONS`
 * (`source.ts`) are the ones no person causes. A subclass matches its parent's name (a
 * `PointerEvent` is a `MouseEvent`).
 */
export const REASON_EVENTS: Readonly<Record<string, readonly string[]>> = {
  action: ['MouseEvent', 'KeyboardEvent'],
  'anchor-hidden': [],
  back: ['Event'],
  // Ours: the image cropper's aspect ratio changed.
  'aspect-ratio-change': [],
  // Ours: a trigger menu's Home or End too, or a caret its editor reported moving (no event).
  'caret-move': ['KeyboardEvent'],
  'clear-press': ['MouseEvent', 'KeyboardEvent'],
  // Ours: a highlight cleared because its menu or select closed.
  close: [],
  collapse: ['KeyboardEvent', 'MouseEvent'],
  'close-press': ['MouseEvent', 'KeyboardEvent', 'SubmitEvent'],
  // Ours: a select's content level committed a custom value.
  'content-commit': ['MouseEvent', 'KeyboardEvent', 'SubmitEvent'],
  // Ours: a token input's cut is the `cut` event, or the `deleteByCut` beforeinput (upstream: the first).
  cut: ['ClipboardEvent', 'InputEvent'],
  'decrement-press': ['MouseEvent'],
  // Ours: a tooltip whose `disabled` turned on while open.
  disabled: [],
  // Ours: createInlineEdit's starts and ends (UI SDK `inline-edit.ts`).
  'double-click': ['MouseEvent'],
  drag: ['PointerEvent', 'MouseEvent'],
  drop: ['DragEvent'],
  'edit-key': ['KeyboardEvent'],
  'enter-key': ['KeyboardEvent'],
  'escape-key': ['KeyboardEvent'],
  'find-in-page': ['Event'],
  'first-press': ['MouseEvent', 'KeyboardEvent'],
  'focus-in': ['FocusEvent'],
  'focus-out': ['FocusEvent', 'KeyboardEvent'],
  // A password input hides its password as its form submits.
  'form-submit': ['SubmitEvent'],
  // A drawer handle's press, and its arrows, Home and End.
  'handle-key': ['KeyboardEvent'],
  'handle-press': ['MouseEvent', 'KeyboardEvent'],
  // A value `createInputHistory` brought back.
  'history-key': ['KeyboardEvent'],
  'image-error': ['Event'],
  'image-load': ['Event'],
  imperative: [],
  'increment-press': ['MouseEvent'],
  'input-change': ['Event'],
  'input-commit': ['FocusEvent', 'KeyboardEvent'],
  'item-hover': ['PointerEvent'],
  'item-press': ['MouseEvent', 'KeyboardEvent'],
  'item-removed': [],
  'last-press': ['MouseEvent', 'KeyboardEvent'],
  lasso: ['PointerEvent', 'MouseEvent'],
  'list-navigation': ['KeyboardEvent'],
  // A sortable item moved or dropped with the keyboard (`createReorder`, `createTreeReorder`, `createTransfer`, `createMove`).
  'move-key': ['KeyboardEvent'],
  'next-press': ['MouseEvent', 'KeyboardEvent'],
  'outside-press': ['MouseEvent'],
  // Ours: `visibilitychange`, which pauses toasts (upstream: `pagehide`).
  'page-hide': ['Event'],
  // Ours: a pagination's page went back to 1 for a new page size.
  'page-size-reset': [],
  'parent-close': [],
  paste: ['ClipboardEvent', 'InputEvent'],
  picker: ['Event'],
  pinch: ['PointerEvent', 'MouseEvent', 'TouchEvent', 'WheelEvent'],
  // Ours: a calendar's preset, as UI SDK's date picker.
  'preset-press': ['MouseEvent', 'KeyboardEvent'],
  press: ['MouseEvent', 'KeyboardEvent'],
  'previous-press': ['MouseEvent', 'KeyboardEvent'],
  redo: ['KeyboardEvent', 'InputEvent'],
  resize: [],
  'remove-press': ['MouseEvent', 'KeyboardEvent'],
  // The form's `reset` event (UI SDK's reset carries none).
  reset: ['Event'],
  // A browser restoring a form control's saved value.
  restore: [],
  scroll: ['Event'],
  shortcut: ['KeyboardEvent'],
  // A preference another tab or storage saved.
  'storage-sync': ['StorageEvent'],
  'step-key': ['KeyboardEvent'],
  'submenu-switch': ['PointerEvent', 'KeyboardEvent'],
  'tab-key': ['KeyboardEvent'],
  // A password input's toggle.
  'toggle-press': ['MouseEvent', 'KeyboardEvent'],
  // A drawer dragged toward its edge or to another snap point.
  swipe: ['PointerEvent'],
  // Ours: another tooltip opened (one open at a time).
  'tooltip-switch': ['PointerEvent', 'FocusEvent'],
  'track-press': ['PointerEvent', 'MouseEvent'],
  'trigger-focus': ['FocusEvent'],
  'trigger-hover': ['PointerEvent'],
  'trigger-press': ['MouseEvent', 'KeyboardEvent', 'TouchEvent'],
  type: ['KeyboardEvent'],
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
  // From the event's own window, so a key pressed in an iframe matches its KeyboardEvent (c615d15f).
  const view = ((event.target as Node | null)?.ownerDocument?.defaultView ?? window) as Window &
    typeof globalThis;
  const constructors = view as unknown as Record<string, (new () => Event) | undefined>;
  const matches = allowed.some(name => {
    const Ctor = constructors[name];
    return Ctor ? event instanceof Ctor : event.constructor === view.Event;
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
