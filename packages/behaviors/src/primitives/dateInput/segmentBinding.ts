// A date or time segment as a contenteditable span: the attributes a spin button needs, its keys,
// and the input binding that keeps the browser from ever writing its text. Shared by `dateInput`
// and `dateRangeInput`. Written from the DS oracle's behavior tables (recon date-input.md
// §2.3–§2.5), not copied from it.
import { submitImplicitly } from '../../collections/listboxParts';
import { monthNames } from '../../date/format';
import type { HourCycle } from '../../date/time';
import { isComposing } from '../../kernel/events';
import {
  type DateInputSegmentData,
  dayPeriodsOf,
  type EditableType,
  labelOf,
} from './dateInputModel';

/** What a segment's text input does; `bindSegment` routes every `beforeinput` here. */
export interface SegmentHandlers {
  /** A digit typed into the segment. */
  digit(type: EditableType, digit: string, event: Event): void;
  /** Any other character: a letter picks AM or PM; elsewhere it closes the segment. */
  letter(type: EditableType, letter: string, event: Event): void;
  /** Backspace, Delete or a `deleteContent*` / `deleteByCut` input. */
  remove(type: EditableType, event: Event): void;
  /** Pasted or dropped text. */
  paste(text: string, event: Event): void;
  /** The root's editable segments in order, for the neighbour that takes focus on unmount. */
  order(): HTMLElement[];
}

/** What a segment's attributes depend on besides the segment itself. */
export interface SegmentContext {
  locale: string;
  hourCycle: HourCycle;
  /** The AM/PM field, for the hour's value text. */
  dayPeriod: number | null;
  readOnly: boolean;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  /** The id of the "Selected Date" (or, for a range, "Selected Range") description, while there is a value. */
  describedBy: string | undefined;
  /** Whether it's the first editable segment. */
  first: boolean;
}

/** What a segment's keys reach: its neighbours and the steps. */
export interface SegmentKeyContext {
  type: EditableType;
  /** The segment the key was pressed on. */
  el: HTMLElement;
  /** Whether keys may change the value (not disabled, not read-only). */
  editable: boolean;
  /** The root's editable segments in order (`[...start, ...end]` for a range). */
  order: HTMLElement[];
  step(type: EditableType, delta: number, event: Event, round?: boolean): void;
  toEnd(type: EditableType, end: 'min' | 'max', event: Event): void;
  pageStep(type: EditableType): number;
  /** Closes what's being typed, before Enter submits the form. */
  commit(event: Event): void;
  /** The `form` option: the id of the form the value submits with, else the one around. */
  form: string | undefined;
}

const pad = (value: number, length: number) => String(value).padStart(length, '0');
const hourFormatters = new Map<string, Intl.DateTimeFormat>();

function hourText(hour: number, ctx: SegmentContext) {
  const h12 = ctx.hourCycle === 12;
  const hour24 = h12 ? (hour % 12) + (ctx.dayPeriod === 1 ? 12 : 0) : hour;
  const key = `${ctx.locale}|${ctx.hourCycle}`;
  let formatter = hourFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(ctx.locale, {
      hour: 'numeric',
      hourCycle: h12 ? 'h12' : 'h23',
      timeZone: 'UTC',
    });
    hourFormatters.set(key, formatter);
  }
  return formatter.format(Date.UTC(2001, 0, 1, hour24));
}

/** What a screen reader reads for a segment: `Empty`, `01 – January`, `10 PM`, else its number. */
export function segmentValueText(segment: DateInputSegmentData, ctx: SegmentContext): string {
  // Behavior: react-aria useDateSegment textValue (recon date-input.md §2.5).
  const { type, value } = segment;
  if (segment.placeholder) return 'Empty';
  if (value === null || type === 'literal' || type === 'era') return segment.text;
  if (type === 'month') return `${pad(value, 2)} – ${monthNames(ctx.locale, 'long')[value - 1]}`;
  if (type === 'hour') return hourText(value, ctx);
  if (type === 'dayPeriod') return dayPeriodsOf(ctx.locale)[value] ?? '';
  return pad(value, type === 'year' ? 4 : 2);
}

/** The editable segment's attributes: a spin button, read only and out of the Tab order when read-only. */
export function segmentAttrs(
  segment: DateInputSegmentData,
  ctx: SegmentContext,
): Record<string, string | number | boolean | undefined> {
  // Behavior: react-aria useDateSegment segmentProps (recon date-input.md §2.5); read-only keeps the
  // spin button with aria-readonly and leaves the Tab order (OB-DI15).
  const { type } = segment;
  const editable = !ctx.disabled && !ctx.readOnly;
  return {
    role: 'spinbutton',
    'aria-label': type === 'literal' || type === 'era' ? undefined : labelOf(type, ctx.locale),
    'aria-valuenow': segment.value ?? undefined,
    'aria-valuemin': segment.min,
    'aria-valuemax': segment.max,
    'aria-valuetext': segmentValueText(segment, ctx),
    'aria-readonly': ctx.readOnly ? 'true' : undefined,
    'aria-disabled': ctx.disabled ? 'true' : undefined,
    'aria-required': ctx.required ? 'true' : undefined,
    'aria-invalid': ctx.invalid ? 'true' : undefined,
    'aria-describedby': ctx.first || ctx.invalid ? ctx.describedBy : undefined,
    contentEditable: editable || undefined,
    tabIndex: editable ? 0 : undefined,
    inputMode: editable ? (type === 'dayPeriod' ? 'text' : 'numeric') : undefined,
    enterKeyHint: editable ? 'next' : undefined,
    autoCorrect: editable ? 'off' : undefined,
    spellCheck: editable ? false : undefined,
    'data-segment': type,
    'data-placeholder': segment.placeholder ? '' : undefined,
  };
}

const rtl = (el: HTMLElement) =>
  typeof getComputedStyle === 'function' && getComputedStyle(el).direction === 'rtl';

/**
 * A segment's keys: ←/→ to the previous / next segment of `order` (no wrap, mirrored in RTL),
 * ↑/↓ a step, Page Up / Page Down a page step, Home / End the ends, Ctrl/Cmd+A kept from
 * selecting, and Enter submits the form like Enter in a native date input (UI SDK 4c25b938): it
 * clicks the default button, or submits a form without one when no other text field claims Enter.
 * Does nothing for a key something earlier prevented (a capture on the group).
 */
export function segmentKeydown(event: KeyboardEvent, ctx: SegmentKeyContext): void {
  // Behavior: react-aria useDateSegment onKeyDown, useSpinButton and useDatePickerGroup
  // (recon date-input.md §2.3).
  if (event.defaultPrevented) return;
  if (event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const { type, el } = ctx;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowRight': {
      event.preventDefault();
      const forward = (event.key === 'ArrowRight') !== rtl(el);
      ctx.order[ctx.order.indexOf(el) + (forward ? 1 : -1)]?.focus({ preventScroll: true });
      return;
    }
    case 'ArrowUp':
    case 'ArrowDown':
    case 'PageUp':
    case 'PageDown': {
      event.preventDefault();
      if (!ctx.editable) return;
      const up = event.key === 'ArrowUp' || event.key === 'PageUp';
      const size = event.key.startsWith('Page') ? ctx.pageStep(type) : 1;
      ctx.step(type, up ? size : -size, event, size > 1);
      return;
    }
    case 'Home':
    case 'End':
      event.preventDefault();
      if (ctx.editable) ctx.toEnd(type, event.key === 'Home' ? 'min' : 'max', event);
      return;
    case 'Enter': {
      if (isComposing(event)) return;
      ctx.commit(event);
      const named = ctx.form ? el.ownerDocument.getElementById(ctx.form) : null;
      const form = named instanceof HTMLFormElement ? named : el.closest('form');
      // A microtask later, so a controlled value the commit changed is in the hidden input.
      queueMicrotask(() => submitImplicitly(form));
      return;
    }
    default:
  }
}

function collapse(el: HTMLElement) {
  const selection = el.ownerDocument.defaultView?.getSelection();
  selection?.collapse(el, el.childNodes.length);
}

/**
 * Binds one contenteditable segment span: every native `beforeinput` is prevented and routed to
 * `handlers`, so the browser never writes the text React renders; a composition (which can't be
 * prevented) is put back on `input`; a selection inside collapses; Backspace and Delete work from
 * the key alone; focus moves to a neighbour when the focused segment unmounts. Returns the release.
 */
export function bindSegment(
  el: HTMLElement,
  type: () => EditableType,
  handlers: SegmentHandlers,
): () => void {
  // Behavior: react-aria useDateSegment (recon date-input.md §2.3 "Input path", kernel-fit.md §7).
  const doc = el.ownerDocument;
  let composed: string | null = null;
  const chars = (text: string, event: Event) => {
    for (const char of text) {
      if (/^\d$/.test(char)) handlers.digit(type(), char, event);
      else handlers.letter(type(), char, event);
    }
  };
  const beforeinput = (event: InputEvent) => {
    if (event.inputType === 'insertCompositionText') {
      // Not cancelable: remember the text to put back on `input`.
      composed = el.textContent;
      return;
    }
    event.preventDefault();
    const { inputType } = event;
    if (inputType.startsWith('delete')) {
      handlers.remove(type(), event);
    } else if (
      inputType === 'insertFromPaste' ||
      inputType === 'insertFromDrop' ||
      inputType === 'insertReplacementText'
    ) {
      const text = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
      if (text.trim()) handlers.paste(text.trim(), event);
    } else if (event.data != null) {
      chars(event.data, event);
    }
  };
  const input = (event: Event) => {
    const { inputType, data }: Partial<InputEvent> = event;
    if (inputType !== 'insertCompositionText' || composed === null) return;
    // React renders a single text child; writing the same string back leaves it in charge.
    el.textContent = composed;
    composed = null;
    // A phone keyboard can send a letter as a composition: AM/PM still takes it.
    if (data && !/\d/.test(data)) handlers.letter(type(), data.slice(-1), event);
  };
  const keydown = (event: KeyboardEvent) => {
    // WebKit sends no beforeinput for a key that has nothing to delete.
    if (event.defaultPrevented || (event.key !== 'Backspace' && event.key !== 'Delete')) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    handlers.remove(type(), event);
  };
  const selectionchange = () => {
    // Android composition breaks the DOM when a selection spans a segment.
    const selection = doc.defaultView?.getSelection();
    if (selection?.anchorNode && el.contains(selection.anchorNode) && !selection.isCollapsed) {
      collapse(el);
    }
  };
  const focus = () => {
    collapse(el);
    el.scrollIntoView?.({ block: 'nearest' });
  };
  el.addEventListener('beforeinput', beforeinput);
  el.addEventListener('input', input);
  el.addEventListener('keydown', keydown);
  el.addEventListener('focus', focus);
  doc.addEventListener('selectionchange', selectionchange);
  return () => {
    el.removeEventListener('beforeinput', beforeinput);
    el.removeEventListener('input', input);
    el.removeEventListener('keydown', keydown);
    el.removeEventListener('focus', focus);
    doc.removeEventListener('selectionchange', selectionchange);
    if (doc.activeElement !== el) return;
    const order = handlers.order().filter(other => other === el || other.isConnected);
    const at = order.indexOf(el);
    (order[at - 1] ?? order[at + 1])?.focus({ preventScroll: true });
  };
}

/**
 * A press on the group outside a segment (a literal, a gap): focus the segment before the press,
 * else the last; then back over empty segments, so an empty field starts at its first.
 */
export function focusLast(root: HTMLElement, target: EventTarget | null): void {
  // Behavior: react-aria useDatePickerGroup focusLast (recon date-input.md §2.4).
  const list = [...root.querySelectorAll<HTMLElement>('[role="spinbutton"][tabindex]')];
  const node = target instanceof Node && target !== root ? target : null;
  let at = list.length - 1;
  if (node) {
    const before = list.filter(
      el =>
        !el.contains(node) && el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const last = before.at(-1);
    if (last) at = list.indexOf(last);
  }
  while (at > 0 && list[at]?.hasAttribute('data-placeholder')) {
    if (!list[at - 1]?.hasAttribute('data-placeholder')) break;
    at--;
  }
  list[at]?.focus();
}
