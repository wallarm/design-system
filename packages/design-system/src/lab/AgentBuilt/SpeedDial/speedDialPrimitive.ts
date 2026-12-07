import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  type DismissReason,
  definePrimitive,
  type Layer,
  pushLayer,
  slotProps,
  whenExitEnds,
} from '@wallarm-org/behaviors';

export type SpeedDialOpenReason = 'trigger-press' | 'item-press' | DismissReason;

export interface SpeedDialOptions {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails<SpeedDialOpenReason>) => void) | undefined;
}

export interface SpeedDialState {
  open: boolean;
  /** In the page: while open, and after a close until the exit animation ends. */
  mounted: boolean;
  stop: string | null;
}

/**
 * A speed dial: a trigger that shows a horizontal toolbar of actions. Opening moves focus
 * to the first action; Escape and pressing an action give it back to the trigger.
 */
export const speedDial = definePrimitive({
  name: 'speed-dial',
  state: (options: SpeedDialOptions): SpeedDialState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, mounted: open, stop: null };
  },
  options: { open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    let trigger: HTMLElement | null = null;
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'horizontal',
      loop: () => true,
    });
    const setOpen = (open: boolean, reason: SpeedDialOpenReason, event?: Event) => {
      const done = change('open', open, { reason, event });
      if (done && !open && reason !== 'outside-press' && reason !== 'focus-outside')
        trigger?.focus();
      return done;
    };
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, mounted } = ctx.store.get();
        if (open && !mounted) ctx.store.set({ mounted: true });
      }),
    );
    return {
      roving,
      setOpen,
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindActions(el: HTMLElement) {
        let layer: Layer | null = null;
        let stopExit: (() => void) | undefined;
        const sync = () => {
          const { open } = ctx.store.get();
          if (open && !layer) {
            stopExit?.();
            layer = pushLayer({
              preset: 'popover',
              owner: 'speed-dial',
              element: el,
              inside: () => (trigger ? [trigger] : []),
              onDismiss: (reason, event) => setOpen(false, reason, event),
            });
            // The actions register in the same commit; focus the first once they have.
            queueMicrotask(() => {
              const [first] = roving.keys();
              if (first && ctx.store.get().open) roving.focus(first);
            });
          } else if (!open && layer) {
            layer.remove();
            layer = null;
            stopExit = whenExitEnds(el, () => ctx.store.set({ mounted: false }));
          }
        };
        sync();
        const unsubscribe = ctx.store.subscribe(sync);
        return () => {
          unsubscribe();
          stopExit?.();
          layer?.remove();
        };
      },
    };
  },
  agent: {
    actions: { setOpen: (api, open: boolean) => api.setOpen(open, 'trigger-press') },
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({ 'data-state': state.open ? 'open' : 'closed' }),
    },
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': state.mounted ? view.id('actions') : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      press: (ctx, event) => ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    actions: {
      role: 'toolbar',
      present: state => state.mounted,
      attrs: (state, view) => ({
        id: view.id('actions'),
        'aria-orientation': 'horizontal',
        'data-state': state.open ? 'open' : 'closed',
      }),
      bind: (el, ctx) => ctx.api.bindActions(el),
    },
    action: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: (ctx, event) => ctx.api.setOpen(false, 'item-press', event),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});
