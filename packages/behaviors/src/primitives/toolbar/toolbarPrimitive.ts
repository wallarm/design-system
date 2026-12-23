// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The `link`, `input` and `group` slots, the text fields' arrows (`fieldKeeps`, `placeCaret`), the
// Shift guard and the member scope (`scope`, `scopeIn`) are UI SDK's toolbar.ts; the rest is ours.
import { fieldKeeps, placeCaret } from '../../behaviors/focus-and-keys/fieldKeeps';
import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { createRovingScope, disabledScope } from '../../behaviors/focus-and-keys/rovingScope';
import { stepFor } from '../../collections/collection';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { SlotEventContext, SlotView } from '../../kernel/types';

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
   * UI SDK). `false` disables it natively and skips it (Ark). An item's own prop wins, and members
   * joining through `scope` read it as their default. Defaults to true.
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

type ItemProps = {
  value?: string;
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
  /** The `group` the item sits in is disabled; the React parts fill it from the group. */
  groupDisabled?: boolean;
};

const present = (flag: unknown) => (flag ? '' : undefined);
const isOff = (state: ToolbarState, props: ItemProps) =>
  state.disabled || Boolean(props.disabled) || Boolean(props.groupDisabled);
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
const ITEM_PROPS = slotProps<ItemProps>({
  value: true,
  disabled: true,
  focusableWhenDisabled: true,
  groupDisabled: true,
});

type ItemContext = SlotEventContext<ToolbarState, ToolbarApi, ItemProps>;

// The `input` slot's elements: only they keep keys for their caret (UI SDK's `fields`), so a
// checkbox rendered through an `item` still moves on Home and End.
const FIELDS = new WeakSet<Element>();
const keeps = (event: KeyboardEvent, el: Element) => FIELDS.has(el) && fieldKeeps(event, el);

// The tab stop and data every item renders; `native` is a natively disabled one.
function itemAttrs(state: ToolbarState, view: SlotView<ToolbarApi, ItemProps>) {
  const off = isOff(state, view.props);
  const native = off && !isFocusable(state, view.props);
  return {
    off,
    native,
    attrs: {
      tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), native),
      'data-disabled': present(off),
      'data-orientation': state.orientation,
    },
  };
}

// Joins an item: registers it, and refuses presses and keys on a disabled one that keeps focus.
function bindItem(el: HTMLElement, ctx: ItemContext) {
  // UI SDK `refuse`: a disabled item that keeps focus still moves between items, but presses
  // and keys never reach it or a component rendered through it (a menu trigger), nor the
  // consumer's onClick (React's, at the root), nor a link's navigation. Captured on the item,
  // before any handler, as a native disabled button gets no click.
  const refuse = (event: Event) => {
    const state = ctx.store.get();
    if (!isOff(state, ctx.props) || !isFocusable(state, ctx.props)) return;
    if (event.type === 'keydown') {
      if (!(event instanceof viewOf(el).KeyboardEvent) || !USING_KEYS.has(event.key)) return;
      ctx.api.keydown(event);
      // A disabled field still moves its caret for the arrows it keeps, as a read-only one.
      if (!keeps(event, el)) event.preventDefault();
    } else if (event.type !== 'pointerdown') {
      // A press still focuses the item, like any focusable disabled control.
      event.preventDefault();
    }
    event.stopImmediatePropagation();
  };
  for (const type of REFUSED) el.addEventListener(type, refuse, true);
  const stop = ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx.store.get(), ctx.props));
  return () => {
    for (const type of REFUSED) el.removeEventListener(type, refuse, true);
    stop();
  };
}

const updateItem = (_el: HTMLElement, ctx: ItemContext) =>
  ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), ctx.props));
const itemKeydown = (event: KeyboardEvent, ctx: ItemContext) => ctx.api.keydown(event);

/**
 * APG toolbar: mixed controls with one tab stop, arrows along the orientation, Home/End. The stop
 * stays on the item focused last. Slots: `item` (a button, or any control through `asChild`),
 * `link`, `input` (a text field: Left/Right move its caret and leave it only from the end they
 * point at, Home/End stay with it, Up/Down too in a textarea or number field; focus moving in puts
 * the caret at the end the arrow came from), `group` (a `role="group"` whose `disabled` disables
 * the items in it) and `separator`. Items take no `press`: each control acts natively. Shift with
 * an arrow is left alone (it selects text). As UI SDK, a disabled item stays focusable with
 * `aria-disabled` and its presses and keys stop at it (a disabled field turns `readOnly`); a
 * disabled toolbar keeps one tab stop. `focusableWhenDisabled: false` is Ark's native disabled;
 * the root's option is ours (UI SDK has the item's only), so a twin opts out once. A disabled link
 * is always focusable (it has no native disabled).
 *
 * Members of other primitives join its one tab stop through `api.scope` (`RovingScope`): a
 * `toggle` or a `toggleGroup` given `scope` registers into the toolbar's roving, with no wrapping
 * item. `api.scopeIn(true)` is the scope a disabled group hands its members. Differs from UI SDK:
 * the button slot is `item`, no server `claim` (see `rovingScope`), no controller.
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
  api: ctx => {
    const orientation = () => ctx.store.get().orientation;
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation,
      loop: () => ctx.options().loop ?? true,
    });
    // Moves focus for a key pressed on an item or a member. A text field keeps the arrows that
    // move its caret, and one focus moves into gets its caret at the end the move pointed to.
    const keydown = (event: KeyboardEvent) => {
      const el = event.target;
      if (event.shiftKey || !(el instanceof HTMLElement) || keeps(event, el)) return;
      const from = roving.keyOf(el);
      const moved = roving.keydown(event);
      if (moved === undefined || moved === from) return;
      const step = stepFor(event.key, orientation(), getComputedStyle(el).direction === 'rtl');
      const next = document.activeElement;
      if (next) placeCaret(next, step === 'last' || (typeof step === 'number' && step > 0));
    };
    const scope = createRovingScope(ctx, roving, {
      key: 'stop',
      orientation,
      disabled: () => ctx.store.get().disabled,
      focusableWhenDisabled: () => ctx.store.get().focusable,
      keydown,
    });
    const offScope = disabledScope(scope);
    return {
      roving,
      /** Moves focus for a key pressed on an item: what the items' `keydown` runs. */
      keydown,
      /** The scope toggles and toggle groups inside join (`scope` option). */
      scope,
      /** The scope for members inside a `group`, disabled or not. */
      scopeIn: (groupDisabled: boolean) => (groupDisabled ? offScope : scope),
    };
  },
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
      props: ITEM_PROPS,
      attrs: (state, view) => {
        const { off, native, attrs } = itemAttrs(state, view);
        return {
          ...attrs,
          disabled: native || undefined,
          'aria-disabled': off && !native ? 'true' : undefined,
        };
      },
      on: {
        keydown: itemKeydown,
        // A natively disabled link (`focusableWhenDisabled: false`, aria-disabled) doesn't
        // navigate; its consumer onClick still runs, before the slot's (a disabled button gets none).
        click: (event, ctx) => {
          if (isOff(ctx.store.get(), ctx.props)) event.preventDefault();
        },
      },
      bind: bindItem,
      update: updateItem,
    },
    // A link: never natively disabled, so a disabled one keeps focus with `aria-disabled`.
    link: {
      focus: 'roving',
      props: ITEM_PROPS,
      attrs: (state, view) => {
        const props = { ...view.props, focusableWhenDisabled: true };
        const { off, attrs } = itemAttrs(state, { ...view, props });
        return { ...attrs, 'aria-disabled': off ? 'true' : undefined };
      },
      on: { keydown: itemKeydown },
      bind: (el, ctx) =>
        bindItem(el, { ...ctx, props: { ...ctx.props, focusableWhenDisabled: true } }),
      update: (el, ctx) =>
        updateItem(el, { ...ctx, props: { ...ctx.props, focusableWhenDisabled: true } }),
    },
    // A text field. Arrows move its caret, and leave it only from the end they point at.
    input: {
      focus: 'roving',
      props: ITEM_PROPS,
      attrs: (state, view) => {
        const { off, native, attrs } = itemAttrs(state, view);
        return {
          ...attrs,
          disabled: native || undefined,
          // A field that keeps focus while disabled can't be edited either.
          readOnly: (off && !native) || undefined,
          'aria-disabled': off && !native ? 'true' : undefined,
        };
      },
      on: { keydown: itemKeydown },
      bind: (el, ctx) => {
        FIELDS.add(el);
        const leave = bindItem(el, ctx);
        return () => {
          FIELDS.delete(el);
          leave();
        };
      },
      update: updateItem,
    },
    group: {
      role: 'group',
      props: slotProps<{ disabled?: boolean }>({ disabled: true }),
      attrs: (state, view) => ({
        'data-disabled': present(view.props.disabled || state.disabled),
        'data-orientation': state.orientation,
      }),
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

/**
 * The toolbar's api: its roving, its key handling and the member scope.
 * @experimental
 */
export type ToolbarApi = {
  roving: ReturnType<typeof createRovingFocus>;
  keydown: (event: KeyboardEvent) => void;
  scope: ReturnType<typeof createRovingScope>;
  scopeIn: (groupDisabled: boolean) => ReturnType<typeof createRovingScope>;
};
