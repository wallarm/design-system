// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { afterReset, watchFieldsets } from '../../behaviors/fields-and-forms/form';
import {
  focusFromSurroundings,
  initialText,
  syncText,
  type TextFieldOptions,
  type TextState,
  textFieldApi,
} from '../../behaviors/fields-and-forms/textField';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeOptions, InputValueChangeReason } from '../../kernel/reasons';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';

/**
 * Why a password input's password wants to be shown or hidden.
 * @stable
 */
export type PasswordInputVisibleChangeReason =
  | 'toggle-press'
  | 'form-submit'
  | 'reset'
  | 'page-hide'
  | 'imperative';

/**
 * What a controller of a password input can do.
 * @stable
 */
export interface PasswordInputControllerApi {
  /** The current value. */
  getValue(): string;
  /** Sets the value as if the user typed it, so `input` fires. False when canceled. */
  setValue(value: string, options?: ChangeOptions<InputValueChangeReason>): boolean;
  /** Empties the field, as if the user deleted the text. False when canceled. */
  clear(options?: ChangeOptions<InputValueChangeReason>): boolean;
  /** Whether the password is shown. */
  isVisible(): boolean;
  /** Shows or hides the password. False when canceled. */
  setVisible(visible: boolean, options?: ChangeOptions<PasswordInputVisibleChangeReason>): boolean;
  /** Shows the password if it's hidden, and hides it if it's shown. False when canceled. */
  toggleVisible(options?: ChangeOptions<PasswordInputVisibleChangeReason>): boolean;
  /** Moves focus to the field. */
  focus(): void;
}

/**
 * A controller from `createPasswordInputController()`. Pass it as the `controller` option.
 * @stable
 */
export type PasswordInputController = PasswordInputControllerApi & ControllerSubscription;

/**
 * Reads, writes, shows and hides a password input from anywhere. Pass it as the `controller` option.
 * @stable
 */
export const createPasswordInputController = (): PasswordInputController =>
  createController<PasswordInputControllerApi>();

/**
 * The options `passwordInput` takes. A component takes them as props on its root.
 * @stable
 */
export interface PasswordInputOptions extends TextFieldOptions {
  /** Whether the password is shown. Pass it to control it. */
  visible?: boolean;
  /** Whether the password is shown at first, when uncontrolled. Defaults to `false`. */
  defaultVisible?: boolean;
  /**
   * Runs when the password wants to be shown or hidden: the toggle (`"toggle-press"`), submitting
   * or resetting its form (`"form-submit"`, `"reset"`), the page being hidden (`"page-hide"`) or a
   * controller (`"imperative"`). `details.cancel()` keeps it as it was; the field is a password
   * field while the browser reads a submitted form either way.
   */
  onVisibleChange?: (
    visible: boolean,
    details: ChangeDetails<PasswordInputVisibleChangeReason>,
  ) => void;
  /**
   * What the browser and password managers fill in: `"current-password"` for signing in,
   * `"new-password"` for signing up or changing it. Defaults to `"current-password"`.
   */
  autoComplete?: string;
  /** The name the password submits under. */
  name?: string;
  /** The id of the form the field belongs to, when it isn't inside it. */
  form?: string;
  /** Whether a password is required to submit the form. */
  required?: boolean;
  /** Disables the field and the toggle. Inside a disabled `<fieldset>`, they follow it. */
  disabled?: boolean;
  /** Makes the field read-only. The toggle still shows and hides it. */
  readOnly?: boolean;
  /**
   * Ours: whether the toggle says its state with `aria-pressed`, the default, for a toggle with a
   * static label like "Show password" (APG). `false` leaves it off, for a toggle whose label
   * changes with the state ("Show password" / "Hide password"), which would otherwise say it twice.
   */
  pressedState?: boolean;
  /** The id the field already has, like a Field's control id. Defaults to a generated one. */
  controlId?: string;
  /** Reads, writes, shows and hides it from anywhere. Create one with `createPasswordInputController()`. */
  controller?: PasswordInputController;
}

/**
 * What state readers of every Password Input part receive.
 * @stable
 */
export interface PasswordInputState {
  /** Whether the password is shown. */
  visible: boolean;
  /** Whether Caps Lock is on while the field has focus. */
  capsLock: boolean;
  /** Whether the field holds any text. */
  filled: boolean;
  /** Whether the field is disabled, by itself or a `<fieldset>`. */
  disabled: boolean;
  /** Whether the field is read-only. */
  readOnly: boolean;
  /** Whether a form won't submit while the field is empty. */
  required: boolean;
}

/**
 * What a password input stores: its public state plus the options and the outside conditions it
 * follows. A `usePasswordInputState` selector receives it.
 * @experimental
 */
export interface PasswordInputStore extends TextState {
  visible: boolean;
  capsLock: boolean;
  disabled: boolean;
  // Disabled from outside the options: a `<fieldset>`, or a Field that writes the field's attribute.
  formDisabled: boolean;
  controlDisabled: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
  autoComplete: string;
  pressedState: boolean;
  controlId: string | null;
}

const settings = (options: PasswordInputOptions) => ({
  disabled: !!options.disabled,
  readOnly: !!options.readOnly,
  required: !!options.required,
  name: options.name,
  form: options.form,
  autoComplete: options.autoComplete ?? 'current-password',
  pressedState: options.pressedState ?? true,
});

const isDisabled = (state: PasswordInputStore) =>
  state.disabled || state.formDisabled || state.controlDisabled;

/** The state readers of the parts receive, from what the store holds. */
export function publicState(state: PasswordInputStore): PasswordInputState {
  return {
    visible: state.visible,
    capsLock: state.capsLock,
    filled: state.filled,
    disabled: isDisabled(state),
    readOnly: state.readOnly,
    required: state.required,
  };
}

const present = (flag: boolean) => (flag ? '' : undefined);

function dataAttrs(state: PasswordInputStore) {
  return {
    'data-visible': present(state.visible),
    'data-capslock': present(state.capsLock),
    'data-filled': present(state.filled),
    'data-disabled': present(isDisabled(state)),
    'data-readonly': present(state.readOnly),
    'data-required': present(state.required),
  };
}

const typeOf = (visible: boolean) => (visible ? 'text' : 'password');

// Switches the field between text and password, keeping the caret and the selection of a focused
// field. Chromium and WebKit move the caret to the start after a mouse press that switched it, so
// they go back once more a frame later, unless the user has typed since.
function showText(el: HTMLInputElement, visible: boolean) {
  const type = typeOf(visible);
  const focused = el.ownerDocument.activeElement === el;
  const { selectionStart: start, selectionEnd: end, selectionDirection: direction, value } = el;
  if (el.type !== type) el.type = type;
  if (!focused || start === null || end === null) return;
  const restore = () => {
    if (el.ownerDocument.activeElement === el && el.value === value && el.type === type) {
      el.setSelectionRange(start, end, direction ?? undefined);
    }
  };
  restore();
  requestAnimationFrame(restore);
}

// Reports the field's own `disabled` attribute, now and as it changes. Returns a cleanup.
function watchDisabled(el: HTMLInputElement, onChange: (disabled: boolean) => void) {
  onChange(el.disabled);
  const observer = new MutationObserver(() => onChange(el.disabled));
  observer.observe(el, { attributeFilter: ['disabled'] });
  return () => observer.disconnect();
}

function passwordInputApi(ctx: PrimitiveContext<PasswordInputOptions, PasswordInputStore>) {
  const { store } = ctx;
  const change = createChange(ctx);
  const text = textFieldApi(ctx, change, 'control');
  const control = () => {
    const el = text.internal.control();
    return el instanceof viewOf(el).HTMLInputElement ? el : undefined;
  };
  // Where the caret was when the field last lost focus, for a toggle press that brings focus back.
  let selection: [number, number, 'forward' | 'backward' | 'none'] | undefined;

  const setVisible = (
    visible: boolean,
    { reason = 'imperative', event }: ChangeOptions<PasswordInputVisibleChangeReason> = {},
  ) => change('visible', visible, { reason, event });

  // Hides the password before the browser reads the form or keeps the page. The field changes at
  // once, before any framework renders, and follows the state again a task later, in case the
  // change was canceled or is controlled.
  function hide(reason: PasswordInputVisibleChangeReason, event?: Event) {
    const el = control();
    if (!store.get().visible || !el) return;
    showText(el, false);
    setVisible(false, { reason, event });
    setTimeout(() => {
      if (el.type !== typeOf(store.get().visible)) showText(el, store.get().visible);
    });
  }

  return {
    ...text,
    /** Whether the password is shown. */
    isVisible: () => store.get().visible,
    /** Shows or hides the password. False when canceled. */
    setVisible,
    /** Shows the password if it's hidden, and hides it if it's shown. False when canceled. */
    toggleVisible: (options: ChangeOptions<PasswordInputVisibleChangeReason> = {}) =>
      setVisible(!store.get().visible, options),
    internal: {
      ...text.internal,
      control,
      // A press from a pointer brings focus back to the field, with its caret, so typing goes on.
      // Keys and screen readers keep focus on the toggle, which says whether it's pressed.
      togglePress(event: Event | undefined) {
        if (isDisabled(store.get())) return;
        setVisible(!store.get().visible, { reason: 'toggle-press', event });
        const el = control();
        // A press without an event, like one a test sends, has no pointer behind it.
        const pointer = !!event && event instanceof MouseEvent && event.detail > 0;
        if (!pointer || !el || el.ownerDocument.activeElement === el) return;
        el.focus({ preventScroll: true });
        if (selection) el.setSelectionRange(...selection);
      },
      // Mouse events carry modifier state too, so a click into the field shows the warning first.
      capsLock(event: KeyboardEvent | MouseEvent) {
        store.set({ capsLock: !!event.getModifierState?.('CapsLock') });
      },
      // A field removed or hidden while it has focus blurs after its part let go of it, so this
      // takes the event's target.
      blurred(el: HTMLInputElement | null) {
        store.set({ capsLock: false });
        if (el && el.selectionStart !== null && el.selectionEnd !== null) {
          selection = [el.selectionStart, el.selectionEnd, el.selectionDirection ?? 'none'];
        }
      },
      bindControl(el: HTMLInputElement) {
        let shown = store.get().visible;
        if (el.type !== typeOf(shown)) showText(el, shown);
        const doc = el.ownerDocument;
        const view = doc.defaultView;
        // Browsers keep a text field's value in session history and the back-forward cache, but
        // never a password's.
        const onPageHide = (event: Event) => hide('page-hide', event);
        // Captured, so the field is a password field before the page's own submit handlers run,
        // and before the browser decides whether to offer to save it.
        const onSubmit = (event: Event) => {
          if (event.target === el.form) hide('form-submit', event);
        };
        const onReset = (event: Event) => {
          if (event.target === el.form) afterReset(event, () => hide('reset', event));
        };
        view?.addEventListener('pagehide', onPageHide);
        doc.addEventListener('submit', onSubmit, true);
        doc.addEventListener('reset', onReset, true);
        const cleanups = [
          text.internal.bind(el),
          // Only a change of visibility, not every keystroke, which also reaches subscribers.
          store.subscribe(() => {
            if (store.get().visible === shown) return;
            shown = store.get().visible;
            showText(el, shown);
          }),
          watchFieldsets(el, formDisabled => store.set({ formDisabled })),
          watchDisabled(el, controlDisabled => store.set({ controlDisabled })),
        ];
        return () => {
          view?.removeEventListener('pagehide', onPageHide);
          doc.removeEventListener('submit', onSubmit, true);
          doc.removeEventListener('reset', onReset, true);
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
  };
}

/**
 * A password field with a reveal toggle: `root` (a group whose own text and icons focus the field),
 * `control` (the native `<input>`, `type="password"` or `"text"`) and `toggle` (a `<button>` that
 * shows or hides it, with a static label and `aria-pressed`, APG). A pointer press keeps focus and
 * the caret in the field. The password hides again when its form submits or resets and when the
 * page is hidden, with cancelable reasons. The control asks for `current-password` and turns off
 * spellcheck, autocorrect and autocapitalize; `data-capslock` says Caps Lock is on while it has
 * focus. Its value is a text field's, and an agent never reads it (`secret`).
 * Differs from UI SDK: `pressedState: false` drops `aria-pressed` for a toggle whose label changes
 * with the state (the DS twin's); the control's id comes from `controlId`, not a control prop (a
 * consumer `id` wins anyway); no `platform/button` (the adapter
 * gives a non-button toggle host `aria-disabled` and keyboard presses); a consumer may keep the
 * toggle out of the tab order with `tabIndex={-1}`, which the slot doesn't write.
 * @stable
 */
export const passwordInput = definePrimitive({
  name: 'password-input',
  formField: true,
  options: {
    value: 'string',
    visible: 'boolean',
    autoComplete: 'string',
    name: 'string',
    form: 'string',
    required: 'boolean',
    disabled: 'boolean',
    readOnly: 'boolean',
    pressedState: 'boolean',
    controlId: 'string',
  },
  state: (options: PasswordInputOptions): PasswordInputStore => ({
    ...initialText(options),
    visible: options.visible ?? options.defaultVisible ?? false,
    capsLock: false,
    formDisabled: false,
    controlDisabled: false,
    controlId: options.controlId ?? null,
    ...settings(options),
  }),
  controlled: ['value', 'visible'],
  sync: options => ({
    ...syncText(options),
    ...(options.visible === undefined ? {} : { visible: options.visible }),
    controlId: options.controlId ?? null,
    ...settings(options),
  }),
  api: passwordInputApi,
  agent: {
    actions: {
      setValue: (api, value: string) => api.setValue(value),
      clear: api => api.clear(),
      setVisible: (api, visible: boolean) => api.setVisible(visible),
      toggleVisible: api => api.toggleVisible(),
    },
    secret: true,
  },
  slots: {
    root: {
      state: publicState,
      attrs: dataAttrs,
      // Presses on the root's own text and icons focus the field, like a label would.
      press: ({ api, el }, event) => focusFromSurroundings(event, el, api.internal.control()),
    },
    control: {
      focus: 'native',
      state: publicState,
      attrs: (state, { id }) => ({
        type: typeOf(state.visible),
        id: state.controlId ?? id('control'),
        name: state.name,
        form: state.form,
        autoComplete: state.autoComplete,
        // A shown password is plain text: never send it to a spellchecking service, and never let
        // the keyboard correct or capitalize it.
        autoCapitalize: 'off',
        autoCorrect: 'off',
        spellCheck: 'false',
        required: state.required || undefined,
        disabled: state.disabled || undefined,
        readOnly: state.readOnly || undefined,
        ...dataAttrs(state),
      }),
      on: {
        keydown: (event, { api }) => api.internal.capsLock(event),
        keyup: (event, { api }) => api.internal.capsLock(event),
        mousedown: (event, { api }) => api.internal.capsLock(event),
        focusout: (event, { api, el }) => {
          const { target } = event;
          api.internal.blurred(target instanceof viewOf(el).HTMLInputElement ? target : null);
        },
      },
      bind: (el, { api }) =>
        el instanceof viewOf(el).HTMLInputElement ? api.internal.bindControl(el) : undefined,
    },
    toggle: {
      focus: 'tab-stop',
      typeOnButtonHost: true,
      state: publicState,
      attrs: (state, { id }) => ({
        // Never "submit": Enter in the field submits the form, it doesn't press the toggle.
        type: 'button',
        disabled: isDisabled(state) || undefined,
        'aria-pressed': state.pressedState ? String(state.visible) : undefined,
        'aria-controls': state.controlId ?? id('control'),
        ...dataAttrs(state),
      }),
      on: {
        // Focus stays in the field, so the caret, the selection and the on-screen keyboard stay.
        mousedown: event => {
          if (event.button === 0) event.preventDefault();
        },
      },
      press: ({ api }, event) => api.internal.togglePress(event),
    },
  },
});
