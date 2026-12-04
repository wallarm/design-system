// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

import {
  type FileRejection,
  type FileRules,
  parseAccept,
  validateFiles,
} from '../../behaviors/files';
// A file input: the files a user picked or dropped, as its value. UI SDK's mechanics (a hidden
// `input type=file` that opens the picker and holds what a form submits, written through
// `DataTransfer`) with Zag's results (R73): the slots' attributes, single mode replacing, the
// dropzone as a button. Not ported (not in the oracle): item roving and Backspace remove, paste,
// folder reading, drag-accept / drag-reject status, change announcements and a document drop guard.
import { VISUALLY_HIDDEN } from '../../behaviors/formControl';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { notify } from '../../kernel/dispatch';
import type { ChangeDetails, ChangeSource } from '../../kernel/types';

/** @stable */
export type FileInputReason = 'picker' | 'drop' | 'remove-press' | 'reset' | 'imperative';
/**
 * Why `onReject` fired: a pick, a drop, or an `addFiles` call (`imperative`). A notification.
 * @stable
 */
export interface FileInputRejectDetails {
  reason: 'picker' | 'drop' | 'imperative';
  event?: Event;
  source: ChangeSource;
}

/** @experimental */
export interface FileInputOptions extends FileRules {
  /** The files; pass it with `onValueChange` to control them. */
  value?: File[];
  /** The files at first, uncontrolled. */
  defaultValue?: File[];
  /** Called before the change; `details.cancel()` keeps the current files. */
  onValueChange?: (files: File[], details: ChangeDetails<FileInputReason>) => void;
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
  /** Default true. False leaves drops on the dropzone to the browser. */
  allowDrop?: boolean;
}

/** @experimental */
export interface FileInputState {
  value: File[];
  /** The last pick's or drop's rejections, until the next one or `clearRejected()`. */
  rejected: FileRejection[];
  dragging: boolean;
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
}

const present = (flag: unknown) => (flag ? '' : undefined);
const isInert = (state: FileInputState) => state.disabled || state.readOnly;
const look = (state: FileInputState) => ({
  'data-disabled': present(state.disabled),
  'data-readonly': present(state.readOnly),
  'data-dragging': present(state.dragging),
});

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
  if (current.length === files.length && current.every((file, i) => file === files[i]))
    return false;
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
    disabled: false,
    readOnly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    accept: undefined,
    maxFiles: 1,
    allowDrop: true,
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
    // Zag `syncInputElement`: a write that changed the files fires a bubbling `change`, so a form's
    // change listener sees drops, removes, resets and controlled updates (the primitive listens to
    // `input`, so this does not loop). Not at mount, nor when a canceled picker puts files back:
    // nothing changed for the form there.
    const write = (notify = true) => {
      if (input && setInputFiles(input, store.get().value) && notify)
        input.dispatchEvent(new Event('change', { bubbles: true }));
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
          change('value', maxFiles <= 1 ? accepted : [...value, ...accepted], { reason, event });
        }
        if (rejected.length) notify(ctx, 'onReject', rejected, { reason, event });
        // The browser put the whole pick in the input, rejected files included (U4, an oracle bug).
        write();
      },
      remove(file: File, event?: Event) {
        const { value } = store.get();
        if (inert() || !value.includes(file)) return;
        change(
          'value',
          value.filter(item => item !== file),
          { reason: 'remove-press', event },
        );
      },
      /** Sets the files as given, without the rules (UI SDK `setValue`). */
      setFiles(files: File[], reason: FileInputReason = 'imperative', event?: Event) {
        change('value', files, { reason, event });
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
  // After UI SDK 90a50f2d: a step can't pass a `File`, so it names the file.
  agent: {
    actions: {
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
          (ctx.el as HTMLInputElement).value = '';
        },
        // Zag listens to `input`, as the DS tests do.
        input: (event, ctx) =>
          ctx.api.addFiles(Array.from((ctx.el as HTMLInputElement).files ?? []), 'picker', event),
      },
      bind: (el, ctx) => ctx.api.bindInput(el as HTMLInputElement),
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
      props: slotProps<{ disableClick?: boolean }>({ disableClick: true }),
      attrs: (state, view) => ({
        id: view.id('dropzone'),
        tabIndex: isInert(state) || view.props.disableClick ? undefined : 0,
        'aria-disabled': isInert(state) ? 'true' : undefined,
        ...look(state),
        'data-invalid': present(state.invalid),
      }),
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
          if (carriesFiles(event) && !state.dragging) ctx.store.set({ dragging: true });
        },
        dragleave: (event, ctx) => {
          if (event.relatedTarget instanceof Node && ctx.el.contains(event.relatedTarget)) return;
          ctx.store.set({ dragging: false });
        },
        drop: (event, ctx) => {
          const state = ctx.store.get();
          if (isInert(state) || !state.allowDrop) return;
          event.preventDefault();
          event.stopPropagation();
          ctx.store.set({ dragging: false });
          // The files themselves, not `webkitGetAsEntry()` (no folders), so a synthetic drop works.
          if (carriesFiles(event))
            ctx.api.addFiles(Array.from(event.dataTransfer?.files ?? []), 'drop', event);
        },
      },
    },
  },
});
