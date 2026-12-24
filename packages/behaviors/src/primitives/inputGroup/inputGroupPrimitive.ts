// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `components/input/input.ts`: `inputGroup` (`input` and `textarea` are in
// `primitives/input`). Ours: the group's Escape-clear is `clearOnEscape`, which a group inside a
// popup turns off so one Escape closes the popup, and the group calls `trackInput` for its own
// presses.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { focusFromSurroundings, textFields } from '../../behaviors/fields-and-forms/textField';
import { watchValue } from '../../behaviors/fields-and-forms/value';
import { definePrimitive } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { trackInput } from '../../kernel/modality';
import type { PrimitiveContext } from '../../kernel/types';
import { type TextControl, writeValue } from '../../kernel/writeValue';

const present = (flag: boolean) => (flag ? '' : undefined);

/**
 * What state readers of an input group and its clear button receive.
 * @stable
 */
export interface InputGroupState {
  /** Whether the field in the group holds any text. */
  filled: boolean;
  /** Whether the field in the group is disabled, by itself or by a `<fieldset>`. */
  disabled: boolean;
  /** Whether the field in the group is read-only. */
  readOnly: boolean;
}

/**
 * The options `inputGroup` takes. A component takes them as props on its group.
 * @stable
 */
export interface InputGroupOptions {
  /**
   * Escape empties a filled field that has a Clear part, like a native search field. It goes
   * before an open layer around it (a dialog, a popup), which hears the key after its content
   * (UI SDK f29cbc41): the next Escape closes that. Turn it off where Escape must close at once,
   * like a select's search.
   * Defaults to `true`.
   */
  clearOnEscape?: boolean;
}

const fieldSelector = 'input:not([type="hidden"]), textarea';

function groupAttrs(state: InputGroupState) {
  return {
    'data-filled': present(state.filled),
    'data-disabled': present(state.disabled),
    'data-readonly': present(state.readOnly),
  };
}

function inputGroupApi(ctx: PrimitiveContext<InputGroupOptions, InputGroupState>) {
  const { store, options } = ctx;
  // A clear press is input the field's change reports (upstream `inputSource`).
  trackInput();
  const group = () => {
    for (const part of ctx.parts()) if (part.slot === 'group') return part.el;
    return;
  };
  const hasClear = () => {
    for (const part of ctx.parts()) if (part.slot === 'clear') return true;
    return false;
  };
  const control = () => group()?.querySelector<TextControl>(fieldSelector) ?? undefined;
  // Empties the field the way typing would, then returns focus to it.
  function clear(event?: Event) {
    const el = control();
    if (!el || store.get().disabled || store.get().readOnly) return;
    const field = textFields.get(el);
    if (field) field.internal.clearPress(event);
    else writeValue(el, '', { asUser: true });
    el.focus();
  }
  return {
    /** The field in the group. */
    control,
    /** Empties the field and focuses it, unless it's disabled or read-only. */
    clear,
    internal: {
      // Sets the state the group shows, like the docs' attribute tables do without a field.
      update: (state: InputGroupState) => store.set(state),
      escapeKey(event: KeyboardEvent) {
        const { filled, disabled, readOnly } = store.get();
        if (
          options().clearOnEscape === false ||
          event.key !== 'Escape' ||
          event.defaultPrevented ||
          isComposing(event) ||
          event.target !== control() ||
          !hasClear() ||
          !filled ||
          disabled ||
          readOnly
        ) {
          return;
        }
        event.preventDefault();
        clear(event);
      },
    },
  };
}

/**
 * A group around a text field (`group`), with icons, text and buttons beside it, and an optional
 * Clear button (`clear`). Presses on the group's own text and icons focus the field, like a label;
 * the group marks the field's `data-filled`, `data-disabled` (a `<fieldset>` too) and
 * `data-readonly`, following a field rendered late or swapped. The Clear part shows while the
 * field has text it can clear, empties it with the reason `clear-press` and focuses it; Escape in
 * the field does the same (`clearOnEscape`).
 * Differs from UI SDK: `clearOnEscape`; the group writes no role (a twin passes `role="group"`).
 * Keep a Clear part's space with the adapter's `keepMounted="inert"`.
 * @stable
 */
export const inputGroup = definePrimitive({
  // Its parts are `input-group` and `input-clear`.
  name: 'input',
  options: { clearOnEscape: 'boolean' },
  state: (_options: InputGroupOptions): InputGroupState => ({
    filled: false,
    disabled: false,
    readOnly: false,
  }),
  controlled: [],
  api: inputGroupApi,
  // The field inside is the component an agent reads and clears.
  agent: { shown: () => false },
  slots: {
    group: {
      state: state => state,
      attrs: groupAttrs,
      // Presses on the group's own text and icons focus the field, like a label would.
      press: ({ api, el }, event) => focusFromSurroundings(event, el, api.control()),
      on: { keydown: (event, { api }) => api.internal.escapeKey(event) },
      bind: (el, { store, api }) => {
        let field: TextControl | undefined;
        let fieldsetDisabled = false;
        let cleanups: (() => void)[] = [];
        let active = true;
        const update = () => {
          if (!field || !active) return;
          store.set({
            filled: field.value !== '',
            disabled: field.disabled || fieldsetDisabled,
            readOnly: field.readOnly,
          });
        };
        // Frameworks may render the field after the group binds, or swap it.
        const find = () => {
          // The find a microtask runs may come after an unbind.
          if (!active) return;
          const next = api.control();
          if (next === field) return;
          for (const cleanup of cleanups) cleanup();
          cleanups = [];
          field = next;
          if (!field) return;
          const observer = new MutationObserver(update);
          observer.observe(field, { attributeFilter: ['disabled', 'readonly'] });
          el.addEventListener('input', update);
          cleanups = [
            // UI SDK 09196a73: typing reaches the group as the event bubbles, after the field
            // took it in, or in a task if the app stopped it. Sooner, a framework renders in
            // between and writes the field's old value back.
            watchValue(field, source => {
              if (source === 'input') setTimeout(update);
              else update();
            }),
            () => el.removeEventListener('input', update),
            watchFieldsets(field, disabled => {
              fieldsetDisabled = disabled;
              update();
            }),
            () => observer.disconnect(),
          ];
          update();
        };
        find();
        queueMicrotask(find);
        const children = new MutationObserver(find);
        children.observe(el, { childList: true, subtree: true });
        return () => {
          active = false;
          children.disconnect();
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
    // Shown while the field has text it can clear.
    clear: {
      present: state => state.filled && !state.disabled && !state.readOnly,
      state: state => state,
      typeOnButtonHost: true,
      attrs: state => ({ type: 'button', ...groupAttrs(state) }),
      press: ({ api }, event) => api.clear(event),
    },
  },
});
