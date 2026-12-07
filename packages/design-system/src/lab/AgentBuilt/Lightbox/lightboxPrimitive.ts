import {
  type ChangeDetails,
  createChange,
  type DialogReason,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export interface LightboxItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
}

// The dialog's close reasons come through as they are; 'keyboard' is the arrows in the viewer.
export type LightboxReason = 'previous-press' | 'next-press' | 'keyboard' | DialogReason;

export interface LightboxOptions {
  items: LightboxItem[];
  /** The open image's id, or null while the viewer is closed. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?:
    | ((value: string | null, details: ChangeDetails<LightboxReason>) => void)
    | undefined;
}

export interface LightboxState {
  value: string | null;
  items: LightboxItem[];
  /** The last image shown: its thumbnail takes focus back on close. */
  last: string | null;
}

const indexOf = (state: LightboxState) => state.items.findIndex(item => item.id === state.value);

export const currentItem = (state: LightboxState) => state.items[indexOf(state)];

/** Thumbnails that open a modal image viewer; the value is the open image's id. */
export const lightbox = definePrimitive({
  name: 'lightbox',
  state: (options: LightboxOptions): LightboxState => {
    const value = options.value ?? options.defaultValue ?? null;
    return { value, items: options.items, last: value };
  },
  sync: options => ({ items: options.items }),
  options: { value: 'key', items: 'value' },
  api: ctx => {
    const change = createChange(ctx);
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { value, last } = ctx.store.get();
        if (value !== null && value !== last) ctx.store.set({ last: value });
      }),
    );
    const show = (
      id: string | null,
      reason: LightboxReason,
      event?: Event,
      source?: ChangeDetails['source'],
    ) => {
      if (id !== null && !ctx.store.get().items.some(item => item.id === id)) return false;
      return change('value', id, { reason, event, source });
    };
    const step = (by: 1 | -1, reason: LightboxReason, event?: Event) => {
      const state = ctx.store.get();
      const at = indexOf(state);
      if (at < 0) return false;
      const n = state.items.length;
      const to = state.items[(at + by + n) % n];
      return to ? show(to.id, reason, event) : false;
    };
    const thumbnail = () => {
      const { last } = ctx.store.get();
      for (const part of ctx.parts()) {
        if (part.slot === 'thumbnail' && part.key === last) return part.el;
      }
      return null;
    };
    return { show, step, thumbnail };
  },
  agent: {
    actions: {
      setValue: (api, id: string) => api.show(id, 'imperative'),
      next: api => api.step(1, 'imperative'),
      previous: api => api.step(-1, 'imperative'),
    },
    items: (_api, state) => state.items.map(item => ({ value: item.id, label: item.alt })),
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({ 'data-state': state.value === null ? 'closed' : 'open' }),
    },
    thumbnail: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-haspopup': 'dialog',
        'data-state': state.value === view.key ? 'open' : 'closed',
      }),
      press: (ctx, event) => ctx.api.show(String(ctx.key), 'item-press', event),
    },
    viewer: {
      on: {
        keydown: (event, ctx) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const rtl = getComputedStyle(ctx.el).direction === 'rtl';
          const forward = (event.key === 'ArrowRight') !== rtl;
          event.preventDefault();
          ctx.api.step(forward ? 1 : -1, 'keyboard', event);
        },
      },
    },
    image: {
      present: state => state.value !== null,
      attrs: state => {
        const item = currentItem(state);
        return { src: item?.src, alt: item?.alt ?? '' };
      },
    },
    counter: {
      attrs: () => ({ 'aria-live': 'polite', 'aria-atomic': 'true' }),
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
  },
});
