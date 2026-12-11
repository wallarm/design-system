// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  createChange,
  createLasso,
  definePrimitive,
  type LassoDraft,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface PhotosState {
  selected: string[];
  lasso: LassoDraft | null;
}

export interface PhotosOptions {
  locked: string[];
}

/**
 * UI SDK's `lasso-photos` example: a grid of photos selected by a rectangle; locked photos are
 * never selected, and screen readers hear "N photos selected".
 */
export const photos = definePrimitive({
  name: 'photos',
  options: { locked: 'list' },
  state: (_options: PhotosOptions): PhotosState => ({ selected: [], lasso: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      lasso: createLasso<PhotosState>(ctx, {
        draft: 'lasso',
        selected: () => ctx.store.get().selected,
        set: (keys, details) => change('selected', keys, details),
        selectable: key => !ctx.options().locked.includes(key),
        message: count => `${count} ${count === 1 ? 'photo' : 'photos'} selected`,
      }),
    };
  },
  slots: {
    root: {
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.lasso.pointerdown(event, el);
        },
      },
    },
    photo: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => ({
        'data-selected': state.selected.includes(props.value) ? '' : undefined,
      }),
      // UI SDK paints `data-lassoed` in the photo's `live`.
      bind: (el, { api, props }) => api.lasso.bindItem(el, props.value),
    },
    lasso: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
  },
});

export const {
  Root: Photos,
  Photo: PhotosPhoto,
  Lasso: PhotosLasso,
} = createParts(photos, { root: 'div', photo: 'div', lasso: 'div' });
