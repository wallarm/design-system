// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `components/input/input.ts`: `input`, `textarea` and `inputGroup`. Ours: the root
// slots write `disabled`, `readOnly` and `required` themselves (the adapter keeps declared slot
// props off the DOM); the group's Escape-clear is `clearOnEscape`, which a group inside a popup
// turns off so one Escape closes the popup; `input-source`'s input tracking is `createChange`'s,
// and the group calls `trackInput` for its own presses.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import {
  focusFromSurroundings,
  initialText,
  syncText,
  type TextFieldOptions,
  type TextState,
  textFieldApi,
  textFields,
} from '../../behaviors/fields-and-forms/textField';
import { watchValue } from '../../behaviors/fields-and-forms/value';
import { isApple } from '../../behaviors/focus-and-keys/shortcut';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { trackInput } from '../../kernel/modality';
import type { ChangeOptions, InputValueChangeReason } from '../../kernel/reasons';
import type { PrimitiveContext } from '../../kernel/types';
import { type TextControl, writeValue } from '../../kernel/writeValue';

/**
 * What a controller of a text field can do.
 * @stable
 */
export interface InputControllerApi {
  /** The current value. */
  getValue(): string;
  /** Sets the value as if the user typed it, so `input` fires. False when canceled. */
  setValue(value: string, options?: ChangeOptions<InputValueChangeReason>): boolean;
  /** Empties the field, as if the user deleted the text, so `input` fires. False when canceled. */
  clear(options?: ChangeOptions<InputValueChangeReason>): boolean;
  /** Moves focus to the field. */
  focus(): void;
}

/**
 * A controller from `createInputController()`. Pass it as the `controller` option of an input or
 * a textarea.
 * @stable
 */
export type InputController = InputControllerApi & ControllerSubscription;

/**
 * Reads and writes a text field from anywhere. Pass it as the `controller` option.
 * @stable
 */
export const createInputController = (): InputController => createController<InputControllerApi>();

/**
 * The options `input` takes. A component takes them as props on its root.
 * @stable
 */
export interface InputOptions extends TextFieldOptions {
  /** Reads and writes the field from anywhere. Create one with `createInputController()`. */
  controller?: InputController;
}

/**
 * What `onSubmit` of `textarea` receives besides the value.
 * @stable
 */
export interface TextareaSubmitDetails {
  /** The key press that submitted. */
  event?: Event;
}

/**
 * The options `textarea` takes. A component takes them as props on its root.
 * @stable
 */
export interface TextareaOptions extends InputOptions {
  /**
   * Grows and shrinks with the text. Bound it with CSS `min-height` and `max-height`; past the
   * maximum, it scrolls. Defaults to `false`.
   */
  autoResize?: boolean;
  /**
   * Runs on the submit shortcut, unless an input method is composing. Without it, the shortcut
   * submits the form the textarea is in. With neither, the key is left alone, so Enter adds a line.
   */
  onSubmit?: (value: string, details: TextareaSubmitDetails) => void;
  /**
   * Which keys submit: `"enter"`, with Shift+Enter for a new line, or `"mod+enter"`, with Enter
   * for a new line. Without it, Enter always starts a new line.
   */
  submitShortcut?: 'enter' | 'mod+enter';
}

/**
 * The props the `root` slot of `input` and `textarea` takes: the native states its attributes follow.
 * @stable
 */
export interface InputProps {
  /** Disables the field. */
  disabled?: boolean | undefined;
  /** Makes the field read-only. */
  readOnly?: boolean | undefined;
  /** Makes the field required. */
  required?: boolean | undefined;
}

/**
 * What state readers of an input or a textarea receive.
 * @stable
 */
export interface InputState {
  /** Whether the field holds any text. */
  filled: boolean;
  /** Whether the field is disabled. */
  disabled: boolean;
  /** Whether the field is read-only. */
  readOnly: boolean;
  /** Whether the field is required. */
  required: boolean;
}

const present = (flag: boolean | undefined) => (flag ? '' : undefined);

function textState(state: TextState, props: InputProps): InputState {
  return {
    filled: state.filled,
    disabled: !!props.disabled,
    readOnly: !!props.readOnly,
    required: !!props.required,
  };
}

function textAttrs(state: TextState, props: InputProps) {
  return {
    // Ours: the native attributes too, since the adapter keeps declared slot props off the DOM.
    disabled: props.disabled || undefined,
    readOnly: props.readOnly || undefined,
    required: props.required || undefined,
    'data-filled': present(state.filled),
    'data-disabled': present(props.disabled),
    'data-readonly': present(props.readOnly),
    'data-required': present(props.required),
  };
}

const rootProps = slotProps<InputProps>({
  disabled: 'boolean',
  readOnly: 'boolean',
  required: 'boolean',
});

// `defaultValue`, `onValueChange` and `controller` stay off the DOM without a schema entry.
const textOptions = { value: 'string' } as const;

/**
 * A native text `<input>` (`root`) whose value reports changes with a reason (`input-change`,
 * `clear-press`, `reset`, `imperative`) and can be canceled: a canceled keystroke puts the text
 * back with the caret where it was. A form reset returns it to `defaultValue`, a controlled one
 * with no default keeps its value, and writes from code are followed. `data-filled` says it holds
 * text; `data-disabled`, `data-readonly` and `data-required` follow its native states. An agent
 * reads it and calls `setValue` and `clear`.
 * Differs from UI SDK: `setValue` in the focused field is one undoable native edit (R265); the root
 * writes the native states it takes as slot props.
 * @stable
 */
export const input = definePrimitive({
  name: 'input',
  options: textOptions,
  state: (options: InputOptions): TextState => initialText(options),
  sync: (options: InputOptions) => syncText(options),
  api: ctx => textFieldApi(ctx, createChange(ctx), 'root'),
  agent: {
    actions: {
      setValue: (api, value: string) => api.setValue(value),
      clear: api => api.clear(),
    },
  },
  slots: {
    root: {
      props: rootProps,
      focus: 'native',
      state: (state, { props }) => textState(state, props),
      attrs: (state, { props }) => textAttrs(state, props),
      bind: (el, { api }) => api.internal.bind(el as TextControl),
    },
  },
});

/**
 * Sizes a textarea to its text. Browsers with `field-sizing: content` do it themselves. Elsewhere
 * it measures on every change and when its width changes. CSS `min-height` and `max-height` bound
 * it either way. Returns a cleanup.
 */
function fitContent(el: HTMLTextAreaElement) {
  if (typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content')) {
    el.style.setProperty('field-sizing', 'content');
    return () => el.style.removeProperty('field-sizing');
  }
  let width = -1;
  const fit = () => {
    el.style.height = 'auto';
    const borders = el.offsetHeight - el.clientHeight;
    el.style.height = `${el.scrollHeight + borders}px`;
  };
  fit();
  const unwatch = watchValue(el, fit);
  const observer =
    typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(([entry]) => {
          if (!entry || entry.contentRect.width === width) return;
          width = entry.contentRect.width;
          fit();
        });
  observer?.observe(el);
  return () => {
    unwatch();
    observer?.disconnect();
    el.style.removeProperty('height');
  };
}

interface TextareaStore extends TextState {
  autoResize: boolean;
}

function textareaApi(ctx: PrimitiveContext<TextareaOptions, TextareaStore>) {
  const field = textFieldApi(ctx, createChange(ctx), 'root');
  const { options, store } = ctx;
  function submitKey(event: KeyboardEvent) {
    const shortcut = options().submitShortcut;
    if (!shortcut || event.key !== 'Enter') return;
    const mod = isApple() ? event.metaKey : event.ctrlKey;
    const submits =
      shortcut === 'enter' ? !event.shiftKey && !mod && !event.altKey : mod && !event.shiftKey;
    if (!submits) return;
    const { onSubmit } = options();
    const form = (field.internal.control() as HTMLTextAreaElement | undefined)?.form;
    if (!onSubmit && !form) return;
    event.preventDefault();
    if (onSubmit) onSubmit(store.get().value, { event });
    else form?.requestSubmit();
  }
  return { ...field, internal: { ...field.internal, submitKey } };
}

/**
 * A native `<textarea>` (`root`): the input's value model, plus `autoResize` (it grows with its
 * text, by `field-sizing: content` where supported, bounded by CSS `min-height`/`max-height`) and
 * `submitShortcut` (`"enter"` or `"mod+enter"` runs `onSubmit`, else submits the form; never while
 * an input method composes, which the adapter skips for every slot key handler).
 * Differs from UI SDK: as `input`.
 * @stable
 */
export const textarea = definePrimitive({
  name: 'textarea',
  options: {
    ...textOptions,
    autoResize: 'boolean',
    onSubmit: 'callback',
    submitShortcut: 'string',
  },
  // `autoResize` is state, so turning it on or off after mount reaches the bound root.
  state: (options: TextareaOptions): TextareaStore => ({
    ...initialText(options),
    autoResize: !!options.autoResize,
  }),
  sync: options => ({ ...syncText(options), autoResize: !!options.autoResize }),
  api: textareaApi,
  agent: {
    actions: {
      setValue: (api, value: string) => api.setValue(value),
      clear: api => api.clear(),
    },
  },
  slots: {
    root: {
      props: rootProps,
      focus: 'native',
      state: (state, { props }) => textState(state, props),
      attrs: (state, { props }) => textAttrs(state, props),
      on: { keydown: (event, { api }) => api.internal.submitKey(event) },
      bind: (el, { api, store }) => {
        const unbind = api.internal.bind(el as TextControl);
        let unfit: (() => void) | undefined;
        const follow = () => {
          const { autoResize } = store.get();
          if (autoResize && !unfit) unfit = fitContent(el as HTMLTextAreaElement);
          else if (!autoResize && unfit) {
            unfit();
            unfit = undefined;
          }
        };
        follow();
        const unfollow = store.subscribe(follow);
        return () => {
          unbind();
          unfollow();
          unfit?.();
        };
      },
    },
  },
});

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
    return undefined;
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
        )
          return;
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
          if (!field) return;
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
          cleanups = [
            watchValue(field, update),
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
