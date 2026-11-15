import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

export interface TabsOptions {
  /** The selected tab; `null` selects none (the first enabled tab then takes Tab). */
  value?: string | null;
  defaultValue?: string | null;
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
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? true,
      preferred: state => state.value,
      remember: false,
    }),
    // Automatic tabs select the tab focus moves to; manual ones only on press.
    selection: createSelection(ctx, {
      key: 'value',
      mode: () => 'single',
      followFocus: () => (ctx.options().activationMode ?? 'automatic') === 'automatic',
    }),
  }),
  slots: {
    root: {
      attrs: state => ({ 'data-orientation': state.orientation }),
    },
    list: {
      role: 'tablist',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'data-orientation': state.orientation,
      }),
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
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-disabled': present(view.props.disabled),
          'data-focus': present(state.focused === key),
        };
      },
      press: (ctx, event) => {
        if (!ctx.props.disabled) ctx.api.selection.press(String(ctx.key), event);
      },
      on: {
        keydown: (event, ctx) => {
          const moved = ctx.api.roving.keydown(event);
          if (moved !== undefined) ctx.api.selection.focusMoved(moved, event);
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
        const selected = state.value === key;
        return {
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          hidden: selected ? undefined : true,
          tabIndex: 0,
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-state': selected ? 'open' : 'closed',
        };
      },
    },
  },
});
