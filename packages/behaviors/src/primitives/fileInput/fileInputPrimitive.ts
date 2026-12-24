// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

// A file input: the files a user picked, dropped or pasted, as its value. UI SDK's mechanics (a
// hidden `input type=file` that opens the picker and holds what a form submits, written through
// `DataTransfer`) with Zag's results (R73): the slots' attributes, single mode replacing, the
// dropzone as a button. From UI SDK c0159a7b: pastes into the dropzone or its `pasteTarget`
// (`file-input-dropzone.ts`; through the drop's gates, off with `allowPaste: false`), `added` /
// `removed` / `rejected` in the change details, the drag-accept / drag-reject status, and the
// `list` / `item` / `item-remove` parts (`file-input-api.ts` `removeItem`, `itemKeydown`). Not
// ported: folder reading, change announcements, a page-wide `target` and the document drop guard
// (the DS twin keeps its own).
import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import {
  dragStatus,
  type FileRejection,
  type FileRules,
  parseAccept,
  pastedFiles,
  pastesText,
  validateFiles,
} from '../../behaviors/platform/files';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { notify } from '../../kernel/dispatch';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails, ChangeSource } from '../../kernel/types';

/** @stable */
export type FileInputReason = 'picker' | 'drop' | 'paste' | 'remove-press' | 'reset' | 'imperative';
/**
 * Why `onReject` fired: a pick, a drop, a paste, or an `addFiles` call (`imperative`). A notification.
 * @stable
 */
export interface FileInputRejectDetails {
  reason: 'picker' | 'drop' | 'paste' | 'imperative';
  event?: Event;
  source: ChangeSource;
}

/**
 * What `onValueChange` receives beside the files: the reason, and what the change added, removed
 * (a replaced file in single mode included) and rejected (UI SDK `FileInputValueChangeDetails`).
 * @stable
 */
export type FileInputChangeDetails = ChangeDetails<FileInputReason> & {
  /** The files that joined the value. */
  added: File[];
  /** The files that left the value. */
  removed: File[];
  /** The files that failed the rules, each with its reasons; they never join the value. */
  rejected: FileRejection[];
};

/**
 * Where a dropzone also takes pasted files: the page, an element, a CSS selector, or a function
 * that returns an element, like a composer's text area.
 * @experimental
 */
export type FileInputPasteTarget =
  | 'document'
  | (string & {})
  | Element
  | null
  | (() => Element | null | undefined);

/** @experimental */
export interface FileInputOptions extends FileRules {
  /** The files; pass it with `onValueChange` to control them. */
  value?: File[];
  /** The files at first, uncontrolled. */
  defaultValue?: File[];
  /** Called before the change; `details.cancel()` keeps the current files. */
  onValueChange?: (files: File[], details: FileInputChangeDetails) => void;
  /** A pick or drop rejected some files, each with every reason; after `onValueChange`. */
  onReject?: (rejections: FileRejection[], details: FileInputRejectDetails) => void;
  /** Disables the trigger and the dropzone; `data-disabled` on the parts. */
  disabled?: boolean;
  /** Keeps the files, but nothing picks, drops or removes. */
  readOnly?: boolean;
  /** `required` on the hidden input. */
  required?: boolean;
  /** `data-invalid` on the dropzone and the trigger. */
  invalid?: boolean;
  /** The hidden input's name, for form submission. */
  name?: string;
  /** The hidden input's `form`: the id of a form it belongs to outside its own. */
  form?: string;
  /** Default true. False leaves drops on the dropzone to the browser, and turns pastes off. */
  allowDrop?: boolean;
  /**
   * Default true: files pasted while focus is in a dropzone (or its `pasteTarget`) join as a drop
   * would. A text paste into a text field is always the text's.
   */
  allowPaste?: boolean;
}

/** @experimental */
export interface FileInputState {
  value: File[];
  /** The last pick's or drop's rejections, until the next one or `clearRejected()`. */
  rejected: FileRejection[];
  dragging: boolean;
  /** How the dragged files look from their types and count, while `dragging`. */
  drag: 'accept' | 'reject' | null;
  /** The item that takes Tab into the list, by key: the last one focused, else the first. */
  activeItem: string | null;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  name: string | undefined;
  form: string | undefined;
  /** The hidden input's `accept`. */
  accept: string | undefined;
  maxFiles: number;
  allowDrop: boolean;
  allowPaste: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const isInert = (state: FileInputState) => state.disabled || state.readOnly;
const takesPaste = (state: FileInputState) =>
  !isInert(state) && state.allowDrop && state.allowPaste;
const look = (state: FileInputState) => ({
  'data-disabled': present(state.disabled),
  'data-readonly': present(state.readOnly),
  'data-dragging': present(state.dragging),
});

// Files have no natural key, so each gets one the first time it's seen (UI SDK `fileKey`).
const fileKeys = new WeakMap<File, string>();
let fileCount = 0;
/**
 * A key for a file that stays the same while the file lives, for lists keyed by file.
 * @experimental
 */
export function fileKey(file: File): string {
  let key = fileKeys.get(file);
  if (!key) fileKeys.set(file, (key = `file-${++fileCount}`));
  return key;
}

// The item that takes Tab into the list: the last one focused, else the first.
function isActiveItem(state: FileInputState, key: string) {
  const active = state.activeItem;
  if (active && state.value.some(file => fileKey(file) === active)) return active === key;
  const [first] = state.value;
  return first !== undefined && fileKey(first) === key;
}

// The hidden native input the `input` slot renders on.
const nativeInput = (el: HTMLElement) =>
  el instanceof viewOf(el).HTMLInputElement ? el : undefined;

// A paste reaches the zone and its paste target, and nested zones: only the first takes it.
const claimed = new WeakSet<Event>();

function resolvePasteTarget(target: FileInputPasteTarget | undefined, doc: Document) {
  if (typeof target === 'function') return target();
  if (typeof target === 'string' && target !== 'document') return doc.querySelector(target);
  return target;
}

// Zag `isInteractiveTarget`: a press on a control inside the dropzone is that control's.
const INTERACTIVE =
  "button, a[href], input:not([type='file']), select, textarea, [tabindex], [contenteditable]";
function fromInside(event: Event, zone: HTMLElement) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target || target.getAttribute('type') === 'file') return false;
  const control = target.closest(INTERACTIVE);
  return control !== null && control !== zone && zone.contains(control);
}

const carriesFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).some(
    type => type === 'Files' || type === 'application/x-moz-file',
  );

/**
 * Puts `files` in a file input, so its form submits exactly those (UI SDK `setInputFiles`).
 * True when the input's files changed.
 */
function setInputFiles(input: HTMLInputElement, files: File[]) {
  const current = Array.from(input.files ?? []);
  if (current.length === files.length && current.every((file, i) => file === files[i])) {
    return false;
  }
  if (typeof DataTransfer !== 'function') return false;
  try {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
    return true;
  } catch {
    // An old browser refuses to construct DataTransfer: the input keeps what it had.
    return false;
  }
}

// UI SDK c0159a7b `agent.ts`: a step's text isn't a file, so it fails the step.
const agentFiles = (files: unknown): File[] => {
  const list = [files].flat();
  const picked = list.filter((file): file is File => file instanceof File);
  if (picked.length < list.length) {
    throw new Error(
      "It takes files, and a step's text isn't one. Leave choosing a file to the person. remove and clear take the files it holds.",
    );
  }
  return picked;
};

/**
 * File input: pick through a hidden native input, drop on a dropzone, validated by `FileRules`.
 * @stable
 */
export const fileInput = definePrimitive({
  // Zag's scope name, so the parts' `data-slot`s are the DS FileUpload's (`file-upload-dropzone`).
  name: 'file-upload',
  state: (options: FileInputOptions): FileInputState => ({
    value: options.value ?? options.defaultValue ?? [],
    rejected: [],
    dragging: false,
    drag: null,
    activeItem: null,
    disabled: false,
    readOnly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    accept: undefined,
    maxFiles: 1,
    allowDrop: true,
    allowPaste: true,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    required: options.required ?? false,
    invalid: options.invalid ?? false,
    name: options.name,
    form: options.form,
    accept: parseAccept(options.accept).join(',') || undefined,
    maxFiles: options.maxFiles ?? 1,
    allowDrop: options.allowDrop ?? true,
    allowPaste: options.allowPaste ?? true,
  }),
  controlled: ['value'],
  options: {
    onReject: 'callback',
    maxSize: 'number',
    minSize: 'number',
    validate: 'action',
    value: 'value',
  },
  api: ctx => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    // What a form reset goes back to: the first render's files (controlled or default).
    const initial = store.get().value;
    let input: HTMLInputElement | null = null;
    const slotParts = (slot: string) =>
      [...ctx.parts()]
        .filter(part => part.slot === slot)
        .sort((a, b) =>
          a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        );
    const items = () => slotParts('item');
    const partEl = (slot: string) => slotParts(slot)[0]?.el;
    // Zag `syncInputElement`: a write that changed the files fires a bubbling `change`, so a form's
    // change listener sees drops, removes, resets and controlled updates (the primitive listens to
    // `input`, so this does not loop). Not at mount, nor when a canceled picker puts files back:
    // nothing changed for the form there.
    const write = (notify = true) => {
      if (input && setInputFiles(input, store.get().value) && notify) {
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };
    const restore = () => write(false);
    const inert = () => isInert(store.get());

    const api = {
      /** The files it holds. */
      getValue: () => store.get().value,
      /** Opens the picker (synchronously, so the user activation holds). */
      open() {
        if (!inert()) input?.click();
      },
      /**
       * Runs `files` through the rules: in single mode (`maxFiles` 1) an accepted file replaces the
       * held one, else they join it; a batch with nothing accepted keeps the files held.
       */
      addFiles(
        files: File[],
        reason: FileInputRejectDetails['reason'] = 'imperative',
        event?: Event,
      ) {
        if (inert()) return;
        const { value, maxFiles } = store.get();
        const { accepted, rejected } = validateFiles(files, value, { ...options(), maxFiles });
        if (accepted.length || rejected.length) store.set({ rejected });
        if (accepted.length) {
          const single = maxFiles <= 1;
          change('value', single ? accepted : [...value, ...accepted], {
            reason,
            event,
            added: accepted,
            removed: single ? value.filter(file => !accepted.includes(file)) : [],
            rejected,
          });
        }
        if (rejected.length) notify(ctx, 'onReject', rejected, { reason, event });
        // The browser put the whole pick in the input, rejected files included (U4, an oracle bug).
        write();
      },
      remove(file: File, event?: Event) {
        const { value } = store.get();
        if (inert() || !value.includes(file)) return false;
        return change(
          'value',
          value.filter(item => item !== file),
          { reason: 'remove-press', event, added: [], removed: [file], rejected: [] },
        );
      },
      /** Sets the files as given, without the rules (UI SDK `setValue`). */
      setFiles(files: File[], reason: FileInputReason = 'imperative', event?: Event) {
        const { value } = store.get();
        change('value', files, {
          reason,
          event,
          added: files.filter(file => !value.includes(file)),
          removed: value.filter(file => !files.includes(file)),
          rejected: [],
        });
      },
      /**
       * Removes an item's file. When the item held focus, focus goes to the next item, else the
       * one before, else the trigger, once the file has gone (a controlled value by the next
       * microtask; one its owner kept keeps the item and its focus).
       */
      removeItem(file: File, event?: Event) {
        const list = items();
        const index = list.findIndex(part => part.props.file === file);
        const el = list[index]?.el;
        const hadFocus = !!el?.contains(el.ownerDocument.activeElement);
        const neighbour = list[index + 1] ?? list[index - 1];
        if (!api.remove(file, event) || !hadFocus) return;
        const moveFocus = () => {
          if (store.get().value.includes(file)) return;
          if (neighbour?.el.isConnected) neighbour.el.focus();
          else partEl('trigger')?.focus();
        };
        if (options().value === undefined) moveFocus();
        else queueMicrotask(moveFocus);
      },
      /** Arrow keys, Home and End move between items; Backspace and Delete remove the focused one. */
      itemKeydown(event: KeyboardEvent, el: HTMLElement, file: File) {
        if (event.target !== el || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Backspace' || event.key === 'Delete') {
          event.preventDefault();
          api.removeItem(file, event);
          return;
        }
        const list = items().map(part => part.el);
        const at = list.indexOf(el);
        const rtl = getComputedStyle(el).direction === 'rtl';
        const next = {
          ArrowDown: 1,
          ArrowUp: -1,
          ArrowRight: rtl ? -1 : 1,
          ArrowLeft: rtl ? 1 : -1,
        }[event.key];
        const to =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? list.length - 1
              : next === undefined
                ? -1
                : // UI SDK `moveIndex(…, loop: false)`: the ends stop, they don't wrap.
                  Math.max(0, Math.min(list.length - 1, at + next));
        const target = list[to];
        if (!target) return;
        event.preventDefault();
        target.focus();
      },
      setActiveItem(key: string) {
        if (store.get().activeItem !== key) store.set({ activeItem: key });
      },
      /** Takes the files a paste carries, unless it is text for a text field (UI SDK `onPaste`). */
      paste(event: ClipboardEvent) {
        if (!takesPaste(store.get()) || claimed.has(event)) return;
        const files = pastedFiles(event);
        if (!files.length || pastesText(event)) return;
        claimed.add(event);
        event.preventDefault();
        api.addFiles(files, 'paste', event);
      },
      /** The drag status for what a drag exposes: its files' types and count (UI SDK `dragStatus`). */
      dragStatusOf(types: string[]) {
        const { value, maxFiles } = store.get();
        const room = maxFiles > 1 ? Math.max(0, maxFiles - value.length) : 1;
        return dragStatus(types, { accept: options().accept, maxFiles: room });
      },
      clearRejected() {
        store.set({ rejected: [] });
      },
      bindInput(el: HTMLInputElement) {
        input = el;
        write(false);
        let written = store.get().value;
        const unsubscribe = store.subscribe(() => {
          const { value } = store.get();
          if (value === written) return;
          written = value;
          write();
        });
        // A canceled picker: the click emptied the input, so put the files back.
        el.addEventListener('cancel', restore);
        const { form } = el;
        // The reset event comes before the form empties its controls: write after it.
        const onReset = () => {
          change('value', initial, { reason: 'reset' });
          setTimeout(() => write());
        };
        form?.addEventListener('reset', onReset);
        return () => {
          input = null;
          unsubscribe();
          el.removeEventListener('cancel', restore);
          form?.removeEventListener('reset', onReset);
        };
      },
    };
    return api;
  },
  // A person picks the files: an agent can't hand the page one, only remove one it holds.
  // After UI SDK 90a50f2d: a step can't pass a `File`, so it names the file. UI SDK c0159a7b's
  // `setValue` and `addFiles` take files only, so a step's text fails them; `clear` too. Not its
  // `open`: the bridge reads an `open` on a list value as an accordion's, and a picker needs the
  // person's own press.
  agent: {
    actions: {
      setValue: (api, files: File[]) => api.setFiles(agentFiles(files)),
      addFiles: (api, files: File[]) => api.addFiles(agentFiles(files)),
      clear: api => api.setFiles([]),
      remove: (api, name: string) => {
        const files = api.getValue();
        const file = files.find(item => item.name === name);
        if (!file) {
          throw new Error(
            `No file ${JSON.stringify(name)}. Its files: ${files.map(item => item.name).join(', ') || 'none'}.`,
          );
        }
        api.remove(file);
      },
    },
  },
  slots: {
    root: { attrs: look },
    // Zag's `hidden-input` part: `data-slot` `file-upload-hidden-input`, as the DS.
    'hidden-input': {
      attrs: (state, view) => ({
        id: view.id('hidden-input'),
        type: 'file',
        tabIndex: -1,
        'aria-hidden': 'true',
        // Zag: read-only disables the input too, so nothing can be picked.
        disabled: isInert(state) || undefined,
        required: state.required || undefined,
        name: state.name,
        form: state.form,
        accept: state.accept,
        multiple: state.maxFiles > 1 || undefined,
        style: VISUALLY_HIDDEN,
      }),
      on: {
        // Emptied on each open, so picking the same file again reports it; kept off the dropzone,
        // which would open the picker again.
        click: (event, ctx) => {
          event.stopPropagation();
          const input = nativeInput(ctx.el);
          if (input) input.value = '';
        },
        // Zag listens to `input`, as the DS tests do.
        input: (event, ctx) =>
          ctx.api.addFiles(Array.from(nativeInput(ctx.el)?.files ?? []), 'picker', event),
      },
      bind: (el, ctx) => {
        const input = nativeInput(el);
        return input && ctx.api.bindInput(input);
      },
    },
    trigger: {
      attrs: (state, view) => ({
        id: view.id('trigger'),
        type: 'button',
        disabled: isInert(state) || undefined,
        'data-disabled': present(state.disabled),
        'data-readonly': present(state.readOnly),
        'data-invalid': present(state.invalid),
      }),
      press: ctx => ctx.api.open(),
    },
    dropzone: {
      role: 'button',
      focus: (_state, view) =>
        view.props.disableClick ? { none: 'It only takes drops.' } : 'tab-stop',
      // Zag `getDropzoneProps({ disableClick })`: no Tab stop, and a press does not open the picker
      // (drops are the root's `allowDrop`). The role stays button, as the DS sets it back.
      // `pasteTarget` (UI SDK): somewhere else pastes are taken from, read when the paste happens.
      props: slotProps<{ disableClick?: boolean; pasteTarget?: FileInputPasteTarget }>({
        disableClick: true,
        pasteTarget: true,
      }),
      attrs: (state, view) => ({
        id: view.id('dropzone'),
        tabIndex: isInert(state) || view.props.disableClick ? undefined : 0,
        'aria-disabled': isInert(state) ? 'true' : undefined,
        ...look(state),
        'data-drag-accept': present(state.dragging && state.drag === 'accept'),
        'data-drag-reject': present(state.dragging && state.drag === 'reject'),
        'data-invalid': present(state.invalid),
      }),
      bind: (el, ctx) => {
        const doc = el.ownerDocument;
        const onPaste = (event: ClipboardEvent) => ctx.api.paste(event);
        const onDocumentPaste = (event: ClipboardEvent) => {
          const target = resolvePasteTarget(ctx.props.pasteTarget, doc);
          if (
            target === 'document' ||
            (target instanceof Node &&
              event.target instanceof Node &&
              target.contains(event.target))
          ) {
            ctx.api.paste(event);
          }
        };
        el.addEventListener('paste', onPaste);
        doc.addEventListener('paste', onDocumentPaste, true);
        return () => {
          el.removeEventListener('paste', onPaste);
          doc.removeEventListener('paste', onDocumentPaste, true);
        };
      },
      on: {
        click: (event, ctx) => {
          if (!ctx.props.disableClick && !fromInside(event, ctx.el)) ctx.api.open();
        },
        keydown: (event, ctx) => {
          if (ctx.props.disableClick) return;
          if ((event.key !== 'Enter' && event.key !== ' ') || fromInside(event, ctx.el)) return;
          event.preventDefault();
          ctx.api.open();
        },
        dragover: (event, ctx) => {
          const state = ctx.store.get();
          if (isInert(state) || !state.allowDrop) return;
          event.preventDefault();
          event.stopPropagation();
          try {
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
          } catch {
            // A read-only dataTransfer (a synthetic event).
          }
          if (carriesFiles(event) && !state.dragging) {
            const types = Array.from(event.dataTransfer?.items ?? [])
              .filter(item => item.kind === 'file')
              .map(item => item.type);
            ctx.store.set({ dragging: true, drag: ctx.api.dragStatusOf(types) });
          }
        },
        dragleave: (event, ctx) => {
          if (event.relatedTarget instanceof Node && ctx.el.contains(event.relatedTarget)) return;
          ctx.store.set({ dragging: false, drag: null });
        },
        drop: (event, ctx) => {
          const state = ctx.store.get();
          if (isInert(state) || !state.allowDrop) return;
          event.preventDefault();
          event.stopPropagation();
          ctx.store.set({ dragging: false, drag: null });
          // The files themselves, not `webkitGetAsEntry()` (no folders), so a synthetic drop works.
          if (carriesFiles(event)) {
            ctx.api.addFiles(Array.from(event.dataTransfer?.files ?? []), 'drop', event);
          }
        },
      },
    },
    // The files, as a list (UI SDK). Render an `item` per file inside it.
    list: {
      role: 'list',
      attrs: state => ({
        'data-disabled': present(state.disabled),
        'data-readonly': present(state.readOnly),
      }),
    },
    // One file, keyed by `fileKey(file)`: one tab stop for the list, arrow keys between items,
    // Backspace or Delete removes it (UI SDK). A row whose own buttons take focus skips this part.
    item: {
      role: 'listitem',
      focus: 'roving',
      props: slotProps<{ file: File; value: string }>({ file: true, value: true }),
      attrs: (state, view) => ({
        tabIndex: isActiveItem(state, String(view.key)) ? 0 : -1,
        'data-disabled': present(state.disabled),
        'data-readonly': present(state.readOnly),
      }),
      on: {
        keydown: (event, ctx) => {
          if (!isInert(ctx.store.get())) ctx.api.itemKeydown(event, ctx.el, ctx.props.file);
        },
        focusin: (_event, ctx) => ctx.api.setActiveItem(String(ctx.key)),
      },
    },
    // The item's file name and size (Zag's `item-name`, `item-size-text`), for the React parts to
    // fill in.
    'item-name': {},
    'item-size': {},
    // Removes its item's file; out of the tab order, since Backspace on the item does the same.
    // Named "Remove <file name>" unless the part is given a name.
    'item-remove': {
      props: slotProps<{ file: File; value?: string }>({ file: true, value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-label': `Remove ${view.props.file.name}`,
        disabled: isInert(state) || undefined,
        'data-disabled': present(state.disabled),
      }),
      press: (ctx, event) => ctx.api.removeItem(ctx.props.file, event),
    },
    // The files the last pick or drop rejected (Zag's `item-group` with `type: 'rejected'`), as an
    // alert, so the reasons are read out as they appear. Kept mounted while empty: a live region
    // added with its text is not always announced.
    rejections: { role: 'alert' },
  },
});
