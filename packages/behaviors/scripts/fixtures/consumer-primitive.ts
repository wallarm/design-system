// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A consumer that ships its own primitive, as the build-a-component guide builds it.
// `check:packed` emits its declarations from the packed package: an inferred type
// must name only what `@wallarm-org/behaviors` exports, or tsc stops with TS2742.

import type { ComponentProps } from 'react';

import {
  type ChangeDetails,
  type ChangeSource,
  createChange,
  createRovingFocus,
  definePrimitive,
  dispatch,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts, type SliderRoot, type TreeRoot } from '@wallarm-org/behaviors/react';

export type RatingReason = 'item-press' | 'list-navigation';

export interface RatingOptions {
  /** The rating, 1 to the number of stars; 0 for none. */
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

export interface RatingState {
  value: number;
  /** The star holding the tab stop. */
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

/** A star rating: an APG radio group of stars, one tab stop, selection follows focus. */
export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both', // APG radio group: all four arrows
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false, // Tab comes back to the checked star
    });
    return {
      roving,
      // An agent may send any number: only an enabled star's is a rating.
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});

export const RatingParts = createParts(rating, { root: 'div', star: 'button' });

// A wrapper forwards a test id it may not have, as the guide's `Rating` does:
// under `exactOptionalPropertyTypes` a part's `data-testid` must take `undefined`.
export const starProps = (testId?: string): ComponentProps<typeof RatingParts.Star> => ({
  value: '1',
  'data-testid': testId,
});

// A wrapper forwards its own optional props to a shipped root's options: they take `undefined`.
export const sliderRootProps = (value?: number[]): ComponentProps<typeof SliderRoot> => ({
  value,
  onValueCommit: undefined,
});
export const treeRootProps = (checked?: string[]): ComponentProps<typeof TreeRoot> => ({
  checked,
  defaultExpanded: undefined,
});

// A slot's `press` may have no event, so the kernel's callbacks take `undefined` too.
export const select = (ctx: { options(): unknown }, value: string, event?: Event): boolean =>
  dispatch(ctx, 'onSelect', value, { reason: 'item-press', event });

/** A caller's details declared as an interface, forwarded whole to `change`. */
export interface ForwardedChange {
  reason: 'imperative';
  event?: Event | undefined;
  source?: ChangeSource | undefined;
}

export const forwarding = definePrimitive({
  name: 'forwarding',
  state: (_options: { value?: number }) => ({ value: 0 }),
  api: ctx => {
    const change = createChange(ctx);
    return { set: (value: number, details: ForwardedChange) => change('value', value, details) };
  },
  slots: { root: {} },
});
