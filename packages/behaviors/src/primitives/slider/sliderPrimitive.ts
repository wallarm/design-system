import {
  type BindDragOptions,
  createDragSession,
  swallowNextClick,
} from '../../behaviors/drag-and-drop/drag';
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createCommit } from '../../kernel/dispatch';
import type { ChangeDetails, CommitDetails, Store } from '../../kernel/types';
import {
  closestThumb,
  fractionAlong,
  keyTarget,
  maxOnGrid,
  movableThumb,
  moveThumb,
  percentOf,
  type SliderRange,
  snapToStep,
  thumbBounds,
} from './sliderValues';

/** @stable */
export type SliderReason =
  | 'drag'
  | 'track-press'
  | 'step-key'
  | 'input-commit'
  | 'reset'
  | 'imperative';

/**
 * What `onValueCommit` gets besides the value: `thumb` is the index of the thumb that moved.
 * @stable
 */
export interface SliderCommitDetails extends CommitDetails<SliderReason> {
  thumb: number;
}

/** @experimental */
export interface SliderOptions {
  /** One value per thumb (`number[]`, even for one thumb), sorted. */
  value?: number[];
  /** Defaults to `[min]`, one thumb: one value per thumb, so two thumbs need two. */
  defaultValue?: number[];
  /** On every value a press, drag or key asks for; `details.cancel()` keeps the current value. */
  onValueChange?: (value: number[], details: ChangeDetails<SliderReason>) => void;
  /**
   * When a gesture ends: on release, and after every handled keydown, even one that changed
   * nothing (as Ark). Gets the value the gesture asked for last. Escape mid-drag commits nothing
   * (`cancelDragOnEscape`).
   */
  onValueCommit?: (value: number[], details: SliderCommitDetails) => void;
  /** Defaults to 0. */
  min?: number;
  /** Defaults to 100. */
  max?: number;
  /** Values snap to it from `min`, half-way rounding up. Defaults to 1. */
  step?: number;
  /**
   * What Shift+Arrow and Page Up/Down move by, landing on its own grid from `min` (as Ark): 49
   * Page Down is 40. Defaults to 10 steps.
   */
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
  /**
   * Escape mid-drag puts the value from before the drag back, commits nothing and goes no further
   * (UI SDK). `false` leaves Escape alone: the drag goes on and the key reaches the page (Ark).
   * Defaults to true.
   */
  cancelDragOnEscape?: boolean;
}

/** @experimental */
export interface SliderState {
  value: number[];
  min: number;
  max: number;
  step: number;
  orientation: 'horizontal' | 'vertical';
  disabled: boolean;
  /** Inside a disabled `<fieldset>`. */
  fieldsetDisabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  getAriaValueText: ((value: number, index: number) => string) | undefined;
  /** How many steps apart neighbouring thumbs stay. */
  minStepsBetweenThumbs: number;
  /** A pointer gesture is running (for the value bubble). */
  dragging: boolean;
  /** The thumb holding focus, or `null`. */
  focusedIndex: number | null;
}

type SliderStore = Store<SliderState>;

const present = (flag: unknown) => (flag ? '' : undefined);
const isOff = (state: SliderState) => state.disabled || state.fieldsetDisabled;
const locked = (state: SliderState) => isOff(state) || state.readOnly;
const flags = (state: SliderState) => ({
  'data-orientation': state.orientation,
  'data-disabled': present(isOff(state)),
  'data-dragging': present(state.dragging),
});

const ariaRange = (state: SliderState, index: number) => {
  const gap = state.step * state.minStepsBetweenThumbs;
  const before = state.value[index - 1];
  const after = state.value[index + 1];
  return {
    'aria-valuemin': before === undefined ? state.min : before + gap,
    'aria-valuemax': after === undefined ? state.max : after - gap,
  };
};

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
    for (const [name, value] of Object.entries(paint(store.get()))) {
      el.style.setProperty(name, value);
    }
  };
  run();
  return store.subscribe(run);
}

/**
 * Slider (as Ark/zag, measured in Task 1): `role="slider"` thumbs in a control. A track press jumps
 * the closest thumb (a tie to the higher one) and drags it; a thumb press drags it from where it
 * was grabbed; thumbs never cross. LTR only, like the DS. Position: `--slider-thumb-position`
 * on each thumb, `--slider-range-start`/`--slider-range-end` on the range, `--slider-marker-position`
 * on each marker (inside a `SliderMarkerGroup`), as percentages along the control. The root has no role: give a named one
 * `role="group"` yourself, and each thumb its own `aria-label`. Each `SliderThumb` takes the
 * `index` of its value, the first when it has none. Only the arrows along the orientation step
 * (as Ark), so `checkPattern(el, 'slider')` on a horizontal one takes
 * `exempt: ['ArrowUp should', 'ArrowDown should']`, and `checkComponent` no `keys` (LTR only).
 * @experimental
 */
export const slider = definePrimitive({
  name: 'slider',
  commits: ['value'],
  state: (options: SliderOptions): SliderState => ({
    value: options.value ?? options.defaultValue ?? [options.min ?? 0],
    min: 0,
    max: 100,
    step: 1,
    orientation: 'horizontal',
    disabled: false,
    fieldsetDisabled: false,
    readOnly: false,
    invalid: false,
    getAriaValueText: undefined,
    minStepsBetweenThumbs: 0,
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
    minStepsBetweenThumbs: options.minStepsBetweenThumbs ?? 0,
  }),
  controlled: ['value'],
  options: {
    onValueCommit: 'callback',
    largeStep: 'number',
    value: 'number',
    cancelDragOnEscape: 'boolean',
  },
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const commit = createCommit(ctx);
    // What a form reset goes back to: the first render's value (controlled or default).
    const initial = store.get().value;
    const thumbs = new Map<number, HTMLElement>();
    let control: HTMLElement | null = null;
    // Unmounting and Escape cancel the drag silently; any other cancel ends it like a release (below).
    let unmounting = false;
    // The running pointer gesture: the value before it, for Escape to put back (UI SDK 59d2e3f0).
    let gesture:
      | { start: number[]; reason: SliderReason; event: Event; pointerId: number; doc: Document }
      | undefined;
    const session = createDragSession(cleanup =>
      ctx.onConnect(() => () => {
        unmounting = true;
        cleanup();
        unmounting = false;
      }),
    );

    const range = (): SliderRange => {
      const { min, max, step, minStepsBetweenThumbs } = store.get();
      const { largeStep } = ctx.options();
      return { min, max, step, largeStep: largeStep ?? step * 10, minStepsBetweenThumbs };
    };
    const vertical = () => store.get().orientation === 'vertical';
    /**
     * The value under a pointer, unsnapped. Thumbs stay inside the control (Ark's contain
     * alignment: a press at 80 reads 81, at 30 reads 29), so the value runs along the control
     * minus a thumb, from half a thumb in at each end.
     */
    const valueAt = (event: PointerEvent, offset = { x: 0, y: 0 }) => {
      const { min, max } = store.get();
      const box = control?.getBoundingClientRect();
      if (!box) return min;
      // The layout size, as zag measures it (offsetWidth): a hovered thumb draws scaled.
      const first = thumbs.values().next().value;
      const size = first?.offsetWidth
        ? { width: first.offsetWidth, height: first.offsetHeight }
        : first?.getBoundingClientRect();
      const inset = vertical() ? (size?.height ?? 0) : (size?.width ?? 0);
      const contained = vertical()
        ? { left: box.left, width: box.width, top: box.top + inset / 2, height: box.height - inset }
        : {
            left: box.left + inset / 2,
            width: box.width - inset,
            top: box.top,
            height: box.height,
          };
      const point = { x: event.clientX - offset.x, y: event.clientY - offset.y };
      return min + fractionAlong(point, contained, vertical()) * (max - min);
    };
    // The value a gesture asked for last, accepted: what its end reports (a controlled value
    // reaches the store only on the parent's next render).
    let asked: number[] | null = null;
    const set = (next: number[], reason: SliderReason, event?: Event) => {
      if (change('value', next, { reason, event })) asked = next;
    };
    const end = (thumb: number, reason: SliderReason, event?: Event) => {
      const value = asked ?? store.get().value;
      asked = null;
      commit('value', value, { reason, event, thumb });
    };

    /**
     * Starts a pointer gesture on `index`: `target` (a track press) jumps it there first; without
     * one (a thumb press) it keeps the grab offset.
     */
    const begin = (
      el: HTMLElement,
      event: PointerEvent,
      index: number,
      target: number | undefined,
    ) => {
      const reason = target === undefined ? 'drag' : 'track-press';
      // A thumb press keeps where it grabbed, in pixels from the thumb's centre as drawn (zag
      // thumbDragOffset): a scaled (hovered) thumb draws 0.6 px off, and Ark follows that.
      const box = target === undefined ? el.getBoundingClientRect() : undefined;
      const offset = box
        ? {
            x: event.clientX - (box.left + box.width / 2),
            y: event.clientY - (box.top + box.height / 2),
          }
        : { x: 0, y: 0 };
      // A track press prevents its mousedown (zag's control does), which would focus the control's
      // ancestor; a thumb press keeps it (zag). The thumb takes focus a frame later, as zag
      // focuses it: after the press, so the browser counts it as a pointer focus (no focus ring
      // unless the keyboard was used last), and after a thumb press's mousedown focused the pressed
      // thumb, which on a stack at max is not the one that moves. The moving thumb is the
      // focused index at once.
      if (target !== undefined) event.preventDefault();
      gesture = {
        start: store.get().value,
        reason,
        event,
        pointerId: event.pointerId,
        doc: el.ownerDocument,
      };
      store.set({ dragging: true, focusedIndex: index });
      const thumb = thumbs.get(index);
      el.ownerDocument.defaultView?.requestAnimationFrame(() => thumb?.focus());
      if (target !== undefined) {
        set(moveThumb(store.get().value, index, target, range()), reason, event);
      }
      let moved = false;
      // zag ends on a contextmenu mid-drag like on a release (trackPointerMove).
      const doc = el.ownerDocument;
      const onContextMenu = () => session.cancel();
      doc.addEventListener('contextmenu', onContextMenu);
      const options: BindDragOptions = {
        // One change per pointermove whose value differs, as Ark (no coalescing).
        coalesce: false,
        // zag follows the pointer on the document without capturing it: :hover and the cursor
        // follow the pointer, and a press and release on a marker click it.
        capture: false,
        // Nor does it swallow the click after a drag: a release on a tick still clicks it, and
        // document click listeners see it.
        swallowClick: false,
        onMove: sample => {
          moved = true;
          if (gesture) gesture.reason = 'drag';
          const next = moveThumb(store.get().value, index, valueAt(sample.event, offset), range());
          set(next, 'drag', sample.event);
        },
        onEnd: (up, canceled) => {
          doc.removeEventListener('contextmenu', onContextMenu);
          const escaped = !gesture;
          gesture = undefined;
          store.set({ dragging: false });
          // zag routes pointercancel and contextmenu to its pointerup: they end like a release.
          // Only an unmount ends silently.
          if (canceled && (unmounting || escaped)) {
            asked = null;
            return;
          }
          end(index, moved ? 'drag' : reason, up);
        },
      };
      session.start(el, event, options);
    };
    /**
     * Moves one thumb, snapped and kept between its neighbours, then ends, even when nothing
     * moved (Ark `setThumbValue`). `reason` names the user action: a SliderInput commit
     * (`input-commit`) or a marker click (`track-press`).
     */
    const setThumbValue = (
      index: number,
      value: number,
      reason: 'input-commit' | 'track-press',
      event?: Event,
    ) => {
      if (locked(store.get())) return;
      set(moveThumb(store.get().value, index, value, range()), reason, event);
      end(index, reason, event);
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
        if (!accepts(event)) return;
        begin(el, event, movableThumb(store.get().value, index, maxOnGrid(range())), undefined);
      },
      setThumbValue,
      /**
       * A click on a marker, after its press moved a thumb like a track press: the nearest thumb,
       * a tie to the lower one, lands on the marker (DS SliderMarks, measured: 27 then 25).
       */
      markerClick(value: number, event: Event) {
        const values = store.get().value;
        let nearest = 0;
        values.forEach((thumb, at) => {
          if (Math.abs(thumb - value) < Math.abs((values[nearest] ?? 0) - value)) nearest = at;
        });
        setThumbValue(nearest, value, 'track-press', event);
      },
      keydown(event: KeyboardEvent, index: number) {
        const state = store.get();
        if (locked(state)) return;
        // UI SDK 59d2e3f0: Escape mid-drag puts the value back, and commits and clicks nothing,
        // and the key goes no further, so a dialog around stays open. A drag the browser cancels
        // still commits, so this isn't the drag's `cancelOnEscape`.
        if (event.key === 'Escape' && gesture && ctx.options().cancelDragOnEscape !== false) {
          event.preventDefault();
          event.stopPropagation();
          const ended = gesture;
          gesture = undefined;
          session.cancel();
          swallowNextClick(ended.doc, true, ended.pointerId);
          change('value', ended.start, { reason: ended.reason, event: ended.event });
          asked = null;
          return;
        }
        const current = state.value[index] ?? state.min;
        const bounds = thumbBounds(state.value, index, range());
        const last = state.value.length - 1;
        const target = keyTarget(
          event.key,
          event,
          current,
          bounds,
          range(),
          state.orientation,
          index > 0 ? (state.value[index - 1] ?? state.min) : state.min,
          index < last ? (state.value[index + 1] ?? state.max) : state.max,
        );
        if (target === null) return;
        event.preventDefault();
        set(moveThumb(state.value, index, target, range()), 'step-key', event);
        end(index, 'step-key', event);
      },
      /** Zag `trackFormControl`: a reset of the form around it, and a disabled fieldset. */
      bindForm(el: HTMLElement) {
        const form = el.closest('form');
        const onReset = (event: Event) => {
          // A controlled value can be a new array with the same numbers.
          if (event.defaultPrevented || String(store.get().value) === String(initial)) return;
          change('value', initial, { reason: 'reset', event });
        };
        form?.addEventListener('reset', onReset);
        const unwatchFieldsets = watchFieldsets(el, fieldsetDisabled =>
          store.set({ fieldsetDisabled }),
        );
        return () => {
          form?.removeEventListener('reset', onReset);
          unwatchFieldsets();
          store.set({ fieldsetDisabled: false });
        };
      },
      /** Sets the whole value, snapped and sorted. */
      setValue(value: number[]) {
        const next = value.map(v => snapToStep(v, range())).sort((a, b) => a - b);
        set(next, 'imperative');
        asked = null;
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: number | number[]) =>
        api.setValue(Array.isArray(value) ? value : [value]),
    },
  },
  slots: {
    root: {
      attrs: state => ({ ...flags(state), 'data-invalid': present(state.invalid) }),
      bind: (el, ctx) => ctx.api.bindForm(el),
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
      props: slotProps<{ index?: number }>({ index: 'number' }),
      attrs: (state, view) => {
        const index = view.props.index ?? 0;
        const value = state.value[index] ?? state.min;
        return {
          'aria-valuenow': value,
          // Ark (zag getRangeAtIndex): a range thumb's range stops at its neighbour.
          ...ariaRange(state, index),
          'aria-valuetext': state.getAriaValueText?.(value, index) ?? String(value),
          'aria-orientation': state.orientation,
          'aria-disabled': isOff(state) ? 'true' : undefined,
          tabIndex: isOff(state) ? undefined : 0,
          'data-index': index,
          ...flags(state),
          // Ark: only the moving thumb drags, and the focused one sits on top (its z-index).
          'data-dragging': present(state.dragging && state.focusedIndex === index),
          'data-focus': present(state.focusedIndex === index),
        };
      },
      on: {
        pointerdown: (event, ctx) => ctx.api.thumbPress(ctx.el, event, ctx.props.index ?? 0),
        keydown: (event, ctx) => ctx.api.keydown(event, ctx.props.index ?? 0),
        focus: (_event, ctx) => ctx.store.set({ focusedIndex: ctx.props.index ?? 0 }),
        blur: (_event, ctx) => ctx.store.set({ focusedIndex: null }),
      },
      // Painted in `bind`: the thumb moves without waiting for its render.
      bind: (el, ctx) => {
        const thumbs = ctx.api.thumbs;
        const index = () => ctx.props.index ?? 0;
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
    // The row the markers sit in. No role: Ark hides its group, but our markers are pressable.
    'marker-group': {
      attrs: state => ({ 'data-orientation': state.orientation }),
    },
    marker: {
      role: 'presentation',
      props: slotProps<{ value: number }>({ value: true }),
      attrs: (state, view) => {
        const value = view.props.value;
        const first = state.value[0] ?? state.min;
        const last = state.value[state.value.length - 1] ?? state.min;
        return {
          'data-value': value,
          ...flags(state),
          'data-state': value < first ? 'under-value' : value > last ? 'over-value' : 'at-value',
        };
      },
      on: {
        // A track press, wherever the marker sits (inside the control, the bubbled press is the
        // same gesture); the release on it clicks it (Ark).
        pointerdown: (event, ctx) => ctx.api.trackPress(ctx.el, event),
        click: (event, ctx) => ctx.api.markerClick(ctx.props.value, event),
      },
      bind: (el, ctx) =>
        paintVars(el, ctx.store, state => ({
          '--slider-marker-position': `${percentOf(ctx.props.value, state)}%`,
        })),
    },
    'hidden-input': {
      props: slotProps<{ index?: number }>({ index: 'number' }),
      attrs: (state, view) => ({
        type: 'hidden',
        value: String(state.value[view.props.index ?? 0] ?? state.min),
      }),
    },
  },
});
