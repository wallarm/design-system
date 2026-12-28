import {
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export type KnobReason = 'drag' | 'step-key' | 'imperative';

export interface KnobOptions {
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number, details: ChangeDetails<KnobReason>) => void) | undefined;
  /** Defaults to 0. */
  min?: number | undefined;
  /** Defaults to 100. */
  max?: number | undefined;
  /** Values snap to it from `min`. Defaults to 1. */
  step?: number | undefined;
  /** What Page Up and Page Down move by. Defaults to 10 steps. */
  largeStep?: number | undefined;
  /** `vertical`: up raises the value; `circular`: follow the pointer around the dial. Defaults to vertical. */
  dragMode?: 'vertical' | 'circular' | undefined;
  disabled?: boolean | undefined;
  /** The dial's `aria-valuetext` and value label. Defaults to the number. */
  getValueText?: ((value: number) => string) | undefined;
}

export interface KnobState {
  value: number;
  min: number;
  max: number;
  step: number;
  largeStep: number;
  dragMode: 'vertical' | 'circular';
  disabled: boolean;
  dragging: boolean;
  getValueText: KnobOptions['getValueText'];
}

/** The dial's sweep, in degrees, centered on 12 o'clock. */
export const KNOB_SWEEP = 270;
/** Pixels of vertical drag that cross the whole range. */
const DRAG_DISTANCE = 200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const snapKnob = (
  value: number,
  { min, max, step }: Pick<KnobState, 'min' | 'max' | 'step'>,
) => {
  const snapped = min + Math.round((clamp(value, min, max) - min) / step) * step;
  // Floating steps (0.1) round to the precision of the step and min.
  const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;
  const digits = Math.max(decimals(step), decimals(min));
  return clamp(Number(snapped.toFixed(digits)), min, max);
};

export const knobAngle = (value: number, { min, max }: Pick<KnobState, 'min' | 'max'>) =>
  max === min ? -KNOB_SWEEP / 2 : ((value - min) / (max - min)) * KNOB_SWEEP - KNOB_SWEEP / 2;

export const knobValueText = (state: KnobState) =>
  state.getValueText ? state.getValueText(state.value) : String(state.value);

/** Angle of a point around a center, clockwise from 12 o'clock. */
const angleAt = (x: number, y: number, cx: number, cy: number) =>
  (Math.atan2(x - cx, cy - y) * 180) / Math.PI;

/** A rotary dial: an APG slider whose value is set by dragging or the arrow keys. */
export const knob = definePrimitive({
  name: 'knob',
  state: (options: KnobOptions): KnobState => {
    const min = options.min ?? 0;
    const max = options.max ?? 100;
    const step = options.step ?? 1;
    return {
      value: snapKnob(options.value ?? options.defaultValue ?? min, { min, max, step }),
      min,
      max,
      step,
      largeStep: options.largeStep ?? step * 10,
      dragMode: options.dragMode ?? 'vertical',
      disabled: options.disabled ?? false,
      dragging: false,
      getValueText: options.getValueText,
    };
  },
  sync: options => {
    const min = options.min ?? 0;
    const step = options.step ?? 1;
    return {
      min,
      max: options.max ?? 100,
      step,
      largeStep: options.largeStep ?? step * 10,
      dragMode: options.dragMode ?? 'vertical',
      disabled: options.disabled ?? false,
      getValueText: options.getValueText,
    };
  },
  options: {
    value: 'number',
    min: 'number',
    max: 'number',
    step: 'number',
    largeStep: 'number',
    dragMode: 'string',
    disabled: 'boolean',
    getValueText: 'callback',
  },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const set = (value: number, reason: KnobReason = 'imperative', event?: Event) => {
      const state = ctx.store.get();
      if (!Number.isFinite(value)) return false;
      return change('value', snapKnob(value, state), { reason, event });
    };
    const keydown = (event: KeyboardEvent, el: HTMLElement) => {
      const state = ctx.store.get();
      if (state.disabled) return;
      const rtl = getComputedStyle(el).direction === 'rtl';
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = rtl ? 'ArrowRight' : 'ArrowLeft';
      const next =
        event.key === 'ArrowUp' || event.key === forward
          ? state.value + state.step
          : event.key === 'ArrowDown' || event.key === back
            ? state.value - state.step
            : event.key === 'PageUp'
              ? state.value + state.largeStep
              : event.key === 'PageDown'
                ? state.value - state.largeStep
                : event.key === 'Home'
                  ? state.min
                  : event.key === 'End'
                    ? state.max
                    : undefined;
      if (next === undefined) return;
      event.preventDefault();
      set(next, 'step-key', event);
    };
    const pointerdown = (event: PointerEvent, el: HTMLElement) => {
      if (ctx.store.get().disabled || !drags.accepts(event)) return;
      event.preventDefault();
      el.focus();
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      // Unsnapped value, so slow drags still add up to a step.
      let raw = ctx.store.get().value;
      let angle = angleAt(event.clientX, event.clientY, cx, cy);
      ctx.store.set({ dragging: true });
      drags.start(el, event, {
        onMove: ({ x, y, movementY, event: move }) => {
          const state = ctx.store.get();
          const range = state.max - state.min;
          if (state.dragMode === 'circular') {
            const next = angleAt(x, y, cx, cy);
            // Unwrap across 6 o'clock, where atan2 jumps by 360.
            const delta = ((next - angle + 540) % 360) - 180;
            angle = next;
            raw = clamp(raw + (delta / KNOB_SWEEP) * range, state.min, state.max);
          } else {
            // Shift drags four times finer, for a wide range like 0 to 600.
            const distance = move.shiftKey ? DRAG_DISTANCE * 4 : DRAG_DISTANCE;
            raw = clamp(raw - (movementY / distance) * range, state.min, state.max);
          }
          set(raw, 'drag', move);
        },
        onEnd: () => ctx.store.set({ dragging: false }),
      });
    };
    return { set, keydown, pointerdown };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => ({
        tabIndex: state.disabled ? -1 : 0,
        'aria-valuemin': state.min,
        'aria-valuemax': state.max,
        'aria-valuenow': state.value,
        'aria-valuetext': knobValueText(state),
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-dragging': state.dragging ? '' : undefined,
        style: { '--knob-angle': `${knobAngle(state.value, state)}deg` },
      }),
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event, ctx.el),
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
      },
    },
    tick: {
      role: 'presentation',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-hidden': true,
        'data-value': view.key,
        'data-state': Number(view.key) <= state.value ? 'on' : 'off',
        style: { '--knob-tick-angle': `${knobAngle(Number(view.key), state)}deg` },
      }),
    },
    indicator: {},
    value: {},
  },
});
