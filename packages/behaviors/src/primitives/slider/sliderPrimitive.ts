import { type BindDragOptions, createDragSession } from '../../behaviors/drag';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, Store } from '../../kernel/types';
import {
  closestThumb,
  fractionAlong,
  keyTarget,
  maxOnGrid,
  moveThumb,
  percentOf,
  type SliderRange,
  snapToStep,
  thumbBounds,
} from './sliderValues';

export type SliderReason = 'drag' | 'track-press' | 'key' | 'imperative';

export interface SliderOptions {
  /** One value per thumb, sorted. */
  value?: number[];
  /** Defaults to `[min]`. */
  defaultValue?: number[];
  /** On every value a press, drag or key asks for; `details.cancel()` keeps the current value. */
  onValueChange?: (value: number[], details: ChangeDetails<SliderReason>) => void;
  /**
   * When a gesture ends: on release, and after every handled keydown, even one that changed
   * nothing (as Ark). Gets the value the gesture asked for last.
   */
  onValueChangeEnd?: (value: number[], details: { reason: SliderReason; event?: Event }) => void;
  /** Defaults to 0. */
  min?: number;
  /** Defaults to 100. */
  max?: number;
  /** Values snap to it from `min`, half-way rounding up. Defaults to 1. */
  step?: number;
  /** What Shift+Arrow and Page Up/Down move by. Defaults to 10 steps (as Ark). */
  largeStep?: number;
  /** How many steps apart neighbouring thumbs stay; thumbs never cross. Defaults to 0. */
  minStepsBetweenThumbs?: number;
  /** Which arrows step (Ark ignores the other pair). Defaults to horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** No tab stop, no input. */
  disabled?: boolean;
  /** Focusable, but pointer and keys change nothing. */
  readOnly?: boolean;
  /** `data-invalid` on the root and control; still interactive. */
  invalid?: boolean;
  /** The thumb's `aria-valuetext`. Defaults to the number. */
  getAriaValueText?: (value: number, index: number) => string;
}

export interface SliderState {
  value: number[];
  min: number;
  max: number;
  step: number;
  orientation: 'horizontal' | 'vertical';
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  getAriaValueText: ((value: number, index: number) => string) | undefined;
  /** A pointer gesture is running (for the value bubble). */
  dragging: boolean;
  /** The thumb holding focus, or `null`. */
  focusedIndex: number | null;
}

type SliderStore = Store<SliderState>;

const present = (flag: unknown) => (flag ? '' : undefined);
const locked = (state: SliderState) => state.disabled || state.readOnly;
const flags = (state: SliderState) => ({
  'data-orientation': state.orientation,
  'data-disabled': present(state.disabled),
  'data-dragging': present(state.dragging),
});

/**
 * Writes what `paint` returns as CSS custom properties on `el` now and on every store change: the
 * thumb position and range fill move during a drag without a React render.
 */
function paintVars(
  el: HTMLElement,
  store: SliderStore,
  paint: (state: SliderState) => Record<string, string>,
) {
  const run = () => {
    for (const [name, value] of Object.entries(paint(store.get())))
      el.style.setProperty(name, value);
  };
  run();
  return store.subscribe(run);
}

/**
 * Slider (as Ark/zag, measured in Task 1): `role="slider"` thumbs in a control. A track press jumps
 * the closest thumb (a tie to the higher one) and drags it; a thumb press drags it from where it
 * was grabbed; thumbs never cross. LTR only, like the DS. Position: `--slider-thumb-position`
 * on each thumb, `--slider-range-start`/`--slider-range-end` on the range, `--slider-marker-position`
 * on each marker, as percentages along the control.
 */
export const slider = definePrimitive({
  name: 'slider',
  state: (options: SliderOptions): SliderState => ({
    value: options.value ?? options.defaultValue ?? [options.min ?? 0],
    min: 0,
    max: 100,
    step: 1,
    orientation: 'horizontal',
    disabled: false,
    readOnly: false,
    invalid: false,
    getAriaValueText: undefined,
    dragging: false,
    focusedIndex: null,
  }),
  sync: options => ({
    min: options.min ?? 0,
    max: options.max ?? 100,
    step: options.step ?? 1,
    orientation: options.orientation ?? 'horizontal',
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    invalid: options.invalid ?? false,
    getAriaValueText: options.getAriaValueText,
  }),
  controlled: ['value'],
  options: ['onValueChangeEnd', 'largeStep', 'minStepsBetweenThumbs'],
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const thumbs = new Map<number, HTMLElement>();
    let control: HTMLElement | null = null;
    // Unmounting cancels the drag silently; any other cancel ends it like a release (below).
    let unmounting = false;
    const session = createDragSession(cleanup =>
      ctx.onConnect(() => () => {
        unmounting = true;
        cleanup();
        unmounting = false;
      }),
    );

    const range = (): SliderRange => {
      const { min, max, step } = store.get();
      const { largeStep, minStepsBetweenThumbs = 0 } = ctx.options();
      return { min, max, step, largeStep: largeStep ?? step * 10, minStepsBetweenThumbs };
    };
    const vertical = () => store.get().orientation === 'vertical';
    /**
     * The value under a pointer, unsnapped. Thumbs stay inside the control (Ark's contain
     * alignment: a press at 80 reads 81, at 30 reads 29), so the value runs along the control
     * minus a thumb, from half a thumb in at each end.
     */
    const valueAt = (event: PointerEvent, offset = 0) => {
      const { min, max } = store.get();
      const box = control?.getBoundingClientRect();
      if (!box) return min;
      const size = thumbs.values().next().value?.getBoundingClientRect();
      const inset = vertical() ? (size?.height ?? 0) : (size?.width ?? 0);
      const contained = vertical()
        ? { left: box.left, width: box.width, top: box.top + inset / 2, height: box.height - inset }
        : {
            left: box.left + inset / 2,
            width: box.width - inset,
            top: box.top,
            height: box.height,
          };
      const fraction = fractionAlong({ x: event.clientX, y: event.clientY }, contained, vertical());
      return min + (fraction - offset) * (max - min);
    };
    // The value a gesture asked for last, accepted: what its end reports (a controlled value
    // reaches the store only on the parent's next render).
    let asked: number[] | null = null;
    const set = (next: number[], reason: SliderReason, event?: Event) => {
      if (change('value', next, { reason, event })) asked = next;
    };
    const end = (reason: SliderReason, event?: Event) => {
      const value = asked ?? store.get().value;
      asked = null;
      ctx.options().onValueChangeEnd?.(value, { reason, event });
    };

    /**
     * Starts a pointer gesture on `index`: `target` (a track or marker press) jumps it there first;
     * without one (a thumb press) it keeps the grab offset. `ends` is how many ends a release fires.
     */
    const begin = (
      el: HTMLElement,
      event: PointerEvent,
      index: number,
      target: number | undefined,
      ends = 1,
    ) => {
      const { min, max } = store.get();
      const reason = target === undefined ? 'drag' : 'track-press';
      const offset =
        target === undefined && max > min
          ? (valueAt(event) - min) / (max - min) -
            percentOf(store.get().value[index] ?? min, store.get()) / 100
          : 0;
      // Without it, the press's mousedown would focus the control's ancestor, blurring the thumb.
      event.preventDefault();
      store.set({ dragging: true });
      thumbs.get(index)?.focus();
      if (target !== undefined)
        set(moveThumb(store.get().value, index, target, range()), reason, event);
      let moved = false;
      // zag ends on a contextmenu mid-drag like on a release (trackPointerMove).
      const doc = el.ownerDocument;
      const onContextMenu = () => session.cancel();
      doc.addEventListener('contextmenu', onContextMenu);
      const options: BindDragOptions = {
        // One change per pointermove whose value differs, as Ark (no coalescing).
        coalesce: false,
        onMove: sample => {
          moved = true;
          const next = moveThumb(store.get().value, index, valueAt(sample.event, offset), range());
          set(next, 'drag', sample.event);
        },
        onEnd: (up, canceled) => {
          doc.removeEventListener('contextmenu', onContextMenu);
          store.set({ dragging: false });
          // zag routes pointercancel and contextmenu to its pointerup: they end like a release.
          // Only an unmount ends silently.
          if (canceled && unmounting) {
            asked = null;
            return;
          }
          for (let at = 0; at < ends; at++) end(moved ? 'drag' : reason, up);
        },
      };
      session.start(el, event, options);
    };
    const accepts = (event: PointerEvent) =>
      session.accepts(event) && !locked(store.get()) && control !== null;

    return {
      thumbs,
      setControl(el: HTMLElement | null) {
        control = el;
      },
      /** A press on the control, away from the thumbs: the closest thumb jumps there. */
      trackPress(el: HTMLElement, event: PointerEvent) {
        if (!accepts(event)) return;
        const pointed = valueAt(event);
        const { value } = store.get();
        begin(el, event, closestThumb(value, pointed, maxOnGrid(range())), pointed);
      },
      thumbPress(el: HTMLElement, event: PointerEvent, index: number) {
        if (accepts(event)) begin(el, event, index, undefined);
      },
      /** Ark fires the end twice for a marker click (measured: end 6, end 6). */
      markerPress(el: HTMLElement, event: PointerEvent, value: number) {
        if (!accepts(event)) return;
        const { value: values } = store.get();
        begin(el, event, closestThumb(values, value, maxOnGrid(range())), value, 2);
      },
      keydown(event: KeyboardEvent, index: number) {
        const state = store.get();
        if (locked(state)) return;
        const current = state.value[index] ?? state.min;
        const bounds = thumbBounds(state.value, index, range());
        const target = keyTarget(event.key, event, current, bounds, range(), state.orientation);
        if (target === null) return;
        event.preventDefault();
        set(moveThumb(state.value, index, target, range()), 'key', event);
        end('key', event);
      },
      /** Sets the whole value, snapped and sorted. */
      setValue(value: number[]) {
        const next = value.map(v => snapToStep(v, range())).sort((a, b) => a - b);
        set(next, 'imperative');
        asked = null;
      },
    };
  },
  slots: {
    root: {
      attrs: state => ({ ...flags(state), 'data-invalid': present(state.invalid) }),
    },
    control: {
      attrs: state => ({ ...flags(state), 'data-invalid': present(state.invalid) }),
      on: {
        pointerdown: (event, ctx) => ctx.api.trackPress(ctx.el, event),
      },
      bind: (el, ctx) => {
        ctx.api.setControl(el);
        return () => ctx.api.setControl(null);
      },
    },
    track: {
      attrs: state => flags(state),
    },
    range: {
      // Painted in `bind`: the fill follows a drag without rendering.
      attrs: state => flags(state),
      bind: (el, ctx) =>
        paintVars(el, ctx.store, state => {
          const start = state.value.length > 1 ? percentOf(state.value[0] ?? 0, state) : 0;
          const end = percentOf(state.value[state.value.length - 1] ?? state.min, state);
          return { '--slider-range-start': `${start}%`, '--slider-range-end': `${end}%` };
        }),
    },
    thumb: {
      role: 'slider',
      focus: 'tab-stop',
      props: slotProps<{ index: number }>({ index: true }),
      attrs: (state, view) => {
        const index = view.props.index;
        const value = state.value[index] ?? state.min;
        return {
          'aria-valuenow': value,
          'aria-valuemin': state.min,
          'aria-valuemax': state.max,
          'aria-valuetext': state.getAriaValueText?.(value, index) ?? String(value),
          'aria-orientation': state.orientation,
          'aria-disabled': state.disabled ? 'true' : undefined,
          tabIndex: state.disabled ? undefined : 0,
          'data-index': index,
          ...flags(state),
        };
      },
      on: {
        pointerdown: (event, ctx) => ctx.api.thumbPress(ctx.el, event, ctx.props.index),
        keydown: (event, ctx) => ctx.api.keydown(event, ctx.props.index),
        focus: (_event, ctx) => ctx.store.set({ focusedIndex: ctx.props.index }),
        blur: (_event, ctx) => ctx.store.set({ focusedIndex: null }),
      },
      // Painted in `bind`: the thumb moves without waiting for its render.
      bind: (el, ctx) => {
        const thumbs = ctx.api.thumbs;
        const index = () => ctx.props.index;
        const at = index();
        thumbs.set(at, el);
        const stop = paintVars(el, ctx.store, state => ({
          '--slider-thumb-position': `${percentOf(state.value[index()] ?? state.min, state)}%`,
        }));
        return () => {
          stop();
          if (thumbs.get(at) === el) thumbs.delete(at);
        };
      },
    },
    marker: {
      role: 'presentation',
      props: slotProps<{ value: number }>({ value: true }),
      attrs: (state, view) => ({ 'data-value': view.props.value, ...flags(state) }),
      on: {
        pointerdown: (event, ctx) => ctx.api.markerPress(ctx.el, event, ctx.props.value),
      },
      bind: (el, ctx) =>
        paintVars(el, ctx.store, state => ({
          '--slider-marker-position': `${percentOf(ctx.props.value, state)}%`,
        })),
    },
    'hidden-input': {
      props: slotProps<{ index: number }>({ index: true }),
      attrs: (state, view) => ({
        type: 'hidden',
        value: String(state.value[view.props.index] ?? state.min),
      }),
    },
  },
});
