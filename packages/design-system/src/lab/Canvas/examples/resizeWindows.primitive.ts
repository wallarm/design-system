// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface DesktopState {
  windows: Record<string, ResizeBox>;
  draft: ResizeDraft | null;
}

export const titles: Record<string, string> = { mail: 'Mail', notes: 'Notes' };

/**
 * UI SDK's `resize-windows` example: two windows on a screen scaled to 75% (`scale`), moved by
 * dragging and resized by their corner, at least 100 × 60, inside the screen. Notes is locked.
 * Maximize and Grow call `resizeTo` and `resizeBy`; the announcements say "Mail moved." or
 * "Mail is w by h.".
 */
export const desktop = definePrimitive({
  name: 'desktop',
  state: (): DesktopState => ({
    windows: {
      mail: { x: 20, y: 20, width: 160, height: 100 },
      notes: { x: 200, y: 100, width: 140, height: 100 },
    },
    draft: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    const resize = createResize<DesktopState>(ctx, {
      boxes: state => state.windows,
      draft: 'draft',
      set: (value, details) => change('windows', value, details),
      min: () => ({ width: 100, height: 60 }),
      bounds: () => ({ left: 0, top: 0, right: 360, bottom: 220 }),
      scale: () => 0.75,
      disabled: key => key === 'notes',
      label: key => titles[key],
      message: ({ label, handle, box }) =>
        handle === 'move' ? `${label} moved.` : `${label} is ${box.width} by ${box.height}.`,
    });
    return {
      resize,
      act(action: string) {
        if (action === 'maximize') resize.resizeTo('mail', { x: 0, y: 0, width: 360, height: 220 });
        else if (action === 'grow') resize.resizeBy('mail', 'se', 40, 40);
      },
    };
  },
  slots: {
    root: {},
    // UI SDK sets the scale in `attrs().style`; our attrs carry no style, so it is painted here.
    screen: {
      bind: el => {
        el.style.transform = 'scale(0.75)';
      },
    },
    window: {
      role: 'group',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => ({
        'aria-label': titles[props.value],
        'aria-disabled': props.value === 'notes' ? 'true' : undefined,
        'data-resizing': api.resize.dragging(state, props.value),
      }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.value, 'move', el),
      },
      bind: (el, { api, props }) => api.resize.bindStyle(el, props.value),
    },
    // Mail's size as it shows now, draft included (UI SDK reads it in the root's `state`).
    hint: {
      bind: (el, { api, store }) => {
        const paint = () => {
          const mail = api.resize.box(store.get(), 'mail');
          if (mail) el.textContent = `${Math.round(mail.width)} × ${Math.round(mail.height)}`;
        };
        paint();
        return store.subscribe(paint);
      },
    },
    corner: {
      props: slotProps<{ box: string }>({ box: true }),
      attrs: (_state, { api }) => api.resize.handleAttrs('se'),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.box, 'se', el),
      },
      // UI SDK sets the cursor and touch-action in `handleAttrs().style`; our attrs carry no style.
      bind: (el, { api }) => api.resize.bindHandle(el, 'se'),
    },
    action: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ({ api, props }) => api.act(props.value),
    },
  },
});

export const {
  Root: Desktop,
  Screen: DesktopScreen,
  Window: DesktopWindow,
  Hint: DesktopHint,
  Corner: DesktopCorner,
  Action: DesktopAction,
} = createParts(desktop, {
  root: 'div',
  screen: 'div',
  window: 'div',
  hint: 'span',
  corner: 'div',
  action: 'button',
});
