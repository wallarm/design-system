import {
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  isComposing,
} from '@wallarm-org/behaviors';

import { clampColor, type Hsva, parseHex, toHex, toRgb } from './color';

/** The slider's own reasons, which the hue and alpha sliders forward, plus the hex field's commit. */
export type ColorPickerReason =
  | 'drag'
  | 'track-press'
  | 'step-key'
  | 'input-commit'
  | 'reset'
  | 'imperative';

export interface ColorPickerOptions {
  /** A hex color: `#rrggbb`, or `#rrggbbaa` when it isn't opaque. */
  value?: string | undefined;
  /** Defaults to `#000000`. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: ChangeDetails<ColorPickerReason>) => void) | undefined;
  disabled?: boolean | undefined;
}

export interface ColorPickerState {
  value: string;
  /** The last color set here; it keeps hue and saturation that the hex value loses at black or gray. */
  color: Hsva;
  /** The hex field's text while someone types in it. */
  draft: string | null;
  disabled: boolean;
  dragging: boolean;
}

const BLACK: Hsva = { h: 0, s: 0, v: 0, a: 1 };

/** The color `state.value` holds, through the last color set while it still matches the value. */
export const colorOf = (state: ColorPickerState): Hsva =>
  toHex(state.color) === parseAndFormat(state.value)
    ? state.color
    : (parseHex(state.value) ?? BLACK);

const parseAndFormat = (value: string) => {
  const color = parseHex(value);
  return color ? toHex(color) : value;
};

const round = (n: number) => Math.round(n);

export const colorPicker = definePrimitive({
  name: 'color-picker',
  state: (options: ColorPickerOptions): ColorPickerState => {
    const value = options.value ?? options.defaultValue ?? '#000000';
    return {
      value,
      color: parseHex(value) ?? BLACK,
      draft: null,
      disabled: false,
      dragging: false,
    };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'string', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const current = () => colorOf(ctx.store.get());
    const set = (patch: Partial<Hsva>, reason: ColorPickerReason, event?: Event) => {
      if (ctx.store.get().disabled) return false;
      const color = clampColor({ ...current(), ...patch });
      ctx.store.set({ color });
      return change('value', toHex(color), { reason, event });
    };
    const thumb = () => [...ctx.parts()].find(part => part.slot === 'area-thumb')?.el;
    const fromPoint = (
      area: HTMLElement,
      x: number,
      y: number,
      reason: ColorPickerReason,
      event: Event,
    ) => {
      const rect = area.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      set(
        {
          s: ((x - rect.left) / rect.width) * 100,
          v: (1 - (y - rect.top) / rect.height) * 100,
        },
        reason,
        event,
      );
    };
    return {
      current,
      set,
      setValue: (value: string, reason: ColorPickerReason = 'imperative', event?: Event) => {
        const color = parseHex(value);
        return color ? set(color, reason, event) : false;
      },
      areaPress: (area: HTMLElement, event: PointerEvent) => {
        if (ctx.store.get().disabled || !drags.accepts(event)) return;
        event.preventDefault();
        thumb()?.focus();
        fromPoint(area, event.clientX, event.clientY, 'track-press', event);
        ctx.store.set({ dragging: true });
        drags.start(area, event, {
          onMove: sample => fromPoint(area, sample.x, sample.y, 'drag', sample.event),
          onEnd: () => ctx.store.set({ dragging: false }),
        });
      },
      areaKeydown: (event: KeyboardEvent) => {
        const { s, v } = current();
        const step = event.shiftKey ? 10 : 1;
        const patch: Partial<Hsva> | undefined = {
          ArrowRight: { s: round(s) + step },
          ArrowLeft: { s: round(s) - step },
          ArrowUp: { v: round(v) + step },
          ArrowDown: { v: round(v) - step },
          PageUp: { v: round(v) + 10 },
          PageDown: { v: round(v) - 10 },
          Home: { s: 0 },
          End: { s: 100 },
        }[event.key];
        if (!patch) return;
        event.preventDefault();
        set(patch, 'step-key', event);
      },
      commitDraft: (event: Event) => {
        const { draft } = ctx.store.get();
        if (draft === null) return;
        const color = parseHex(draft);
        ctx.store.set({ draft: null });
        // A hex without alpha keeps the current alpha, as typing `ff0000` into a half-transparent color should.
        if (color) {
          set(
            draft.replace('#', '').length % 4 === 0 ? color : { ...color, a: current().a },
            'input-commit',
            event,
          );
        }
      },
    };
  },
  agent: { actions: { setValue: (api, value: string) => api.setValue(value) } },
  slots: {
    root: {
      role: 'group',
      attrs: state => {
        const color = colorOf(state);
        const [r, g, b] = toRgb(color);
        return {
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': state.dragging ? '' : undefined,
          style: {
            '--color-picker-hue': `hsl(${round(color.h)} 100% 50%)`,
            '--color-picker-solid': `rgb(${r} ${g} ${b})`,
            '--color-picker-color': `rgb(${r} ${g} ${b} / ${color.a})`,
            // The spectrum itself: colors no design token holds.
            '--color-picker-black': '#000',
            '--color-picker-white': '#fff',
            '--color-picker-hues':
              'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
            // What shows through a translucent color: two surface tokens.
            '--color-picker-checker':
              'repeating-conic-gradient(var(--color-bg-surface-4) 0 25%, var(--color-bg-surface-1) 0 50%)',
          },
        };
      },
    },
    // The color as it is now; the hex field says it in words.
    swatch: { attrs: () => ({ 'aria-hidden': true }) },
    area: {
      attrs: state => ({ 'data-disabled': state.disabled ? '' : undefined }),
      on: { pointerdown: (event, { api, el }) => api.areaPress(el, event) },
    },
    'area-thumb': {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => {
        const { s, v } = colorOf(state);
        return {
          tabIndex: state.disabled ? -1 : 0,
          'aria-disabled': state.disabled || undefined,
          'aria-roledescription': '2D slider',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': round(s),
          'aria-valuetext': `Saturation ${round(s)}%, brightness ${round(v)}%`,
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': state.dragging ? '' : undefined,
          style: { '--color-picker-x': `${s}%`, '--color-picker-y': `${100 - v}%` },
        };
      },
      on: { keydown: (event, { api, store }) => !store.get().disabled && api.areaKeydown(event) },
    },
    'hex-input': {
      role: 'textbox',
      focus: 'native',
      attrs: state => ({
        type: 'text',
        spellCheck: false,
        autoComplete: 'off',
        disabled: state.disabled || undefined,
        'aria-disabled': state.disabled || undefined,
        value: state.draft ?? toHex(colorOf(state)),
      }),
      on: {
        input: (event, { store }) => {
          if (event.target instanceof HTMLInputElement) store.set({ draft: event.target.value });
        },
        keydown: (event, { api, store }) => {
          if (isComposing(event)) return;
          if (event.key === 'Enter') api.commitDraft(event);
          if (event.key === 'Escape' && store.get().draft !== null) store.set({ draft: null });
        },
        blur: (event, { api }) => api.commitDraft(event),
      },
    },
  },
});
