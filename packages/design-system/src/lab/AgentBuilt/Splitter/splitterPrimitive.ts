import {
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export type SplitterReason = 'drag' | 'step-key' | 'imperative';

export type SplitterOrientation = 'horizontal' | 'vertical';

export interface SplitterOptions {
  /** The primary (first) panel's size, in percent of the root. */
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number, details: ChangeDetails<SplitterReason>) => void) | undefined;
  /** Defaults to 0. */
  min?: number | undefined;
  /** Defaults to 100. */
  max?: number | undefined;
  /** What an arrow key moves the divider by, in percent. Defaults to 1. */
  step?: number | undefined;
  /** `horizontal` puts the panels side by side (default), `vertical` stacks them. */
  orientation?: SplitterOrientation | undefined;
}

export interface SplitterState {
  value: number;
  min: number;
  max: number;
  step: number;
  orientation: SplitterOrientation;
}

const bounds = (options: SplitterOptions) => ({
  min: options.min ?? 0,
  max: options.max ?? 100,
  step: options.step ?? 1,
  orientation: options.orientation ?? 'horizontal',
});

const fit = (value: number, { min, max, step }: Omit<SplitterState, 'value' | 'orientation'>) =>
  Math.min(max, Math.max(min, Math.round((value - min) / step) * step + min));

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';

/** A window splitter (APG): two panels and a focusable `separator` that sizes the primary one. */
export const splitter = definePrimitive({
  name: 'splitter',
  state: (options: SplitterOptions): SplitterState => {
    const b = bounds(options);
    return { ...b, value: fit(options.value ?? options.defaultValue ?? 50, b) };
  },
  sync: bounds,
  options: { value: 'number', min: 'number', max: 'number', step: 'number', orientation: 'string' },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const set = (value: number, reason: SplitterReason, event?: Event) =>
      change('value', fit(value, ctx.store.get()), { reason, event });
    const root = () => [...ctx.parts()].find(part => part.slot === 'root')?.el;

    const keydown = (event: KeyboardEvent, el: HTMLElement) => {
      const { value, step, min, max, orientation } = ctx.store.get();
      const forward = isRtl(el) ? 'ArrowLeft' : 'ArrowRight';
      const backward = isRtl(el) ? 'ArrowRight' : 'ArrowLeft';
      const keys: Record<string, number> =
        orientation === 'horizontal'
          ? { [forward]: value + step, [backward]: value - step, Home: min, End: max }
          : { ArrowDown: value + step, ArrowUp: value - step, Home: min, End: max };
      const to = keys[event.key];
      if (to === undefined) return;
      event.preventDefault();
      set(to, 'step-key', event);
    };

    const pointerdown = (event: PointerEvent, el: HTMLElement) => {
      const box = root();
      if (!box || !drags.accepts(event)) return;
      event.preventDefault();
      el.focus();
      drags.start(el, event, {
        onMove: ({ x, y, event: move }) => {
          const rect = box.getBoundingClientRect();
          const horizontal = ctx.store.get().orientation === 'horizontal';
          const size = horizontal ? rect.width : rect.height;
          if (!size) return;
          const offset = horizontal ? (isRtl(box) ? rect.right - x : x - rect.left) : y - rect.top;
          set((offset / size) * 100, 'drag', move);
        },
        onEnd: () => undefined,
      });
    };

    return { set, keydown, pointerdown };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value, 'imperative') } },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({
        'data-orientation': state.orientation,
        style: { '--splitter-size': `${state.value}%` },
      }),
    },
    panel: {
      props: slotProps<{ value: 'primary' | 'secondary' }>({ value: true }),
      attrs: (state, view) => ({
        id: view.id('panel', view.key),
        'data-panel': view.key,
        'data-orientation': state.orientation,
      }),
    },
    separator: {
      role: 'separator',
      focus: 'tab-stop',
      attrs: (state, view) => ({
        tabIndex: 0,
        'aria-valuenow': state.value,
        'aria-valuemin': state.min,
        'aria-valuemax': state.max,
        // The line runs across the layout: vertical between side-by-side panels.
        'aria-orientation': state.orientation === 'horizontal' ? 'vertical' : 'horizontal',
        'aria-controls': view.id('panel', 'primary'),
        'data-orientation': state.orientation === 'horizontal' ? 'vertical' : 'horizontal',
      }),
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event, ctx.el),
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
      },
    },
  },
});
