import {
  bindDrag,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  dispatch,
  dragThreshold,
  pushLayer,
  slotProps,
} from '@wallarm-org/behaviors';

/** Why it opened or closed. `pointer` is a release that ran an action. */
export type RadialMenuReason =
  | 'trigger-press'
  | 'item-press'
  | 'pointer'
  | 'escape-key'
  | 'back'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close'
  | 'imperative';

export type RadialMenuSelectReason = 'item-press' | 'pointer';

export interface RadialMenuOptions {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails<RadialMenuReason>) => void) | undefined;
  /** An action ran; `details.cancel()` keeps the ring open. */
  onSelect?: ((value: string, details: ChangeDetails<RadialMenuSelectReason>) => void) | undefined;
  /** Distance from the center to each action's center, in px. Default 72. */
  radius?: number | undefined;
}

export interface RadialMenuState {
  open: boolean;
  /** The ring's center in the viewport; `null` centers it on the trigger. */
  anchor: { x: number; y: number } | null;
  /**
   * Where focus goes on open: the first action (keyboard) or the ring itself (pointer); `null`
   * for a ring open from the first render, which takes no focus.
   */
  openedBy: 'keyboard' | 'pointer' | null;
  /** The action the pointer direction or focus points at. */
  active: string | null;
  stop: string | null;
  radius: number;
}

/** Inside this distance from the center, the pointer points at no action. */
const DEAD_ZONE = 20;
const ITEM = '[data-slot="radial-menu-item"]';

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';

/**
 * A radial (pie) menu: an APG menu button whose items sit on a ring around the pointer or the
 * trigger. Arrows move around the ring, the pointer's direction from the center picks an action,
 * Enter or a release after pressing the trigger runs it, Escape closes.
 */
export const radialMenu = definePrimitive({
  name: 'radial-menu',
  state: (options: RadialMenuOptions): RadialMenuState => ({
    open: options.open ?? options.defaultOpen ?? false,
    anchor: null,
    openedBy: null,
    active: null,
    stop: null,
    radius: 72,
  }),
  sync: options => ({ radius: options.radius ?? 72 }),
  options: { open: 'boolean', radius: 'number', onSelect: 'callback' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      loop: () => true,
      typeahead: () => true,
    });
    const partEl = (slot: string) => [...ctx.parts()].find(part => part.slot === slot)?.el;
    // A press on the trigger opens on pointerdown; the click that follows must not toggle it shut.
    let swallowClick = false;

    const setOpen = (
      open: boolean,
      reason: RadialMenuReason,
      event?: Event,
      at?: { anchor: RadialMenuState['anchor']; openedBy: RadialMenuState['openedBy'] },
    ) => {
      if (open && at) ctx.store.set({ ...at, active: null });
      const done = change('open', open, { reason, event });
      if (
        !open &&
        done &&
        (reason === 'escape-key' || reason === 'item-press' || reason === 'pointer')
      ) {
        (partEl('trigger') as HTMLElement | undefined)?.focus();
      }
      return done;
    };

    const select = (value: string, reason: RadialMenuSelectReason, event?: Event) => {
      if (!ctx.store.get().open || !roving.keys().includes(value)) return false;
      if (dispatch(ctx, 'onSelect', value, { reason, event })) return false;
      setOpen(false, reason, event);
      return true;
    };

    /** The action in the pointer's direction from the ring's center, or null inside the dead zone. */
    const aim = (x: number, y: number) => {
      const content = partEl('content');
      if (!content) return null;
      const items = [...content.querySelectorAll<HTMLElement>(ITEM)];
      const box = content.getBoundingClientRect();
      let dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      if (items.length === 0 || Math.hypot(dx, dy) < DEAD_ZONE) return null;
      if (isRtl(content)) dx = -dx;
      const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
      const item = items[Math.round(turn * items.length) % items.length];
      return item?.getAttribute('data-value') ?? null;
    };

    const point = (x: number, y: number) => {
      const key = aim(x, y);
      ctx.store.set({ active: key });
      if (key) roving.focus(key);
    };

    const pressTrigger = (el: HTMLElement, event: PointerEvent) => {
      if (event.button !== 0 || ctx.store.get().open) return;
      // The press's mousedown would focus the trigger after the ring took focus.
      event.preventDefault();
      swallowClick = true;
      if (
        !setOpen(true, 'trigger-press', event, {
          anchor: { x: event.clientX, y: event.clientY },
          openedBy: 'pointer',
        })
      )
        return;
      let dragged = false;
      bindDrag(el, event, {
        threshold: dragThreshold,
        onStart: () => {
          dragged = true;
        },
        onMove: ({ x, y }) => point(x, y),
        onEnd: (end, canceled) => {
          // A drag swallows its click, so there's none left to skip.
          if (dragged) swallowClick = false;
          const { active } = ctx.store.get();
          if (dragged && !canceled && active) select(active, 'pointer', end);
        },
      });
    };

    const clickTrigger = (event?: Event) => {
      if (swallowClick) {
        swallowClick = false;
        return;
      }
      const open = !ctx.store.get().open;
      setOpen(open, 'trigger-press', event, { anchor: null, openedBy: 'keyboard' });
    };

    /** Places the ring and its actions; geometry only, so it runs in `bind` and `update`. */
    const layout = (content: HTMLElement) => {
      const { anchor, radius } = ctx.store.get();
      const trigger = partEl('trigger')?.getBoundingClientRect();
      const center = anchor ?? {
        x: trigger ? trigger.left + trigger.width / 2 : 0,
        y: trigger ? trigger.top + trigger.height / 2 : 0,
      };
      const reach = radius + 40;
      // The ring keeps a margin from the viewport's edges.
      const edge = reach + 8;
      const clamp = (value: number, max: number) =>
        max > 2 * edge ? Math.min(Math.max(value, edge), max - edge) : value;
      content.style.left = `${clamp(center.x, window.innerWidth)}px`;
      content.style.top = `${clamp(center.y, window.innerHeight)}px`;
      content.style.setProperty('--radial-size', `${2 * reach}px`);
      const items = [...content.querySelectorAll<HTMLElement>(ITEM)];
      const mirror = isRtl(content) ? -1 : 1;
      items.forEach((item, index) => {
        const angle = (index / items.length) * 2 * Math.PI;
        item.style.left = `calc(50% + ${(mirror * radius * Math.sin(angle)).toFixed(1)}px)`;
        item.style.top = `calc(50% - ${(radius * Math.cos(angle)).toFixed(1)}px)`;
      });
    };

    const bindContent = (content: HTMLElement) => {
      // The ring renders in a Portal: it takes the trigger's direction, for its keys and its layout.
      const trigger = partEl('trigger');
      if (trigger) content.dir = getComputedStyle(trigger).direction;
      layout(content);
      const layer = pushLayer({
        preset: 'popover',
        owner: 'radial-menu',
        element: content,
        // A menu: Android's back closes it, as a Menu.
        closeWatcher: true,
        inside: () => {
          const trigger = partEl('trigger');
          return trigger ? [trigger] : [];
        },
        onDismiss: (reason, event) => setOpen(false, reason, event),
      });
      const first = roving.keys()[0];
      const { openedBy } = ctx.store.get();
      if (openedBy === 'keyboard' && first) roving.focus(first);
      else if (openedBy === 'pointer') content.focus();
      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'touch' || event.buttons) point(event.clientX, event.clientY);
      };
      document.addEventListener('pointermove', move);
      return () => {
        document.removeEventListener('pointermove', move);
        layer.remove();
      };
    };

    return { roving, setOpen, select, aim, pressTrigger, clickTrigger, layout, bindContent };
  },
  agent: {
    actions: {
      setOpen: (api, open: boolean) =>
        api.setOpen(open, 'imperative', undefined, {
          anchor: null,
          openedBy: 'keyboard',
        }),
    },
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-haspopup': 'menu',
        'aria-expanded': state.open,
        'aria-controls': state.open ? view.id('content') : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      press: (ctx, event) => ctx.api.clickTrigger(event),
      on: {
        pointerdown: (event, ctx) => ctx.api.pressTrigger(ctx.el, event),
      },
    },
    content: {
      role: 'menu',
      focus: { none: 'the actions take focus; the ring holds it only until one is aimed at' },
      present: state => state.open,
      attrs: (state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        'data-state': state.open ? 'open' : 'closed',
      }),
      bind: (el, ctx) => ctx.api.bindContent(el),
      update: (el, ctx) => ctx.api.layout(el),
      on: {
        keydown: (event, ctx) => {
          if (event.target !== ctx.el) return;
          const keys = ctx.api.roving.keys();
          const to =
            event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'Home'
              ? keys[0]
              : event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'End'
                ? keys.at(-1)
                : undefined;
          if (to) {
            event.preventDefault();
            ctx.api.roving.focus(to);
          }
        },
        click: (event, ctx) => {
          if (event.target !== ctx.el) return;
          const key = ctx.api.aim(event.clientX, event.clientY);
          if (key) ctx.api.select(key, 'item-press', event);
        },
      },
    },
    item: {
      role: 'menuitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        'data-value': view.key,
        'data-highlighted': state.active === view.key ? '' : undefined,
      }),
      press: (ctx, event) => ctx.api.select(String(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
        focus: (_event, ctx) => ctx.store.set({ active: String(ctx.key) }),
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});
