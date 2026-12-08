import { createRovingFocus } from '../../behaviors/rovingFocus';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';

/** @experimental */
export interface ToolbarOptions {
  /** Which arrows move focus, `aria-orientation` and `data-orientation`. Defaults to horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** Whether the arrows wrap at the ends. Defaults to `true`. */
  loop?: boolean;
  /** Disables every item. They stay focusable with `aria-disabled`, unless `focusableWhenDisabled` is false. */
  disabled?: boolean;
  /**
   * Whether a disabled item stays focusable and in the arrows' reach, marked `aria-disabled` (APG,
   * UI SDK). `false` disables it natively and skips it (Ark). An item's own prop wins. Defaults to
   * true.
   */
  focusableWhenDisabled?: boolean;
}

/** @experimental */
export interface ToolbarState {
  /** The item holding the tab stop: the one focused last, else the first enabled one. */
  stop: string | null;
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
  /** `focusableWhenDisabled`, for the items without their own. */
  focusable: boolean;
}

type ItemProps = { value?: string; disabled?: boolean; focusableWhenDisabled?: boolean };

const present = (flag: unknown) => (flag ? '' : undefined);
const isOff = (state: ToolbarState, props: ItemProps) => state.disabled || Boolean(props.disabled);
const isFocusable = (state: ToolbarState, props: ItemProps) =>
  props.focusableWhenDisabled ?? state.focusable;
const rovingItem = (state: ToolbarState, props: ItemProps) => ({
  disabled: isOff(state, props),
  focusable: isFocusable(state, props),
});
// Keys that would use a disabled item, or a component rendered through it, like Down opening a
// menu (UI SDK `usingKeys`). The arrows along the toolbar still move.
const USING_KEYS = new Set(['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const REFUSED = ['click', 'pointerdown', 'keydown'] as const;

/**
 * APG toolbar: mixed controls (buttons, links, a nested toggle group with `rovingFocus: false`)
 * with one tab stop, arrows along the orientation, Home/End. The stop stays on the item focused
 * last. Items take no `press`: each control acts natively (a button clicks, a link follows). As
 * UI SDK, a disabled item stays focusable with `aria-disabled` and its presses and keys stop at
 * it; a disabled toolbar keeps one tab stop. `focusableWhenDisabled: false` is Ark's native
 * disabled; the root's option is ours (UI SDK has the item's only), so a twin opts out once.
 * @experimental
 */
export const toolbar = definePrimitive({
  name: 'toolbar',
  state: (): ToolbarState => ({
    stop: null,
    disabled: false,
    orientation: 'horizontal',
    focusable: true,
  }),
  sync: (options: ToolbarOptions) => ({
    disabled: options.disabled ?? false,
    orientation: options.orientation ?? 'horizontal',
    focusable: options.focusableWhenDisabled ?? true,
  }),
  options: { loop: 'boolean', focusableWhenDisabled: 'boolean' },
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
      props: slotProps<ItemProps>({ value: true, disabled: true, focusableWhenDisabled: true }),
      attrs: (state, view) => {
        const off = isOff(state, view.props);
        const focusable = isFocusable(state, view.props);
        return {
          tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), off && !focusable),
          disabled: (off && !focusable) || undefined,
          'aria-disabled': off && focusable ? 'true' : undefined,
          'data-disabled': present(off),
          'data-orientation': state.orientation,
        };
      },
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
        // A natively disabled link (`focusableWhenDisabled: false`, aria-disabled) doesn't
        // navigate; its consumer onClick still runs, before the slot's (a disabled button gets none).
        click: (event, ctx) => {
          if (isOff(ctx.store.get(), ctx.props)) event.preventDefault();
        },
      },
      bind: (el, ctx) => {
        // UI SDK `refuse`: a disabled item that keeps focus still moves between items, but presses
        // and keys never reach it or a component rendered through it (a menu trigger), nor the
        // consumer's onClick (React's, at the root), nor a link's navigation. Captured on the item,
        // before any handler, as a native disabled button gets no click.
        const refuse = (event: Event) => {
          const state = ctx.store.get();
          if (!isOff(state, ctx.props) || !isFocusable(state, ctx.props)) return;
          if (event.type === 'keydown') {
            const key = (event as KeyboardEvent).key;
            if (!USING_KEYS.has(key)) return;
            ctx.api.roving.keydown(event as KeyboardEvent);
            event.preventDefault();
          } else if (event.type !== 'pointerdown') {
            // A press still focuses the item, like any focusable disabled control.
            event.preventDefault();
          }
          event.stopImmediatePropagation();
        };
        for (const type of REFUSED) el.addEventListener(type, refuse, true);
        const stop = ctx.api.roving.register(
          String(ctx.key),
          el,
          rovingItem(ctx.store.get(), ctx.props),
        );
        return () => {
          for (const type of REFUSED) el.removeEventListener(type, refuse, true);
          stop();
        };
      },
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), ctx.props)),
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
