// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import {
  type ActionDetails,
  actionErrors,
  announcePending,
  runAction,
} from '../../behaviors/core/action';
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { definePrimitive } from '../../kernel/definePrimitive';
import { changeSource, withCause } from '../../kernel/source';

/**
 * The options `button` takes. A component takes them as props on its root.
 * @stable
 */
export interface ButtonOptions {
  /**
   * Stops presses. The button is natively disabled, so it leaves the tab order and its form doesn't
   * submit through it, unless `focusableWhenDisabled` is set. Defaults to `false`.
   */
  disabled?: boolean;
  /**
   * Keeps a disabled button in the tab order with `aria-disabled` instead of the native attribute,
   * so it can hold focus while it becomes disabled and host a tooltip that says why. Presses still
   * do nothing. Defaults to `false`.
   */
  focusableWhenDisabled?: boolean;
  /**
   * What a native button does in a form: `"submit"` submits it and `"reset"` resets it. Ignored when
   * the button renders as something else. Defaults to `"button"` (UI SDK); the DS Button's twin
   * passes `"submit"`, the native default it keeps.
   */
  type?: 'button' | 'submit' | 'reset';
  /**
   * Ours: pending from outside, like a DS Button's `loading`: the same `aria-busy`, `aria-disabled`
   * and `data-pending` as a press's Promise, focus kept, presses refused. Nothing is announced: the
   * app that set it says what it waits for. Defaults to `false`.
   */
  pending?: boolean;
  /**
   * What screen readers hear once a press's Promise has been pending for a second. Set it in the
   * page's language. An empty string says nothing. Defaults to `"Loading"`.
   */
  pendingAnnouncement?: string;
  /** Ours: called with what a press's handler threw or its Promise rejected with. */
  onActionError?: (error: unknown) => void;
  /** What a press runs; the React part passes its `onClick` here, with React's event. */
  action?: (event: Event | undefined, details: ButtonActionDetails) => unknown;
}

/**
 * What a Button's action receives after the event: how the button was pressed.
 * @experimental
 */
export type ButtonActionDetails = ActionDetails;

/**
 * What a state reader receives.
 * @stable
 */
export interface ButtonState {
  /** Whether it's disabled, by the `disabled` option or a disabled fieldset around it. A running press shows in `pending` instead. */
  disabled: boolean;
  /** Whether a press's Promise is still running, or the `pending` option is set. Presses do nothing meanwhile. */
  pending: boolean;
  /** Why the last press failed: what its handler threw, or its Promise rejected with. Cleared by the next press. */
  error: unknown;
}

/** What the part rendered as, known once it binds; a server render is `unknown`. */
type ButtonElement = 'button' | 'link' | 'other' | 'unknown';

interface State {
  disabled: boolean;
  formDisabled: boolean;
  focusableWhenDisabled: boolean;
  type: 'button' | 'submit' | 'reset';
  element: ButtonElement;
  /** The `pending` option. */
  held: boolean;
  /** A press's Promise is running. */
  running: boolean;
  error: unknown;
}

const isDisabled = (state: State) => state.disabled || state.formDisabled;
const isPending = (state: State) => state.held || state.running;

function buttonElement(el: HTMLElement): ButtonElement {
  if (el.tagName === 'BUTTON') return 'button';
  // A link without an href, like a disabled one, says so with `role="link"`.
  if (el.matches('a[href], [role=link]')) return 'link';
  return 'other';
}

const settings = (options: ButtonOptions) => ({
  disabled: !!options.disabled,
  focusableWhenDisabled: !!options.focusableWhenDisabled,
  type: options.type ?? 'button',
  held: !!options.pending,
});

/**
 * The root's attributes for a state. A native button is natively disabled, or keeps focus with
 * `aria-disabled` when `focusableWhenDisabled`; the adapter turns `disabled` into `aria-disabled` on
 * any other host. A host that isn't a button or a link becomes a button with a tab stop once bound.
 */
function buttonAttrs(state: State) {
  const off = isDisabled(state);
  const pending = isPending(state);
  const unfocusable = off && !state.focusableWhenDisabled;
  const other = state.element === 'other';
  return {
    role: other ? 'button' : undefined,
    type: state.type,
    disabled: unfocusable || undefined,
    // Presses do nothing while it's pending, so screen readers hear it's unavailable. Not the native
    // attribute, which would drop focus.
    'aria-disabled': (off && !unfocusable) || (pending && !off) ? 'true' : undefined,
    // A link or another host can't be natively disabled: it leaves the tab order this way.
    tabIndex:
      unfocusable && state.element !== 'button' && state.element !== 'unknown'
        ? -1
        : other
          ? 0
          : undefined,
    'aria-busy': pending ? 'true' : undefined,
    'data-disabled': off ? '' : undefined,
    'data-pending': pending ? '' : undefined,
  } as const;
}

/**
 * A button, or a link or any element that acts as one (`asChild`): disabled natively, or kept
 * focusable with `aria-disabled` (`focusableWhenDisabled`); inside a disabled `<fieldset>` it's
 * disabled too. A press's Promise makes it pending until it settles (`aria-busy`, `aria-disabled`,
 * `data-pending`, focus kept, presses refused so a form can't submit twice), and a slow one is
 * announced after a second. A refused press is prevented, so a disabled link doesn't navigate.
 * Differs from UI SDK: `type` defaults to `"button"` as there, and a twin passes `"submit"` to keep
 * the native default; the `pending` and `onActionError` options are ours; no `data-state` (a
 * tooltip or menu trigger it sits under owns that attribute); no `debug` log; Enter and Space on a
 * host that isn't a button click it, so every press is a click the page's handlers see.
 * @stable
 */
export const button = definePrimitive({
  name: 'button',
  state: (options: ButtonOptions): State => ({
    ...settings(options),
    formDisabled: false,
    element: 'unknown',
    running: false,
    error: undefined,
  }),
  sync: settings,
  controlled: [],
  options: {
    disabled: 'boolean',
    focusableWhenDisabled: 'boolean',
    type: 'string',
    pending: 'boolean',
    pendingAnnouncement: 'string',
    onActionError: 'callback',
    action: 'action',
  },
  api: ctx => {
    const { store, options } = ctx;
    ctx.onConnect(() => {
      let cancel: (() => void) | undefined;
      const unsubscribe = store.subscribe(() => {
        const { running } = store.get();
        if (running && !cancel) cancel = announcePending(options().pendingAnnouncement);
        else if (!running && cancel) {
          cancel();
          cancel = undefined;
        }
      });
      return () => {
        unsubscribe();
        cancel?.();
      };
    });
    return {
      /**
       * Runs a press: the action, unless the button is disabled or pending, when the press is
       * refused (prevented). A returned Promise makes it pending until it settles.
       */
      press(
        event?: Event,
        action = (details: ButtonActionDetails) => options().action?.(event, details),
        el?: Element,
      ) {
        const state = store.get();
        if (isDisabled(state) || isPending(state)) return event?.preventDefault();
        if (el) actionErrors.delete(el);
        store.set({ error: undefined });
        runAction(action, changeSource('press', event), {
          pending: running => store.set({ running }),
          done: () => undefined,
          failed: error => {
            if (el) actionErrors.set(el, error);
            store.set({ error });
            options().onActionError?.(error);
          },
        });
      },
      /** Whether it's disabled or pending now, when a press does nothing. */
      isDisabled: () => isDisabled(store.get()) || isPending(store.get()),
    };
  },
  // Listed, and pressed by its text through `press`.
  agent: {},
  slots: {
    root: {
      focus: 'tab-stop',
      typeOnButtonHost: true,
      state: (state): ButtonState => ({
        disabled: isDisabled(state),
        pending: isPending(state),
        error: state.error,
      }),
      attrs: buttonAttrs,
      press: (ctx, event) => {
        if (!event || event.type === 'click') return ctx.api.press(event, undefined, ctx.el);
        // Enter or Space on a host that isn't a button: click it, so the click handler runs it.
        const source = changeSource('', event);
        withCause(source, () =>
          ctx.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
        );
      },
      bind: (el, { store }) => {
        store.set({ element: buttonElement(el) });
        return watchFieldsets(el, formDisabled => store.set({ formDisabled }));
      },
    },
  },
});
