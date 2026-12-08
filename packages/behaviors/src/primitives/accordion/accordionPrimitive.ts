import { createDisclosure, type DisclosureReason } from '../../behaviors/disclosure';
import { bindFindable, hiddenAttrs } from '../../behaviors/panel';
import { whenExitEnds } from '../../behaviors/presence';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, SlotEventContext } from '../../kernel/types';

/** @stable */
export type AccordionHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** @experimental */
export interface AccordionOptions {
  /** The open items. */
  value?: string[];
  /** The items open at first, uncontrolled. */
  defaultValue?: string[];
  /** Called before items open or close; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string[], details: ChangeDetails<DisclosureReason>) => void;
  /** Items open independently; otherwise opening one closes the other. */
  multiple?: boolean;
  /** Single mode: the open item can be closed, leaving none. Multiple items always close. */
  collapsible?: boolean;
  /** Disables every item. Their triggers stay focusable, unless `focusableWhenDisabled` is false. */
  disabled?: boolean;
  /**
   * Whether a disabled item's trigger stays focusable (Tab and the arrows reach it), marked
   * `aria-disabled` (APG, UI SDK). `false` disables it natively (Ark). Defaults to true.
   */
  focusableWhenDisabled?: boolean;
  /**
   * Closed panels stay findable (`hidden="until-found"`): the browser's find in page matches their
   * text and opens them. Padding goes inside the panel, whose own box stays while it's closed.
   * Defaults to false.
   */
  findable?: boolean;
  /** `aria-level` of each Heading. Defaults to 3. */
  headingLevel?: AccordionHeadingLevel;
}

/** @experimental */
export interface AccordionState {
  value: string[];
  /** Roving bookkeeping only: every header stays in the tab order (APG accordion). */
  stop: string | null;
  disabled: boolean;
  level: AccordionHeadingLevel;
  /** Single and not collapsible: the open item's header can't close it. */
  locked: boolean;
  /** Closed panels are `hidden="until-found"`. */
  findable: boolean;
  /** Items opened or closed since mount: only their Content shows `data-state`, so a panel open at mount doesn't animate in. */
  changed: string[];
  /** Closed items whose Content stays shown until its close animation ends. */
  leaving: string[];
  /** Disabled triggers stay focusable (`focusableWhenDisabled`). */
  focusable: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);
const remove = (list: string[], key: string) =>
  list.includes(key) ? list.filter(item => item !== key) : list;

type ItemProps = { value: string; disabled?: boolean };
const itemProps = slotProps<ItemProps>({ value: true, disabled: true });
const isOff = (state: AccordionState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const rovingItem = (state: AccordionState, props: { disabled?: boolean }) => ({
  disabled: isOff(state, props),
  focusable: state.focusable,
});
// A disabled item can't open, so its text isn't offered to find in page.
const isFindable = (state: AccordionState, props: { disabled?: boolean }) =>
  state.findable && !isOff(state, props);
const isShown = (state: AccordionState, key: string) =>
  state.value.includes(key) || state.leaving.includes(key);
const stateOf = (state: AccordionState, key: string) =>
  state.value.includes(key) ? 'open' : 'closed';
const itemAttrs = (state: AccordionState, key: string, props: ItemProps) => ({
  'data-state': stateOf(state, key),
  'data-disabled': present(isOff(state, props)),
  'data-orientation': 'vertical',
});

// The open height for the keyframes (`var(--height)`), as Ark sets it.
const measure = (el: HTMLElement) => {
  if (!el.hidden) el.style.setProperty('--height', `${el.scrollHeight}px`);
};

const settle = (ctx: SlotEventContext<AccordionState, unknown>) =>
  ctx.store.set({ leaving: remove(ctx.store.get().leaving, String(ctx.key)) });

/** The pending exit of each closing panel: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

// How long a controlled parent may take to open a panel find in page matched in (UI SDK's
// `createPendingReason`): an opening after that is another change.
const FOUND_MS = 500;

/**
 * Follows its item's open state: marks it changed, and marks a closing panel as leaving. One find
 * in page opens isn't marked, so it shows at once and the browser scrolls to the match.
 */
function bindContent(
  el: HTMLElement,
  ctx: SlotEventContext<AccordionState, unknown>,
  reveal: (event: Event) => boolean,
) {
  const key = String(ctx.key);
  const { store } = ctx;
  let open = store.get().value.includes(key);
  let found = 0;
  measure(el);
  const stopFinding = bindFindable(el, {
    shown: () => isShown(store.get(), key),
    findable: () => isFindable(store.get(), ctx.props),
    reveal: event => {
      found = Date.now();
      if (!reveal(event)) found = 0;
    },
  });
  const unsubscribe = store.subscribe(() => {
    const state = store.get();
    const now = state.value.includes(key);
    if (now === open) return;
    open = now;
    const instant = now && Date.now() - found < FOUND_MS;
    found = 0;
    store.set({
      changed: instant ? remove(state.changed, key) : add(state.changed, key),
      leaving: now ? remove(state.leaving, key) : add(state.leaving, key),
    });
  });
  return () => {
    stopFinding();
    unsubscribe();
    stopExit(el);
  };
}

/**
 * After each render: measure, and keep a leaving panel shown until its exit ends. The check runs
 * once the panel shows `data-state="closed"`, as Ark's does, so a panel open at mount animates out.
 */
function contentUpdate(el: HTMLElement, ctx: SlotEventContext<AccordionState, unknown>) {
  measure(el);
  if (!ctx.store.get().leaving.includes(String(ctx.key))) stopExit(el);
  else if (!exits.has(el)) {
    // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
    let ended = false;
    const cancel = whenExitEnds(el, () => {
      ended = true;
      exits.delete(el);
      settle(ctx);
    });
    if (!ended) exits.set(el, cancel);
  }
}

/**
 * Accordion (APG): header buttons in headings, each showing or hiding its region. As UI SDK, a
 * disabled item's trigger stays focusable with `aria-disabled`; `focusableWhenDisabled: false` is
 * Ark's native disabled.
 * @experimental
 */
export const accordion = definePrimitive({
  name: 'accordion',
  state: (options: AccordionOptions): AccordionState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
    disabled: false,
    level: 3,
    locked: true,
    findable: false,
    changed: [],
    leaving: [],
    focusable: true,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    focusable: options.focusableWhenDisabled ?? true,
    level: options.headingLevel ?? 3,
    locked: !options.multiple && !options.collapsible,
    findable: options.findable ?? false,
  }),
  options: {
    multiple: 'boolean',
    collapsible: 'boolean',
    findable: 'boolean',
    focusableWhenDisabled: 'boolean',
    headingLevel: 'number',
    value: 'list',
  },
  api: ctx => ({
    disclosure: createDisclosure(ctx, {
      key: 'value',
      multiple: () => ctx.options().multiple ?? false,
      collapsible: () => ctx.options().collapsible ?? false,
    }),
    // Arrows move between headers (APG optional keys, as Ark); the tab stop is not used.
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'vertical',
      loop: () => true,
    }),
  }),
  agent: {
    actions: {
      setValue: (api, value: string | string[]) =>
        api.disclosure.set(typeof value === 'string' ? [value] : value),
      open: (api, value: string) => api.disclosure.open(value),
      close: (api, value: string) => api.disclosure.close(value),
    },
    closed: true,
    reveals: true,
  },
  slots: {
    root: {
      attrs: () => ({ 'data-orientation': 'vertical' }),
    },
    item: {
      props: itemProps,
      attrs: (state, view) => itemAttrs(state, String(view.key), view.props),
    },
    heading: {
      role: 'heading',
      attrs: state => ({ 'aria-level': state.level }),
    },
    trigger: {
      props: itemProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isOff(state, view.props);
        return {
          type: 'button',
          id: view.id('trigger', key),
          'aria-controls': view.id('content', key),
          'aria-expanded': state.value.includes(key),
          // APG: the header of a panel that can't be collapsed is aria-disabled (as Radix).
          'aria-disabled':
            (state.locked && state.value.includes(key)) || (off && state.focusable) || undefined,
          disabled: (off && !state.focusable) || undefined,
          // UI SDK's mark; Ark's natively disabled trigger has none.
          'data-disabled': present(off && state.focusable),
          'data-state': stateOf(state, key),
          'data-orientation': 'vertical',
        };
      },
      press: (ctx, event) => {
        // A disabled trigger that keeps focus: a link must not navigate either (UI SDK).
        if (isOff(ctx.store.get(), ctx.props)) return event?.preventDefault();
        ctx.api.disclosure.toggle(String(ctx.key), event);
      },
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx.store.get(), ctx.props)),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), ctx.props)),
    },
    indicator: {
      props: itemProps,
      attrs: (state, view) => ({
        'aria-hidden': true,
        ...itemAttrs(state, String(view.key), view.props),
      }),
    },
    content: {
      role: 'region',
      props: itemProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const open = state.value.includes(key);
        return {
          ...itemAttrs(state, key, view.props),
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          ...hiddenAttrs(isShown(state, key), isFindable(state, view.props)),
          'data-state': open && !state.changed.includes(key) ? undefined : stateOf(state, key),
        };
      },
      bind: (el, ctx) =>
        bindContent(el, ctx, event =>
          ctx.api.disclosure.open(String(ctx.key), event, 'find-in-page'),
        ),
      update: contentUpdate,
    },
  },
});
