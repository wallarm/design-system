// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createPreview,
  createRovingFocus,
  definePrimitive,
  type PreviewReason,
  slotProps,
} from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

// UI SDK's `preview` example, built on this page: the package ships `createPreview`, not a picker.
interface PreviewPickerState {
  value: string;
  preview: string | null;
  /** The option holding the tab stop. */
  stop: string | null;
}

interface PreviewPickerOptions {
  defaultValue: string;
  onValueChange?: (value: string, details: ChangeDetails<'item-press'>) => void;
  /** The option being tried, or `null`: the page renders `preview ?? value`. */
  onPreviewChange?: (preview: string | null, details: ChangeDetails<PreviewReason>) => void;
}

/**
 * UI SDK's `preview` example: a radio group whose arrows, and a pointer sliding over it, show an
 * option before it's chosen. An agent can show one too, and a person keeps it.
 */
const previewPicker = definePrimitive({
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
          if (
            api.preview.dragging() ||
            (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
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

const { Root: PreviewPicker, Option: PreviewPickerOption } = createParts(previewPicker, {
  root: 'div',
  option: 'button',
});

const meta = {
  title: 'Behaviors/Primitives/Preview',
  component: PreviewPicker,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PreviewPicker>;

export default meta;

// The table's `cellPadding` for each density: the page renders `preview ?? value`.
const DENSITIES = [
  { value: 'comfortable', label: 'Comfortable', padding: 16 },
  { value: 'default', label: 'Default', padding: 8 },
  { value: 'compact', label: 'Compact', padding: 2 },
];

const ATTACKS = [
  { type: 'SQL injection', host: 'api.example.com', hits: 128 },
  { type: 'Path traversal', host: 'cdn.example.com', hits: 42 },
  { type: 'Brute force', host: 'login.example.com', hits: 960 },
];

/**
 * Focus Default, then press Right Arrow: the table turns compact, but Default stays chosen. Press
 * Enter to keep Compact, or Escape to put the table back. Press Comfortable and slide across the
 * options: letting go on one chooses it, letting go off them chooses nothing. Let an agent suggest
 * one previews Compact, and the value changes only when you keep it.
 */
export const TableDensity: StoryFn<typeof meta> = () => {
  // Created before the picker renders, so the agent hears it as it's made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState('default');
  const [preview, setPreview] = useState<string | null>(null);
  const shown = DENSITIES.find(density => density.value === (preview ?? value));

  const handleValueChange = (next: string) => setValue(next);
  const handlePreviewChange = (next: string | null) => setPreview(next);
  const handleSuggest = () =>
    agent.act({ steps: [{ ref: 'Density', action: 'preview', args: ['compact'] }] });

  return (
    <>
      <div>
        <PreviewPicker
          aria-label='Density'
          defaultValue='default'
          onValueChange={handleValueChange}
          onPreviewChange={handlePreviewChange}
          data-testid='density'
        >
          {DENSITIES.map(density => (
            <PreviewPickerOption key={density.value} value={density.value}>
              {density.label}
            </PreviewPickerOption>
          ))}
        </PreviewPicker>
        <button type='button' onClick={handleSuggest} data-testid='suggest'>
          Let an agent suggest one
        </button>
      </div>
      <table aria-label='Attacks' cellPadding={shown?.padding}>
        <thead>
          <tr>
            <th scope='col'>Attack</th>
            <th scope='col'>Host</th>
            <th scope='col'>Hits</th>
          </tr>
        </thead>
        <tbody data-testid='rows'>
          {ATTACKS.map(attack => (
            <tr key={attack.type}>
              <td>{attack.type}</td>
              <td>{attack.host}</td>
              <td>{attack.hits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <output data-testid='value'>
        {preview ? `Previewing ${preview}; the value is ${value}` : `The value is ${value}`}
      </output>
    </>
  );
};
