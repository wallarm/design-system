import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';

export interface ToggleOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  /** A non-state option: only `options` keeps it off the DOM. */
  activationMode?: 'auto' | 'manual';
  onPressedChange?(pressed: boolean, details: ChangeDetails): void;
}

/** Ids of the connected instances. */
export const connected = new Set<string>();
export const unbound: string[] = [];

/** A tiny test primitive: a pressable root and items that light up while it is pressed. */
export const toggle = definePrimitive({
  name: 'toggle',
  state: (options: ToggleOptions) => ({ pressed: options.defaultPressed ?? false }),
  controlled: ['pressed'],
  options: { activationMode: 'string', pressed: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    ctx.onConnect(() => {
      connected.add(ctx.id);
      return () => connected.delete(ctx.id);
    });
    return {
      toggle: (event?: Event) =>
        change('pressed', !ctx.store.get().pressed, { reason: 'press', event }),
    };
  },
  slots: {
    root: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ 'aria-pressed': state.pressed }),
      press: (ctx, event) => ctx.api.toggle(event),
      // `p` toggles too, to cover `on` handlers.
      on: { keydown: (event, ctx) => event.key === 'p' && ctx.api.toggle(event) },
      bind: (el, ctx) => {
        el.dataset.bound = ctx.id('root');
        return () => unbound.push(ctx.id('root'));
      },
    },
    item: {
      props: ['value'],
      attrs: (state, view) => ({ 'data-on': state.pressed && view.key === 'a' ? '' : undefined }),
    },
  },
});
