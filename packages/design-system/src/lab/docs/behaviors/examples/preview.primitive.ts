// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import {
  type ChangeDetails,
  createChange,
  createPreview,
  createRovingFocus,
  definePrimitive,
  type PreviewReason,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface PreviewPickerState {
  value: string;
  preview: string | null;
  /** The option holding the tab stop. */
  stop: string | null;
}

export interface PreviewPickerOptions {
  defaultValue: string;
  onValueChange?: (value: string, details: ChangeDetails<'item-press'>) => void;
  /** The option being tried, or `null`: the page renders `preview ?? value`. */
  onPreviewChange?: (preview: string | null, details: ChangeDetails<PreviewReason>) => void;
}

/**
 * UI SDK's `preview` example: a radio group whose arrows, and a pointer sliding over it, show an
 * option before it's chosen. An agent can show one too, and a person keeps it.
 */
export const previewPicker = definePrimitive({
  name: 'preview-picker',
  controlled: ['value', 'preview'],
  options: { defaultValue: 'string', value: 'string', preview: 'string' },
  state: (options: PreviewPickerOptions): PreviewPickerState => ({
    value: options.defaultValue,
    preview: null,
    stop: options.defaultValue,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => 'both',
        loop: () => true,
        preferred: state => state.value,
        remember: false,
      }),
      preview: createPreview<PreviewPickerState>(ctx, {
        key: 'preview',
        slot: 'option',
        value: () => ctx.store.get().value,
        set: (value, details) => change('preview', value, details),
        choose: (key, details) => change('value', key, details),
        label: key =>
          [...ctx.parts()].find(part => part.slot === 'option' && part.key === key)?.el
            .textContent ?? key,
      }),
    };
  },
  agent: {
    actions: {
      preview: ({ preview, roving }, value: string | null) => {
        const options = roving.keys();
        if (value !== null && !options.includes(value)) {
          throw new Error(`There is no option "${value}". Preview one of: ${options.join(', ')}.`);
        }
        return preview.show(value);
      },
    },
  },
  slots: {
    root: {
      role: 'radiogroup',
      on: {
        focusout: (event, { el, api }) => {
          const { relatedTarget } = event;
          if (
            api.preview.dragging() ||
            (relatedTarget instanceof Node && el.contains(relatedTarget))
          ) {
            return;
          }
          api.preview.clear({ reason: 'focus-out', event });
        },
      },
    },
    option: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { key, api }) => ({
        type: 'button',
        'aria-checked': state.value === key,
        'data-previewing': state.preview === key ? '' : undefined,
        tabIndex: api.roving.tabIndex(state.stop, String(key)),
      }),
      // A screen reader's click, which comes with no pointer; `pointerdown` follows the others.
      press: ({ api, key }, event) => {
        if (event?.detail === 0) api.preview.choose(String(key), { event });
      },
      on: {
        pointerdown: (event, { el, api, key }) => {
          // The slide prevents the press's own focus, so arrows would start from somewhere else.
          if (event.button === 0) el.focus({ preventScroll: true });
          api.preview.pointerdown(event, String(key), el.parentElement ?? el);
        },
        keydown: (event, { api, key }) => {
          if (api.preview.keydown(event, String(key))) return;
          const moved = api.roving.keydown(event);
          if (moved) api.preview.show(moved, { reason: 'list-navigation', event });
        },
      },
      bind: (el, { api, key }) => api.roving.register(String(key), el, { disabled: false }),
    },
  },
});

export const { Root: PreviewPicker, Option: PreviewPickerOption } = createParts(previewPicker, {
  root: 'div',
  option: 'button',
});
