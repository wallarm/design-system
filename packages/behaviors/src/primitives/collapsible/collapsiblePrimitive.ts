// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { bindPanel, hiddenAttrs } from '../../behaviors/motion/panel';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeOptions } from '../../kernel/reasons';
import type { ChangeDetails } from '../../kernel/types';

/**
 * Why a collapsible opened or closed: its trigger was pressed, find in page matched text in its
 * closed panel, or a controller or `api` call changed it.
 * @stable
 */
export type CollapsibleOpenChangeReason = 'trigger-press' | 'find-in-page' | 'imperative';

/**
 * Options for every write method on a controller: `{ reason, event }`.
 * @stable
 */
export type CollapsibleChangeOptions = ChangeOptions<CollapsibleOpenChangeReason>;

/**
 * The options `collapsible` takes. A component takes them as props on its root.
 * @stable
 */
export interface CollapsibleOptions {
  /** Whether the panel is open. Pass it to control the collapsible. */
  open?: boolean;
  /** Whether the panel is open at first, when uncontrolled. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Runs when the panel wants to open or close. `details.reason` says why, and `details.cancel()` stops it. */
  onOpenChange?: (open: boolean, details: ChangeDetails<CollapsibleOpenChangeReason>) => void;
  /** Runs once the panel has finished opening or closing, after any animation. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Stops the trigger from opening or closing the panel. The trigger stays focusable. Defaults to `false`. */
  disabled?: boolean;
}

/**
 * The props the `panel` slot of `collapsible` takes.
 * @stable
 */
export interface CollapsiblePanelProps {
  /** Whether the panel stays in the page, hidden, while closed. Defaults to `false`. */
  keepMounted?: boolean;
  /**
   * Keeps the closed panel in the page as `hidden="until-found"`, so the browser's find in page
   * can match its text and open it. Defaults to `false`.
   */
  hiddenUntilFound?: boolean;
}

/**
 * The collapsible's state, which every part's attributes and a state reader receive.
 * @stable
 */
export interface CollapsibleState {
  /** Whether the panel is open. */
  open: boolean;
  /** Its `disabled` option. */
  disabled: boolean;
  /** Disabled by a `<fieldset disabled>` around it. */
  formDisabled: boolean;
  /** A closed panel still shown while it animates out. */
  exiting: boolean;
  /** Whether the panel is in the page, so the trigger can point at it. Null until the trigger binds (on a server, an open one is). */
  panel: boolean | null;
}

/**
 * Whether the trigger ignores presses, by its own `disabled` or a disabled fieldset around it. The
 * `open` option and the controller can still open and close it.
 * @stable
 */
export const isCollapsibleDisabled = (state: CollapsibleState): boolean =>
  state.disabled || state.formDisabled;

const openAttrs = (open: boolean) => ({
  'data-open': open ? '' : undefined,
  'data-closed': open ? undefined : '',
});
const disabledAttr = (state: CollapsibleState) => ({
  'data-disabled': isCollapsibleDisabled(state) ? '' : undefined,
});

// Why a value that arrives soon after a request changed (UI SDK's `createPendingReason`): a
// controlled parent hands the value back in its next render; a later one is its own change.
function createPendingReason<R extends string>(none: R) {
  let reason = none;
  let askedAt = 0;
  return {
    set(next: R) {
      reason = next;
      askedAt = Date.now();
    },
    take() {
      const taken = Date.now() - askedAt < 100 ? reason : none;
      reason = none;
      return taken;
    },
  };
}

// Safari doesn't focus buttons on click, so the next Tab would start from the page. A key press
// lands on a focused trigger, so this is a pointer's.
function focusPressedTrigger(el: HTMLElement) {
  if (document.activeElement !== el)
    el.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
}

type PanelInputs = { keepMounted?: boolean; hiddenUntilFound?: boolean };

/**
 * A panel of content that a button shows and hides (APG disclosure): the trigger is a button with
 * `aria-expanded`, and `aria-controls` while the panel is in the page. Closed, the panel leaves
 * the page, unless `keepMounted` keeps it `hidden` or `hiddenUntilFound` keeps it findable
 * (`hidden="until-found"`: find in page opens it at once, reason `find-in-page`). The panel gets
 * `data-starting-style` / `data-ending-style` for enter and exit animations, which it waits for
 * before `hidden`, and `--collapsible-panel-height` / `-width` to animate its size. Focus inside a
 * closing panel moves to the trigger. `disabled` keeps the trigger focusable with `aria-disabled`.
 *
 * Differs from UI SDK: no `data-state` (a twin that needs it writes it), and a non-button
 * `asChild` trigger gets its keys from the adapter rather than `bindButtonElement`.
 * @stable
 */
export const collapsible = definePrimitive({
  name: 'collapsible',
  state: (options: CollapsibleOptions): CollapsibleState => ({
    open: options.open ?? options.defaultOpen ?? false,
    disabled: !!options.disabled,
    formDisabled: false,
    exiting: false,
    panel: null,
  }),
  // A panel in the page animates out before it goes, in the same pass as a closing `open` from
  // options (UI SDK's `deriveFromOptions`).
  sync: (options, stored) => ({
    disabled: !!options.disabled,
    ...(options.open !== undefined && options.open !== stored.open
      ? { exiting: !options.open && stored.panel === true }
      : {}),
  }),
  controlled: ['open'],
  options: { open: 'boolean', disabled: 'boolean', onOpenChangeComplete: 'callback' },
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    // Why the panel opened after mount, until it settles. Undefined while it's open from the
    // first paint, so it doesn't animate.
    let openedBy: CollapsibleOpenChangeReason | undefined;
    const reason = createPendingReason<CollapsibleOpenChangeReason>('imperative');
    const trigger = () => {
      for (const part of ctx.parts()) if (part.slot === 'trigger') return part.el;
      return undefined;
    };

    let previous = store.get().open;
    store.subscribe(() => {
      const { open, panel } = store.get();
      if (open === previous) return;
      previous = open;
      // A later value from options, like a parent's own toggle, isn't this change.
      const why = reason.take();
      openedBy = open ? why : undefined;
      // A panel in the page animates out before it goes.
      store.set({ exiting: !open && panel === true });
    });

    const setOpen = (
      open: boolean,
      { reason: why = 'imperative', event }: CollapsibleChangeOptions = {},
    ) => {
      if (store.get().open === open) return false;
      reason.set(why);
      const changed = change('open', open, { reason: why, event });
      if (!changed) reason.take();
      return changed;
    };

    return {
      /** Whether the panel is open. */
      isOpen: () => store.get().open,
      /** Opens or closes the panel. False when canceled or already so. */
      setOpen,
      /** Opens the panel. */
      open: (options?: CollapsibleChangeOptions) => setOpen(true, options),
      /** Closes the panel. */
      close: (options?: CollapsibleChangeOptions) => setOpen(false, options),
      /** Opens the panel when it's closed, and closes it when it's open. */
      toggle: (options?: CollapsibleChangeOptions) => setOpen(!store.get().open, options),
      /** Moves focus to the trigger. */
      focus: () => trigger()?.focus(),
      /** For the panel slot and tests. @internal */
      internal: {
        triggerElement: trigger,
        // Find in page shows its match at once, without an animation.
        opening: () =>
          openedBy === undefined
            ? ('mount' as const)
            : openedBy === 'find-in-page'
              ? ('instant' as const)
              : ('animate' as const),
        registerPanel() {
          store.set({ panel: true });
          return () => store.set({ panel: false, exiting: false });
        },
        exited: () => store.set({ exiting: false }),
        settled(open: boolean) {
          openedBy = undefined;
          ctx.options().onOpenChangeComplete?.(open);
        },
      },
    };
  },
  agent: {
    actions: { setOpen: (api, open: boolean) => api.setOpen(open) },
    reveals: true,
  },
  slots: {
    root: {
      attrs: state => ({ ...openAttrs(state.open), ...disabledAttr(state) }),
      bind: (el, ctx) => watchFieldsets(el, formDisabled => ctx.store.set({ formDisabled })),
    },
    trigger: {
      focus: 'tab-stop',
      typeOnButtonHost: true,
      attrs: (state, view) => ({
        id: view.id('trigger'),
        type: 'button',
        'aria-expanded': state.open ? 'true' : 'false',
        'aria-controls': (state.panel ?? state.open) ? view.id('panel') : undefined,
        'aria-disabled': isCollapsibleDisabled(state) ? 'true' : undefined,
        ...openAttrs(state.open),
        ...disabledAttr(state),
      }),
      press: (ctx, event) => {
        // A disabled link must not navigate either.
        if (isCollapsibleDisabled(ctx.store.get())) return event?.preventDefault();
        focusPressedTrigger(ctx.el);
        ctx.api.toggle({ reason: 'trigger-press', event });
      },
      // Once the parts have bound, a panel that never did is out of the page (UI SDK `settleFlag`).
      bind: (_el, { store }) =>
        queueMicrotask(() => {
          if (store.get().panel === null) store.set({ panel: false });
        }),
    },
    panel: {
      props: slotProps<PanelInputs>({ keepMounted: 'boolean', hiddenUntilFound: 'boolean' }),
      present: (state, view) =>
        state.open || state.exiting || !!view.props.keepMounted || !!view.props.hiddenUntilFound,
      attrs: (state, view) => ({
        id: view.id('panel'),
        ...hiddenAttrs(state.open || state.exiting, !!view.props.hiddenUntilFound),
        ...openAttrs(state.open),
        ...disabledAttr(state),
      }),
      bind: (el, ctx) => {
        const { api, store } = ctx;
        const unregister = api.internal.registerPanel();
        const unbind = bindPanel(el, {
          size(el, height, width) {
            el.style.setProperty('--collapsible-panel-height', height);
            el.style.setProperty('--collapsible-panel-width', width);
          },
          isOpen: () => store.get().open,
          isExiting: () => store.get().exiting,
          isFindable: () => !!ctx.props.hiddenUntilFound,
          opening: api.internal.opening,
          reveal: event => api.open({ reason: 'find-in-page', event }),
          trigger: api.internal.triggerElement,
          subscribe: store.subscribe,
          settled: api.internal.settled,
          exited: api.internal.exited,
        });
        return () => {
          unbind();
          unregister();
        };
      },
    },
  },
});

/**
 * The collapsible's api, which a controller drives: `isOpen`, `setOpen(open, options)`, `open`,
 * `close`, `toggle` and `focus` (UI SDK's), with reason `imperative` by default.
 * @stable
 */
export type CollapsibleApi = ReturnType<(typeof collapsible)['config']['api']>;

/**
 * A controller from `createCollapsibleController()`. Pass it as the Root's `controller`.
 * @stable
 */
export type CollapsibleController = CollapsibleApi & ControllerSubscription;

/**
 * Opens and closes a collapsible from outside it, like a keyboard shortcut or a test. Pass it as
 * the Root's `controller`.
 * @stable
 */
export const createCollapsibleController = (): CollapsibleController =>
  createController<CollapsibleApi>();
