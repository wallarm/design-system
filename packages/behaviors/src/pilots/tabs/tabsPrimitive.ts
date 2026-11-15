import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

export interface TabsOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails<'item-press' | 'list-navigation'>) => void;
  orientation?: 'horizontal' | 'vertical';
  activationMode?: 'automatic' | 'manual';
  loop?: boolean;
}

export interface TabsState {
  value: string | null;
  focused: string | null;
  /** The trigger holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  /** Synced from the option so the list re-renders when it changes. */
  orientation: 'horizontal' | 'vertical';
}

const present = (flag: unknown) => (flag ? '' : undefined);

/** Tabs (APG): a tablist of tabs with one tab stop, each showing its tabpanel when selected. */
export const tabs = definePrimitive({
  name: 'tabs',
  state: (options: TabsOptions): TabsState => {
    const value = options.value ?? options.defaultValue ?? null;
    return { value, focused: null, stop: value, orientation: 'horizontal' };
  },
  sync: options => ({ orientation: options.orientation ?? 'horizontal' }),
  options: ['orientation', 'activationMode', 'loop'],
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => ctx.store.get().orientation,
        loop: () => ctx.options().loop ?? true,
        preferred: state => state.value,
        remember: false,
      }),
      select: (value: string, reason: 'item-press' | 'list-navigation', event?: Event) =>
        change('value', value, { reason, event }),
      automatic: () => (ctx.options().activationMode ?? 'automatic') === 'automatic',
    };
  },
  slots: {
    root: {},
    list: {
      role: 'tablist',
      attrs: state => ({ 'aria-orientation': state.orientation }),
    },
    trigger: {
      role: 'tab',
      focus: 'roving',
      props: slotProps<{ value: string; disabled?: boolean }>({ value: true, disabled: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const selected = state.value === key;
        return {
          id: view.id('trigger', key),
          'aria-selected': selected,
          'aria-controls': view.id('content', key),
          tabIndex: view.api.roving.tabIndex(state.stop, key, view.props.disabled),
          disabled: view.props.disabled ? true : undefined,
          'data-selected': present(selected),
          'data-disabled': present(view.props.disabled),
          'data-focus': present(state.focused === key),
        };
      },
      press: (ctx, event) => {
        if (!ctx.props.disabled) ctx.api.select(String(ctx.key), 'item-press', event);
      },
      on: {
        keydown: (event, ctx) => {
          const moved = ctx.api.roving.keydown(event);
          if (moved !== undefined && ctx.api.automatic())
            ctx.api.select(moved, 'list-navigation', event);
        },
        focus: (_event, ctx) => ctx.store.set({ focused: String(ctx.key) }),
        blur: (_event, ctx) => ctx.store.set({ focused: null }),
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: Boolean(ctx.props.disabled) }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: Boolean(ctx.props.disabled) }),
    },
    content: {
      role: 'tabpanel',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          hidden: state.value === key ? undefined : true,
          tabIndex: 0,
        };
      },
    },
  },
});
