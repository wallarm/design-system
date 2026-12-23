import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

// 'autoplay' isn't a shared reason.
export type CarouselReason =
  | 'next-press'
  | 'previous-press'
  | 'item-press'
  | 'autoplay'
  | 'imperative';

export interface CarouselOptions {
  /** The id of the slide shown. */
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: ChangeDetails<CarouselReason>) => void) | undefined;
  /** Moves to the next slide every `interval` ms, paused while hovered or focused. */
  autoplay?: boolean | undefined;
  /** Milliseconds between autoplay moves. Default 5000. */
  interval?: number | undefined;
}

export interface CarouselState {
  value: string | null;
  autoplay: boolean;
  interval: number;
  /** The rotation control turned autoplay off. */
  stopped: boolean;
  hovered: boolean;
  focused: boolean;
}

const running = (state: CarouselState) =>
  state.autoplay && !state.stopped && !state.hovered && !state.focused;

/** APG carousel: a group of slides with previous/next buttons, slide pickers and a rotation control. */
export const carousel = definePrimitive({
  name: 'carousel',
  state: (options: CarouselOptions): CarouselState => ({
    value: options.value ?? options.defaultValue ?? null,
    autoplay: false,
    interval: 5000,
    stopped: false,
    hovered: false,
    focused: false,
  }),
  sync: options => ({ autoplay: options.autoplay ?? false, interval: options.interval ?? 5000 }),
  options: { value: 'string', autoplay: 'boolean', interval: 'number' },
  api: ctx => {
    const change = createChange(ctx);
    const slides = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'slide')
        .sort((a, b) =>
          a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        )
        .map(part => part.key);
    const current = () => {
      const ids = slides();
      const value = ctx.store.get().value;
      return value !== null && ids.includes(value) ? value : ids[0];
    };
    const set = (value: string, reason: CarouselReason, event?: Event) =>
      slides().includes(value) && change('value', value, { reason, event });
    const step = (by: 1 | -1, reason: CarouselReason, event?: Event) => {
      const ids = slides();
      const at = ids.indexOf(current() ?? '');
      const to = ids[(at + by + ids.length) % ids.length];
      return to !== undefined && set(to, reason, event);
    };
    const setPlaying = (playing: boolean) => ctx.store.set({ stopped: !playing });

    ctx.onConnect(() => {
      let timer: ReturnType<typeof setInterval> | undefined;
      let key = '';
      const restart = () => {
        const state = ctx.store.get();
        const next = running(state) ? `${state.interval}:${state.value}` : '';
        if (next === key) return;
        key = next;
        clearInterval(timer);
        timer = next ? setInterval(() => step(1, 'autoplay'), state.interval) : undefined;
      };
      const unsubscribe = ctx.store.subscribe(restart);
      restart();
      return () => {
        unsubscribe();
        clearInterval(timer);
      };
    });

    return { slides, current, set, step, setPlaying };
  },
  agent: {
    closed: true,
    actions: {
      setValue: (api, value: string) => api.set(value, 'imperative'),
      next: api => api.step(1, 'imperative'),
      previous: api => api.step(-1, 'imperative'),
      setPlaying: (api, playing: boolean) => api.setPlaying(playing),
    },
    items: api => api.slides().map(value => ({ value, label: value })),
  },
  slots: {
    root: {
      // APG allows region or group; group is where analytics land on a root of several controls.
      role: 'group',
      attrs: state => ({
        'aria-roledescription': 'carousel',
        'data-state': running(state) ? 'playing' : 'paused',
      }),
      on: {
        pointerenter: (_event, ctx) => ctx.store.set({ hovered: true }),
        pointerleave: (_event, ctx) => ctx.store.set({ hovered: false }),
        focusin: (_event, ctx) => ctx.store.set({ focused: true }),
        focusout: (event, ctx) => {
          const to = event.relatedTarget;
          if (!(to instanceof Node && ctx.el.contains(to))) ctx.store.set({ focused: false });
        },
      },
      // Nothing picked yet: show the first slide.
      bind: (_el, ctx) => {
        if (ctx.store.get().value === null) {
          const first = ctx.api.current();
          if (first !== undefined) ctx.store.set({ value: first });
        }
      },
    },
    viewport: {
      // APG: announce slide changes only while rotation is off.
      attrs: state => ({ 'aria-live': running(state) ? 'off' : 'polite' }),
    },
    slide: {
      role: 'group',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        id: view.id('slide', view.key),
        'aria-roledescription': 'slide',
        hidden: state.value !== view.key || undefined,
        'data-state': state.value === view.key ? 'active' : 'inactive',
      }),
    },
    previous: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.step(-1, 'previous-press', event),
    },
    next: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.step(1, 'next-press', event),
    },
    indicators: { role: 'group' },
    indicator: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-controls': view.id('slide', view.key),
        'aria-current': state.value === view.key || undefined,
        'data-state': state.value === view.key ? 'active' : 'inactive',
      }),
      press: (ctx, event) => ctx.api.set(String(ctx.key), 'item-press', event),
    },
    rotation: {
      role: 'button',
      focus: 'native',
      present: state => state.autoplay,
      attrs: state => ({
        type: 'button',
        'aria-label': state.stopped ? 'Start slide rotation' : 'Stop slide rotation',
        'data-state': state.stopped ? 'stopped' : 'started',
      }),
      press: ctx => ctx.api.setPlaying(ctx.store.get().stopped),
    },
  },
});
