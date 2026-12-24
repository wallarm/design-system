// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import {
  closedToFields,
  fieldOf,
  fieldRoots,
  holdRoot,
} from '../../behaviors/fields-and-forms/fieldRoot';
import { findControl } from '../../behaviors/fields-and-forms/formControl';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { type Ids, slotId } from '../../kernel/ids';
import { mounted } from '../../kernel/mounted';
import { viewOf } from '../../kernel/narrow';
import type { Attrs, Store } from '../../kernel/types';
import { bindValidity, type FieldValidity, type ValidityKey } from './fieldValidity';

// A field ties a control to its label, description and error, with Ark's DOM (ids, attributes,
// mounted-only references). The browser's validation is in the state only (`validity`): it writes
// no attribute and takes no focus, and UI SDK's announcements are not ported, since the oracle (DS
// Field on Ark) has none of them.
//
// From UI SDK c0159a7b, additive (DS Field ignores them): the Error part's `match` (opt in: without
// it an error is always rendered, the DS contract; UI SDK shows one only while invalid), the
// validity `flags` it reads, `focused` / `data-focused`, `valid` / `data-valid`, a `name` for a found
// control without one, a Description with a `value` taking its own id (unkeyed ones share one, as
// Ark's, R288), and `controlRequired` read from the controls. Ours: `readOnly` and `required` stay
// options (Ark), and the root carries no `data-required`; UI SDK reads `required` from the control
// only and has no `readOnly`.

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
  /**
   * The name a found control submits under when it has none of its own (UI SDK). Removed again when
   * the field lets the control go.
   */
  name?: string;
  /** Ids to use for the parts instead of generated ones. */
  ids?: Ids<'root' | 'label' | 'description' | 'error' | 'control'>;
}

/** @experimental */
export interface FieldState {
  disabled: boolean;
  invalid: boolean;
  /** The app passes `invalid`, even as `false` (UI SDK `external`): the browser's validation then decides no look. */
  external: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  /** Focus is inside the field (`data-focused` on the parts). */
  focused: boolean;
  /** A control inside says it's required (`required` or `aria-required="true"`), whoever set it. */
  controlRequired: boolean;
  /** Mounted parts (bind), so references never dangle. */
  labelled: boolean;
  described: boolean;
  errored: boolean;
  /** The keys (`value`) of the mounted descriptions that take their own id, in mount order. */
  descriptions: string[];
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
  id: (slot: string, key?: string) => string;
  /** Registers a control part (a ref callback): the root then writes nothing to the DOM. */
  adopt: (el: HTMLElement) => () => void;
  /** Whether a control part is registered. */
  hasPart(): boolean;
}

const present = (flag: boolean) => (flag ? '' : undefined);
/**
 * Whether the browser's validation passed once a submit revealed it, and the app doesn't pass
 * `invalid`, even as `false` (UI SDK `valid`).
 * @stable
 */
export const fieldValid = (state: FieldState): boolean =>
  !!state.validity?.valid && !state.external;
// UI SDK `dataAttrs`, without `data-invalid` / `data-disabled` (each part keeps Ark's set).
const looks = (state: FieldState) => ({
  'data-focused': present(state.focused),
  'data-valid': present(fieldValid(state)),
});
/** The ids a control's `aria-describedby` names: the shared description, then the keyed ones. */
const descriptionIds = (state: FieldState, id: (slot: string, key?: string) => string) => [
  ...(state.described ? [id('description')] : []),
  ...state.descriptions.map(key => id('description', key)),
];
/**
 * Ark `getControlProps`: what a control part renders (R55), its own props over it.
 * @stable
 */
export function fieldControlAttrs(
  state: FieldState,
  id: (slot: string, key?: string) => string,
): Attrs {
  return {
    id: id('control'),
    'aria-describedby': descriptionIds(state, id).join(' ') || undefined,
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

// Bound field roots (`fieldRoot.ts`), so a control inside a nested field is that field's, and
// none inside an element closed to fields, like a combobox's popup (UI SDK 0129097e).
const ownControl = (root: HTMLElement) => (el: HTMLElement) => {
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    if (node !== el && fieldRoots.has(node)) return node === root;
    if (closedToFields(node, el)) return false;
  }
  return false;
};
// UI SDK e84e44f9 `validatesFor`: a radio's validity is its whole group's, so it belongs to the
// field around the group, even when a field around that one radio describes it (labels stay with
// `ownControl`).
const validatesFor = (root: HTMLElement) => {
  const owns = ownControl(root);
  return (el: HTMLElement) => {
    const group =
      'type' in el && el.type === 'radio'
        ? el.parentElement?.closest<HTMLElement>('[role="radiogroup"]')
        : null;
    return group && fieldOf(group) ? owns(group) : owns(el);
  };
};
// Elements a `<label for>` names; others get `aria-labelledby` from a found-control field.
const LABELABLE = 'input,select,textarea,button,meter,output,progress';
// A plain button that expands a popup: its label focuses it without clicking it (UI SDK 6eb12cca,
// a combobox's trigger).
const FOCUSED_BY_LABEL = 'button[aria-expanded]:not([role])';
// Interactive content in a label takes its own click: the label activates nothing (HTML).
const INTERACTIVE = 'a[href],button,input,select,textarea,details,[tabindex],[contenteditable]';
const tokens = (value: string | null) => (value ?? '').split(/\s+/).filter(Boolean);

/** `fieldControlAttrs` as DOM attributes for a found control, without `id` and describedby. */
function foundAttrs(
  state: FieldState,
  id: (slot: string, key?: string) => string,
  el: HTMLElement,
) {
  const { id: _id, 'aria-describedby': _described, ...attrs } = fieldControlAttrs(state, id);
  const dom = new Map<string, string>();
  for (const [name, value] of Object.entries(attrs)) {
    // A record (a style) is no attribute value; the control's attrs hold none.
    if (value === undefined || value === false || typeof value === 'object') continue;
    dom.set(name === 'readOnly' ? 'readonly' : name, value === true ? '' : String(value));
  }
  // The control's own `aria-label` names it when it isn't blank, so the field's label stays off it
  // (UI SDK 57c49f91; ours: any `aria-label` counts, since a found control's attributes aren't
  // written through a channel that tells the author's apart).
  const named = !!el.getAttribute('aria-label')?.trim();
  // A plain button, like a combobox's trigger, is named by the label and its own text (UI SDK
  // `namedByContent`, 6eb12cca): some name computations stop at a `<label for>`.
  const byContent = el instanceof HTMLButtonElement && !el.hasAttribute('role');
  if (state.labelled && !named && (byContent || !el.matches(LABELABLE))) {
    dom.set('aria-labelledby', byContent ? `${id('label')} ${el.id}` : id('label'));
  }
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
  // The name the field gave the control (UI SDK `gave`): it follows the field's own, and goes when
  // the field lets the control go. A name the control chose itself stays.
  let gaveName: string | undefined;
  const writeName = (el: HTMLElement) => {
    if (!el.matches('input,select,textarea')) return;
    const own = el.getAttribute('name');
    if (own !== null && own !== gaveName) return;
    const { name } = store.get();
    if (name && own !== name) el.setAttribute('name', name);
    else if (!name && own !== null) el.removeAttribute('name');
    gaveName = name || undefined;
  };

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
    else if (el.getAttribute('aria-describedby') !== describedBy) {
      el.setAttribute('aria-describedby', describedBy);
    }
    added = refs;
  };
  const sync = () => {
    if (!current || !root.contains(current) || api.hasPart()) return;
    const state = store.get();
    write(foundAttrs(state, api.id, current), descriptionIds(state, api.id));
    writeName(current);
  };
  const release = () => {
    write(new Map(), []);
    if (current && gaveName !== undefined && current.getAttribute('name') === gaveName) {
      current.removeAttribute('name');
    }
    gaveName = undefined;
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
    // `name` too: React writes a rendered input's own (none) again after each change event.
    // `aria-label` too: the control's own name keeps the field's label off it (UI SDK 57c49f91).
    observed.observe(next, { attributeFilter: ['aria-describedby', 'aria-label', 'id', 'name'] });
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
  // A control can take its role or slot after it arrives, like a select trigger's
  // button that its custom element binds a moment later.
  tree.observe(root, { childList: true, subtree: true, attributeFilter: ['role', 'data-slot'] });
  // An options-only change (`ids`) changes no state: the root's `update` calls this after it, and
  // an element inside that closes to the field or opens again (`closeToFields`), so find again.
  const refresh = () => {
    find();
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
 * The props the field's Error part takes.
 * @stable
 */
export interface FieldErrorProps {
  /**
   * When this error renders (UI SDK). `true` always, `false` never; a validity flag, like
   * `"valueMissing"`, only while the browser's validation, revealed by a submit, reports that
   * problem, the field is enabled and the app doesn't pass `invalid`; `"any"` the same for any
   * problem (Base UI's Error without `match`). Without it, always (the DS contract).
   */
  match?: boolean | ValidityKey | 'any';
}

const errorShown = (state: FieldState, match: FieldErrorProps['match']) =>
  typeof match === 'string'
    ? !state.disabled &&
      !state.external &&
      (match === 'any' ? state.validity?.valid === false : !!state.validity?.flags[match])
    : match !== false;

// UI SDK `field.ts`: focus inside the field, now (a control focused before the bind, like
// `autoFocus`) and as it moves.
function bindFocused(root: HTMLElement, store: Store<FieldState>) {
  const set = (focused: boolean) => store.get().focused !== focused && store.set({ focused });
  const onIn = () => set(true);
  const onOut = (event: FocusEvent) => {
    if (!(event.relatedTarget instanceof Node && root.contains(event.relatedTarget))) set(false);
  };
  root.addEventListener('focusin', onIn);
  root.addEventListener('focusout', onOut);
  set(root.contains(root.ownerDocument.activeElement));
  return () => {
    root.removeEventListener('focusin', onIn);
    root.removeEventListener('focusout', onOut);
  };
}

// UI SDK `isRequired` over the field's controls: whether one says it's required, read again as
// controls come, go or change it.
function bindRequired(
  root: HTMLElement,
  owns: (el: HTMLElement) => boolean,
  store: Store<FieldState>,
) {
  const read = () => {
    const controlRequired = [
      ...root.querySelectorAll<HTMLElement>('[required],[aria-required="true"]'),
    ].some(el => !('type' in el && el.type === 'hidden') && owns(el));
    if (store.get().controlRequired !== controlRequired) store.set({ controlRequired });
  };
  read();
  const observer = new MutationObserver(read);
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: ['required', 'aria-required'],
  });
  return () => observer.disconnect();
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
    external: false,
    readOnly: false,
    required: false,
    name: undefined,
    focused: false,
    controlRequired: false,
    labelled: false,
    described: false,
    errored: false,
    descriptions: [],
    controlId: null,
    validity: null,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    invalid: options.invalid ?? false,
    external: options.invalid !== undefined,
    readOnly: options.readOnly ?? false,
    required: options.required ?? false,
    name: options.name,
  }),
  api: (ctx): FieldApi => {
    let parts = 0;
    const api: FieldApi = {
      id: (slot, key) => slotId(ctx.id, ctx.options(), slot, key),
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
        ...looks(state),
      }),
      bind: (el, ctx) => {
        // Registered first: finding the control now checks it is this field's own.
        // A no-op until the control is found.
        let resync = (): void => undefined;
        const release = holdRoot(el, () => resync());
        const { refresh, unbind } = bindFoundControl(el, ctx.api, ctx.store);
        resync = refresh;
        const { store } = ctx;
        const unvalidate = bindValidity(el, validatesFor(el), !!store.get().validity, next => {
          const now = store.get().validity;
          const flags = (validity: FieldValidity | null) =>
            Object.keys(validity?.flags ?? {}).join();
          if (
            now?.valid !== next?.valid ||
            now?.message !== next?.message ||
            flags(now) !== flags(next)
          ) {
            store.set({ validity: next });
          }
        });
        const unfocus = bindFocused(el, store);
        const unrequire = bindRequired(el, ownControl(el), store);
        return () => {
          unrequire();
          unfocus();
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
          (typeof view.props.htmlFor === 'string' ? view.props.htmlFor : undefined) ??
          state.controlId ??
          view.id('control'),
        'data-disabled': present(state.disabled),
        'data-invalid': present(state.invalid),
        'data-readonly': present(state.readOnly),
        'data-required': present(state.required || state.controlRequired),
        ...looks(state),
      }),
      on: {
        // A labelable control takes the browser's own activation: a select's `role="combobox"`
        // button is clicked and opens its list, as UI SDK's. A plain button that expands a popup
        // is only focused, as UI SDK's combobox trigger. Ours: a control `for` cannot name (a
        // `div`, like a lab SelectInput's trigger) gets what a labelable one would, focus then a
        // click; a read-only field's only the focus, a disabled one's nothing.
        click: (event, ctx) => {
          const label = ctx.el;
          const htmlFor = label.getAttribute('for');
          const root = label.getRootNode();
          const view = viewOf(label);
          const control =
            htmlFor && (root instanceof view.Document || root instanceof view.ShadowRoot)
              ? root.getElementById(htmlFor)
              : null;
          const { target } = event;
          if (!control || !(target instanceof Element) || control.contains(target)) return;
          if (control.matches(FOCUSED_BY_LABEL)) {
            event.preventDefault();
            control.focus();
            return;
          }
          if (control.matches(LABELABLE) || event.button !== 0) return;
          const inner = target.closest(INTERACTIVE);
          if (inner && inner !== label && label.contains(inner)) return;
          // A click that ends a drag selecting the label's text activates nothing (Chromium).
          const selection = label.ownerDocument.getSelection();
          if (selection && !selection.isCollapsed && selection.containsNode(label, true)) return;
          const { disabled, readOnly } = ctx.store.get();
          if (disabled || control.matches(':disabled,[aria-disabled="true"]')) return;
          control.focus();
          if (readOnly || control.matches(`[aria-readonly="true"]`)) return;
          control.click();
        },
      },
      bind: (_el, ctx) => mounted(ctx.store, 'labelled'),
    },
    // Several descriptions share one id, as Ark's (R288); one with a `value` takes its own id
    // (UI SDK 81943edd), and the control names each, the shared one first.
    description: {
      props: slotProps<{ value?: string }>({ value: true }),
      attrs: (state, view) => ({
        id: view.id('description', view.key),
        'data-disabled': present(state.disabled),
        ...looks(state),
      }),
      bind: (_el, ctx) => {
        const { key, store } = ctx;
        if (key === undefined) return mounted(store, 'described');
        store.set({ descriptions: [...store.get().descriptions, key] });
        return () => {
          const list = store.get().descriptions;
          const at = list.indexOf(key);
          if (at !== -1) store.set({ descriptions: list.filter((_, index) => index !== at) });
        };
      },
    },
    // No aria-live: the DS error part drops Ark's and renders `role=alert`.
    error: {
      props: slotProps<FieldErrorProps>({ match: true }),
      // UI SDK `errorShown`, opt in: without `match` the error is always rendered (the DS
      // contract), referenced only while the field is invalid.
      present: (state, view) => errorShown(state, view.props.match),
      attrs: (state, view) => ({ id: view.id('error'), ...looks(state) }),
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
