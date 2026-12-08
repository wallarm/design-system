// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { fieldRoots, holdRoot } from '../../behaviors/fieldRoot';
import { findControl } from '../../behaviors/formControl';
import { definePrimitive } from '../../kernel/definePrimitive';
import { type Ids, slotId } from '../../kernel/ids';
import { mounted } from '../../kernel/mounted';
import type { Attrs, Store } from '../../kernel/types';
import { bindValidity, type FieldValidity } from './fieldValidity';

// A field ties a control to its label, description and error, with Ark's DOM (ids, attributes,
// mounted-only references). The browser's validation is in the state only (`validity`): it writes
// no attribute and takes no focus, and UI SDK's announcements are not ported, since the oracle (DS
// Field on Ark) has none of them.

/** @experimental */
export interface FieldOptions {
  /** Disables the control; `data-disabled` on the parts. */
  disabled?: boolean;
  /** `aria-invalid` on the control, `data-invalid` on the parts; the Error part then describes it. */
  invalid?: boolean;
  /** `readOnly` on the control; `data-readonly` on the parts. */
  readOnly?: boolean;
  /** `required` on the control; `data-required` on the parts. */
  required?: boolean;
  /** Ids to use for the parts instead of generated ones. */
  ids?: Ids<'root' | 'label' | 'description' | 'error' | 'control'>;
}

/** @experimental */
export interface FieldState {
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  required: boolean;
  /** Mounted parts (bind), so references never dangle. */
  labelled: boolean;
  described: boolean;
  errored: boolean;
  /** The control's own id (R57), which the label names; else null: the control id is `id('control')`. */
  controlId: string | null;
  /**
   * The browser's own validation, once a submit (or `reportValidity()`) found a control invalid, for
   * an error part to show; `null` before that and after a form reset. It changes no attribute:
   * `invalid` stays the app's.
   */
  validity: FieldValidity | null;
}

/** @experimental */
export interface FieldApi {
  /** The id of a part, through the committed `ids`; render reads `useFieldState`'s `id` instead. */
  id(slot: string): string;
  /** Registers a control part (a ref callback): the root then writes nothing to the DOM. */
  adopt(el: HTMLElement): () => void;
  /** Whether a control part is registered. */
  hasPart(): boolean;
}

const present = (flag: boolean) => (flag ? '' : undefined);
/**
 * Ark `getControlProps`: what a control part renders (R55), its own props over it.
 * @stable
 */
export function fieldControlAttrs(state: FieldState, id: (slot: string) => string): Attrs {
  return {
    id: id('control'),
    'aria-describedby': state.described ? id('description') : undefined,
    'aria-errormessage': state.errored && state.invalid ? id('error') : undefined,
    'aria-invalid': state.invalid ? 'true' : undefined,
    'data-invalid': present(state.invalid),
    'data-required': present(state.required),
    'data-readonly': present(state.readOnly),
    required: state.required || undefined,
    disabled: state.disabled || undefined,
    readOnly: state.readOnly || undefined,
  };
}

// Bound field roots (`fieldRoot.ts`), so a control inside a nested field is that field's.
const ownControl = (root: HTMLElement) => (el: HTMLElement) => {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (fieldRoots.has(node)) return node === root;
  }
  return false;
};
// Elements a `<label for>` names; others get `aria-labelledby` from a found-control field.
const LABELABLE = 'input,select,textarea,button,meter,output,progress';
// A control that opens a popup when clicked: its label focuses it instead (see the label slot).
const POPUP_TRIGGER = '[role="combobox"],[aria-haspopup]:not([aria-haspopup="false"])';
const tokens = (value: string | null) => (value ?? '').split(/\s+/).filter(Boolean);

/** `fieldControlAttrs` as DOM attributes for a found control, without `id` and describedby. */
function foundAttrs(state: FieldState, id: (slot: string) => string, el: HTMLElement) {
  const { id: _id, 'aria-describedby': _described, ...attrs } = fieldControlAttrs(state, id);
  const dom = new Map<string, string>();
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    dom.set(name === 'readOnly' ? 'readonly' : name, value === true ? '' : String(value));
  }
  if (state.labelled && !el.matches(LABELABLE)) dom.set('aria-labelledby', id('label'));
  return dom;
}

/**
 * Without a control part (a plain input, a DS control), the root finds its control and writes the
 * control attrs itself (UI SDK `bindFoundControl`): a microtask find, again on each subtree change.
 * It writes only what the control does not set itself, and removes only what it wrote.
 */
function bindFoundControl(root: HTMLElement, api: FieldApi, store: Store<FieldState>) {
  let current: HTMLElement | undefined;
  // Attributes the field wrote, with their values; the rest are the control's own.
  let written = new Map<string, string>();
  // The ids the field appended to the control's description, after the control's own.
  let added: string[] = [];
  // The id the field gave the control (it had none), so an ids change can move it.
  let given: string | undefined;

  const write = (next: Map<string, string>, refs: string[]) => {
    const el = current;
    if (!el) return;
    const kept = new Map<string, string>();
    for (const name of new Set([...written.keys(), ...next.keys()])) {
      const value = next.get(name);
      const now = el.getAttribute(name);
      const ours = now !== null && now === written.get(name);
      if (value === undefined) {
        if (ours) el.removeAttribute(name);
      } else if (now === null || ours) {
        if (now !== value) el.setAttribute(name, value);
        kept.set(name, value);
      }
    }
    written = kept;
    const own = tokens(el.getAttribute('aria-describedby')).filter(ref => !added.includes(ref));
    const describedBy = [...own, ...refs].join(' ');
    if (!describedBy) el.removeAttribute('aria-describedby');
    else if (el.getAttribute('aria-describedby') !== describedBy)
      el.setAttribute('aria-describedby', describedBy);
    added = refs;
  };
  const sync = () => {
    if (!current || !root.contains(current) || api.hasPart()) return;
    const state = store.get();
    write(foundAttrs(state, api.id, current), state.described ? [api.id('description')] : []);
  };
  const release = () => {
    write(new Map(), []);
    if (current && given !== undefined && current.id === given) current.removeAttribute('id');
    given = undefined;
    current = undefined;
  };
  // The control's own component rewriting its description or id: the field follows.
  const observed = new MutationObserver(() => {
    if (current && !api.hasPart()) store.set({ controlId: current.id || null });
    sync();
  });
  const find = () => {
    if (api.hasPart()) {
      release();
      return;
    }
    const next = findControl(root, ownControl(root));
    if (next === current) return;
    release();
    if (!next) return;
    current = next;
    if (!next.id) {
      next.id = api.id('control');
      given = next.id;
    }
    observed.disconnect();
    observed.observe(next, { attributeFilter: ['aria-describedby', 'id'] });
    store.set({ controlId: next.id });
    // The label's `for` follows `controlId` on the next render; until then it names the default
    // control id, not this control's own (a select trigger's). Point it now, unless the label
    // was given its own target.
    const label = root.ownerDocument.getElementById(api.id('label'));
    if (label instanceof HTMLLabelElement && label.htmlFor === api.id('control')) {
      label.htmlFor = next.id;
    }
    sync();
  };
  // Ours: the root binds after its children in the same commit, so the control is usually there
  // already: find it now, so the label names it before anything reads the page (an agent's
  // snapshot right after render). The microtask finds a control that binds later; a bind undone
  // before it (StrictMode, a quick unmount) finds nothing.
  let active = true;
  find();
  queueMicrotask(() => active && find());
  const unsubscribe = store.subscribe(() => {
    find();
    sync();
  });
  const tree = new MutationObserver(find);
  // A control can take its role after it arrives, like a select trigger's
  // button that its custom element binds a moment later. (Upstream also watches `data-slot`, which
  // our `controlSelector` doesn't read.)
  tree.observe(root, { childList: true, subtree: true, attributeFilter: ['role'] });
  // An options-only change (`ids`) changes no state: the root's `update` calls this after it.
  const refresh = () => {
    const id = api.id('control');
    if (current && given !== undefined && current.id === given && id !== given) {
      current.id = id;
      given = id;
      store.set({ controlId: id });
    }
    sync();
  };
  return {
    refresh,
    unbind: () => {
      active = false;
      unsubscribe();
      tree.disconnect();
      observed.disconnect();
      release();
      if (!api.hasPart()) store.set({ controlId: null });
    },
  };
}

/**
 * Field (Ark `Field`): a `role=group` root tying a control to its label, description and error.
 * @experimental
 */
export const field = definePrimitive({
  name: 'field',
  state: (_options: FieldOptions): FieldState => ({
    disabled: false,
    invalid: false,
    readOnly: false,
    required: false,
    labelled: false,
    described: false,
    errored: false,
    controlId: null,
    validity: null,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    invalid: options.invalid ?? false,
    readOnly: options.readOnly ?? false,
    required: options.required ?? false,
  }),
  api: (ctx): FieldApi => {
    let parts = 0;
    const api: FieldApi = {
      id: slot => slotId(ctx.id, ctx.options(), slot),
      adopt(el) {
        parts += 1;
        const follow = () => ctx.store.set({ controlId: el.id || null });
        follow();
        // The control's id can change after it registers; the label follows it.
        const observer = new MutationObserver(follow);
        observer.observe(el, { attributeFilter: ['id'] });
        return () => {
          parts -= 1;
          observer.disconnect();
          ctx.store.set({ controlId: null });
        };
      },
      hasPart: () => parts > 0,
    };
    return api;
  },
  agent: { read: state => (state.invalid ? { invalid: true } : {}) },
  slots: {
    root: {
      role: 'group',
      attrs: (state, view) => ({
        id: view.id('root'),
        'data-disabled': present(state.disabled),
        'data-invalid': present(state.invalid),
        'data-readonly': present(state.readOnly),
      }),
      bind: (el, ctx) => {
        // Registered first: finding the control now checks it is this field's own.
        let resync: (() => void) | undefined;
        const release = holdRoot(el, () => resync?.());
        const { refresh, unbind } = bindFoundControl(el, ctx.api, ctx.store);
        resync = refresh;
        const { store } = ctx;
        const unvalidate = bindValidity(el, ownControl(el), !!store.get().validity, next => {
          const now = store.get().validity;
          if (now?.valid !== next?.valid || now?.message !== next?.message) {
            store.set({ validity: next });
          }
        });
        return () => {
          unvalidate();
          release();
          unbind();
        };
      },
      // After `setOptions` (same commit): a new `ids` re-syncs the found control.
      update: el => fieldRoots.get(el)?.(),
    },
    label: {
      attrs: (state, view) => ({
        id: view.id('label'),
        // The label's own target wins, as Ark's `mergeProps(getLabelProps(), props)`.
        htmlFor:
          (view.props.htmlFor as string | undefined) ?? state.controlId ?? view.id('control'),
        'data-disabled': present(state.disabled),
        'data-invalid': present(state.invalid),
        'data-readonly': present(state.readOnly),
        'data-required': present(state.required),
      }),
      on: {
        // Ours: a label focuses a control that opens a popup on click (a select's or a combobox's
        // button trigger) without opening it, as a native select's label and UI SDK's SelectLabel
        // do. The browser would click it instead, which opens the list.
        click: (event, ctx) => {
          const id = (ctx.el as HTMLLabelElement).htmlFor;
          const root = ctx.el.getRootNode() as Document | ShadowRoot;
          const control = id ? root.getElementById?.(id) : null;
          if (!control || !(event.target instanceof Node) || control.contains(event.target)) return;
          if (control.matches('input,textarea,select') || !control.matches(POPUP_TRIGGER)) return;
          event.preventDefault();
          control.focus();
        },
      },
      bind: (_el, ctx) => mounted(ctx.store, 'labelled'),
    },
    description: {
      attrs: (state, view) => ({
        id: view.id('description'),
        'data-disabled': present(state.disabled),
      }),
      bind: (_el, ctx) => mounted(ctx.store, 'described'),
    },
    // No aria-live: the DS error part drops Ark's and renders `role=alert`.
    error: {
      attrs: (_state, view) => ({ id: view.id('error') }),
      bind: (_el, ctx) => mounted(ctx.store, 'errored'),
    },
  },
});

/** @experimental */
export interface FieldSetOptions {
  /** Disables the fieldset and every control inside. */
  disabled?: boolean;
  /** `data-invalid` on the parts; the Error part then describes the group. */
  invalid?: boolean;
  /** Ids to use for the parts instead of generated ones. */
  ids?: Ids<'legend' | 'description' | 'error'>;
}

/** @experimental */
export interface FieldSetState {
  disabled: boolean;
  invalid: boolean;
  /** Mounted parts (bind), so references never dangle. */
  legended: boolean;
  described: boolean;
  errored: boolean;
}

/**
 * Field set (Ark `Fieldset`): a native `<fieldset>`, so `disabled` disables every native control
 * inside it. `required` and `readOnly` are not options: Ark leaks them onto the `<fieldset>` (R59).
 * @experimental
 */
export const fieldSet = definePrimitive({
  // Named `field`, so its data-slots are DS Field's in fieldset mode (`field`, `field-legend`, …).
  name: 'field',
  state: (_options: FieldSetOptions): FieldSetState => ({
    disabled: false,
    invalid: false,
    legended: false,
    described: false,
    errored: false,
  }),
  sync: options => ({ disabled: options.disabled ?? false, invalid: options.invalid ?? false }),
  api: () => ({}),
  // Reported as `field`, the name it shares with Field (its data-slots and DEV messages).
  agent: {},
  slots: {
    root: {
      attrs: (state, view) => ({
        disabled: state.disabled || undefined,
        'data-disabled': present(state.disabled),
        'data-invalid': present(state.invalid),
        'aria-labelledby': state.legended ? view.id('legend') : undefined,
        // Ark's order: the error first, then the description.
        'aria-describedby':
          [
            state.errored && state.invalid ? view.id('error') : '',
            state.described ? view.id('description') : '',
          ]
            .filter(Boolean)
            .join(' ') || undefined,
      }),
    },
    legend: {
      attrs: (_state, view) => ({ id: view.id('legend') }),
      bind: (_el, ctx) => mounted(ctx.store, 'legended'),
    },
    description: {
      attrs: (_state, view) => ({ id: view.id('description') }),
      bind: (_el, ctx) => mounted(ctx.store, 'described'),
    },
    error: {
      attrs: (_state, view) => ({ id: view.id('error') }),
      bind: (_el, ctx) => mounted(ctx.store, 'errored'),
    },
  },
});
