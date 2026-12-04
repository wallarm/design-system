// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A consumer that ships its own primitive, as the build-a-component guide builds it.
// `check:packed` emits its declarations from the packed package: an inferred type
// must name only what `@wallarm-org/behaviors` exports, or tsc stops with TS2742.
import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export type RatingReason = 'item-press' | 'list-navigation';

export interface RatingOptions {
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

interface RatingState {
  value: number;
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  controlled: ['value'],
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    return {
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        !ctx.store.get().disabled && change('value', value, { reason, event }),
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => 'both',
        loop: () => true,
        preferred: state => starOf(state.value),
      }),
    };
  },
  slots: {
    root: { role: 'radiogroup' },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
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
    },
  },
});

export const RatingParts = createParts(rating, { root: 'div', star: 'button' });
