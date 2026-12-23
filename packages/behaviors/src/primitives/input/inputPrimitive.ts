// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `components/input/input.ts`: `input` and `textarea` (`inputGroup` is in
// `primitives/inputGroup`). Ours: the root slots write `disabled`, `readOnly` and `required`
// themselves (the adapter keeps declared slot props off the DOM); `input-source`'s input tracking
// is `createChange`'s.
import {
  initialText,
  syncText,
  type TextFieldOptions,
  type TextState,
  textFieldApi,
} from '../../behaviors/fields-and-forms/textField';
import { watchValue } from '../../behaviors/fields-and-forms/value';
import { isApple } from '../../behaviors/focus-and-keys/shortcut';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeOptions, InputValueChangeReason } from '../../kernel/reasons';
import type { PrimitiveContext } from '../../kernel/types';

// The native input or textarea a root slot renders on.
const textControl = (el: HTMLElement) => {
  const view = viewOf(el);
  return el instanceof view.HTMLInputElement || el instanceof view.HTMLTextAreaElement
    ? el
    : undefined;
};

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
  formField: true,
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
      bind: (el, { api }) => {
        const control = textControl(el);
        return control && api.internal.bind(control);
      },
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
    const form = field.internal.control()?.form;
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
  formField: true,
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
        if (!(el instanceof viewOf(el).HTMLTextAreaElement)) return;
        const unbind = api.internal.bind(el);
        let unfit: (() => void) | undefined;
        const follow = () => {
          const { autoResize } = store.get();
          if (autoResize && !unfit) unfit = fitContent(el);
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
