import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createSelection,
  definePrimitive,
  labelOf,
  slotProps,
} from '@wallarm-org/behaviors';

// Chip values can't take it: a key no chip has.
const CLEAR = '\u001fclear';

export type ChoiceChipsReason = 'item-press' | 'clear-press';

export interface ChoiceChipsOptions {
  /** The selected chip ids. */
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  onValueChange?:
    | ((value: string[], details: ChangeDetails<ChoiceChipsReason>) => void)
    | undefined;
}

export interface ChoiceChipsState {
  value: string[];
  /** The chip holding the tab stop. */
  stop: string | null;
}

/**
 * Filter chips: an APG toolbar of toggle buttons (`aria-pressed`), any set selected, and a clear
 * button that shows while something is selected. One tab stop; arrows, Home and End move over all.
 * A toolbar rather than a toggle group, since the clear button isn't a toggle.
 */
export const choiceChips = definePrimitive({
  name: 'choice-chips',
  state: (options: ChoiceChipsOptions): ChoiceChipsState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
  }),
  options: { value: 'list' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'horizontal',
      loop: () => true,
    });
    const selection = createSelection(ctx, { key: 'value', mode: () => 'multiple' });
    const chips = () => [...ctx.parts()].filter(part => part.slot === 'chip');
    return {
      roving,
      selection,
      chips,
      clear: (event?: Event) => change('value', [], { reason: 'clear-press', event }),
    };
  },
  agent: {
    actions: {
      setValue: (api, ids: string[]) => api.selection.set(ids),
      clear: api => api.clear(),
    },
    items: api => api.chips().map(part => ({ value: part.key, label: labelOf(part.el) })),
    closed: true,
  },
  slots: {
    root: { role: 'toolbar', attrs: () => ({ 'aria-orientation': 'horizontal' }) },
    chip: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const on = state.value.includes(String(view.key));
        return {
          type: 'button',
          'aria-pressed': on,
          'data-state': on ? 'on' : 'off',
          tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        };
      },
      press: (ctx, event) => ctx.api.selection.press(String(ctx.key), event),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
    count: {},
    clear: {
      role: 'button',
      focus: 'roving',
      present: state => state.value.length > 0,
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: view.api.roving.tabIndex(state.stop, CLEAR),
      }),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => ctx.api.roving.register(CLEAR, el, { disabled: false }),
      press: (ctx, event) => {
        ctx.api.clear(event);
      },
    },
  },
});
