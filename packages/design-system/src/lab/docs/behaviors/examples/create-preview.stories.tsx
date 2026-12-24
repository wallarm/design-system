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
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  listPanelClasses,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
} from '../../../../recipes';
import { PreviewPicker, PreviewPickerOption } from './preview.primitive';

// The primitive of the "createPreview" page, as the page writes it: a density picker that previews
// an option on hover and on the arrow keys, and keeps it on a click or Enter.

interface DensityState {
  value: string;
  /** The option being tried, or `null`. */
  preview: string | null;
  /** The option holding the tab stop. */
  stop: string | null;
}

interface DensityOptions {
  defaultValue: string;
  onValueChange?: (value: string, details: ChangeDetails<'item-press'>) => void;
  onPreviewChange?: (preview: string | null, details: ChangeDetails<PreviewReason>) => void;
}

const densityPicker = definePrimitive({
  name: 'density-picker',
  controlled: ['value', 'preview'],
  options: { defaultValue: 'string', value: 'string', preview: 'string' },
  state: (options: DensityOptions): DensityState => ({
    value: options.defaultValue,
    preview: null,
    stop: options.defaultValue,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => 'horizontal',
        loop: () => true,
        preferred: state => state.value,
        remember: false,
      }),
      preview: createPreview<DensityState>(ctx, {
        key: 'preview',
        slot: 'option',
        value: () => ctx.store.get().value,
        set: (value, details) => change('preview', value, details),
        choose: (key, details) => change('value', key, details),
        // Screen readers hear the option's text, not its key.
        label: key =>
          [...ctx.parts()].find(part => part.slot === 'option' && part.key === key)?.el
            .textContent ?? key,
      }),
    };
  },
  slots: {
    root: {
      role: 'radiogroup',
      on: {
        focusout: (event, { el, api }) => {
          if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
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
      // A click, from a mouse, a finger or a screen reader, keeps the option.
      press: ({ api, key }, event) => api.preview.choose(String(key), { event }),
      on: {
        pointerenter: (event, { api, key }) =>
          api.preview.show(String(key), { reason: 'item-hover', event }),
        pointerleave: (event, { api }) => api.preview.clear({ reason: 'item-hover', event }),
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

const Density = createParts(densityPicker, { root: 'div', option: 'button' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/createPreview',
  component: Density.Root,
  tags: ['!dev', '!autodocs'],
  // Pinned to the top: centered, a taller preview would move the picker out from under the pointer,
  // and the hover would end the preview it started.
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Density.Root>;

export default meta;

// The DS SegmentedControl look. The chosen option wears the indicator's pill; the option being
// tried gets the hover tint, so a preview never looks kept.
const picker = segmentedControlRecipe({ fullWidth: false });
const option = cn(
  segmentedControlItemClasses,
  'hover:text-text-primary',
  'data-previewing:bg-states-primary-hover data-previewing:text-text-primary',
);
const chosen = cn(segmentedControlIndicatorClasses, 'text-text-primary');
const list = cn(listPanelClasses, 'w-full max-w-400');
const row =
  'border-b border-border-primary-light px-16 text-sm text-text-primary transition-[padding] duration-150 motion-reduce:transition-none last:border-b-0';
const note = 'text-sm text-text-secondary';

const densities = [
  { value: 'comfortable', label: 'Comfortable', row: 'py-16' },
  { value: 'default', label: 'Default', row: 'py-8' },
  { value: 'compact', label: 'Compact', row: 'py-2' },
];
const hosts = ['api.example.com', 'cdn.example.com', 'login.example.com'];

/**
 * Hover over an option: the list takes its density, and leaving the option puts it back. Click to
 * keep one. With the keyboard, Tab to the picker and press Right Arrow to try the next option,
 * Enter to keep it, or Escape to put the list back. The chosen option never changes until you keep
 * one.
 */
export const Hover: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('default');
  const [preview, setPreview] = useState<string | null>(null);
  const shown = densities.find(density => density.value === (preview ?? value));

  const handleValueChange = (next: string) => setValue(next);
  const handlePreviewChange = (next: string | null) => setPreview(next);

  return (
    <div className='flex flex-col items-start gap-16' data-testid='density-hover'>
      <Density.Root
        aria-label='Density'
        defaultValue='default'
        onValueChange={handleValueChange}
        onPreviewChange={handlePreviewChange}
        className={picker}
      >
        {densities.map(density => (
          <Density.Option
            key={density.value}
            value={density.value}
            className={cn(option, density.value === value && chosen)}
          >
            {density.label}
          </Density.Option>
        ))}
      </Density.Root>
      <ul className={list}>
        {hosts.map(host => (
          <li key={host} className={cn(row, shown?.row)}>
            {host}
          </li>
        ))}
      </ul>
      <output className={note}>
        {preview ? `Previewing ${preview}; the value is ${value}` : `The value is ${value}`}
      </output>
    </div>
  );
};

/**
 * The lab's PreviewPicker previews on a press instead of a hover. Press Comfortable and slide
 * across the others: each one under the pointer previews. Let go on one to keep it, or off the
 * picker to keep the one you had.
 */
export const Slide: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('default');
  const [preview, setPreview] = useState<string | null>(null);
  const shown = densities.find(density => density.value === (preview ?? value));

  const handleValueChange = (next: string) => setValue(next);
  const handlePreviewChange = (next: string | null) => setPreview(next);

  return (
    <div className='flex flex-col items-start gap-16' data-testid='density-slide'>
      <PreviewPicker
        aria-label='Density'
        defaultValue='default'
        onValueChange={handleValueChange}
        onPreviewChange={handlePreviewChange}
        className={picker}
      >
        {densities.map(density => (
          <PreviewPickerOption
            key={density.value}
            value={density.value}
            className={cn(option, 'touch-none select-none', density.value === value && chosen)}
          >
            {density.label}
          </PreviewPickerOption>
        ))}
      </PreviewPicker>
      <ul className={list}>
        {hosts.map(host => (
          <li key={host} className={cn(row, shown?.row)}>
            {host}
          </li>
        ))}
      </ul>
    </div>
  );
};
