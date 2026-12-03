import { createRovingFocus } from '../../behaviors/rovingFocus';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';

/** @experimental */
export interface ToolbarOptions {
  /** Which arrows move focus, `aria-orientation` and `data-orientation`. Defaults to horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** Whether the arrows wrap at the ends. Defaults to `true`. */
  loop?: boolean;
  /** Disables every item. */
  disabled?: boolean;
}

/** @experimental */
export interface ToolbarState {
  /** The item holding the tab stop: the one focused last, else the first enabled one. */
  stop: string | null;
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
}

const present = (flag: unknown) => (flag ? '' : undefined);
const isOff = (state: ToolbarState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);

/**
 * APG toolbar: mixed controls (buttons, links, a nested toggle group with `rovingFocus: false`)
 * with one tab stop, arrows along the orientation, Home/End. The stop stays on the item focused
 * last. Items take no `press`: each control acts natively (a button clicks, a link follows).
 * @experimental
 */
export const toolbar = definePrimitive({
  name: 'toolbar',
  state: (): ToolbarState => ({ stop: null, disabled: false, orientation: 'horizontal' }),
  sync: (options: ToolbarOptions) => ({
    disabled: options.disabled ?? false,
    orientation: options.orientation ?? 'horizontal',
  }),
  options: { loop: 'boolean' },
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? true,
    }),
  }),
  // Nothing to set: an agent presses its controls.
  agent: {},
  slots: {
    root: {
      role: 'toolbar',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'data-orientation': state.orientation,
        'data-disabled': present(state.disabled),
      }),
    },
    item: {
      focus: 'roving',
      // `value` is the item's roving key only (the React part fills it with `useId`), never a DOM attr.
      props: slotProps<{ value?: string; disabled?: boolean }>({ value: true, disabled: true }),
      attrs: (state, view) => {
        const off = isOff(state, view.props);
        return {
          tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), off),
          disabled: off || undefined,
          'data-disabled': present(off),
          'data-orientation': state.orientation,
        };
      },
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
        // A disabled link (aria-disabled) doesn't navigate. The consumer's onClick still runs: it
        // runs before the slot's, so it can't be blocked here (a disabled button gets no click).
        click: (event, ctx) => {
          if (isOff(ctx.store.get(), ctx.props)) event.preventDefault();
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: isOff(ctx.store.get(), ctx.props),
        }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: isOff(ctx.store.get(), ctx.props) }),
    },
    separator: {
      role: 'separator',
      // Drawn across the toolbar: a vertical line between the items of a horizontal one.
      attrs: state => {
        const across = state.orientation === 'horizontal' ? 'vertical' : 'horizontal';
        return { 'aria-orientation': across, 'data-orientation': across };
      },
    },
  },
});
