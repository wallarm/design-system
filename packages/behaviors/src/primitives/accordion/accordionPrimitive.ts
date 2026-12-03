import { createDisclosure, type DisclosureReason } from '../../behaviors/disclosure';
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
  /** Disables every item. */
  disabled?: boolean;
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
  /** Items opened or closed since mount: only their Content shows `data-state`, so a panel open at mount doesn't animate in. */
  changed: string[];
  /** Closed items whose Content stays shown until its close animation ends. */
  leaving: string[];
}

const present = (flag: unknown) => (flag ? '' : undefined);
const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);
const remove = (list: string[], key: string) =>
  list.includes(key) ? list.filter(item => item !== key) : list;

type ItemProps = { value: string; disabled?: boolean };
const itemProps = slotProps<ItemProps>({ value: true, disabled: true });
const isOff = (state: AccordionState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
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

/** Follows its item's open state: marks it changed, and marks a closing panel as leaving. */
function bindContent(el: HTMLElement, ctx: SlotEventContext<AccordionState, unknown>) {
  const key = String(ctx.key);
  const { store } = ctx;
  let open = store.get().value.includes(key);
  measure(el);
  const unsubscribe = store.subscribe(() => {
    const state = store.get();
    const now = state.value.includes(key);
    if (now === open) return;
    open = now;
    store.set({
      changed: add(state.changed, key),
      leaving: now ? remove(state.leaving, key) : add(state.leaving, key),
    });
  });
  return () => {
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
 * Accordion (APG): header buttons in headings, each showing or hiding its region.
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
    changed: [],
    leaving: [],
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    level: options.headingLevel ?? 3,
    locked: !options.multiple && !options.collapsible,
  }),
  options: { multiple: 'boolean', collapsible: 'boolean', headingLevel: 'number', value: 'list' },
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
        return {
          type: 'button',
          id: view.id('trigger', key),
          'aria-controls': view.id('content', key),
          'aria-expanded': state.value.includes(key),
          // APG: the header of a panel that can't be collapsed is aria-disabled (as Radix).
          'aria-disabled': (state.locked && state.value.includes(key)) || undefined,
          disabled: isOff(state, view.props) ? true : undefined,
          'data-state': stateOf(state, key),
          'data-orientation': 'vertical',
        };
      },
      press: (ctx, event) => {
        if (!isOff(ctx.store.get(), ctx.props)) ctx.api.disclosure.toggle(String(ctx.key), event);
      },
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: isOff(ctx.store.get(), ctx.props),
        }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: isOff(ctx.store.get(), ctx.props) }),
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
          hidden: open || state.leaving.includes(key) ? undefined : true,
          'data-state': open && !state.changed.includes(key) ? undefined : stateOf(state, key),
        };
      },
      bind: bindContent,
      update: contentUpdate,
    },
  },
});
